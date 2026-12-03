import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

import { findTexturedMesh } from './quantization/findTexturedMesh.js';

/**
 * 单 Mesh 贴图颜色量化（使用 libimagequant-wasm）：
 * 1. 提取贴图 → imagequant 量化得到精确调色板和索引图
 * 2. UV 光栅化建立 面片↔像素 映射
 * 3. 像素标签投票回面片
 * 4. 重排 index，建立 geometry.groups
 */
export const QuantizeModel = {
    _loader: new GLTFLoader(),

    async process(url, options = {}) {
        const { colorCount = 8 } = options;
        const scene = await this._loadModel(url);
        scene.updateMatrixWorld(true);

        const target = findTexturedMesh(scene);
        if (!target) throw new Error('模型中没有找到带贴图的 Mesh');

        const { mesh, texture } = target;
        const imageData = this._getTextureImageData(texture);
        const { data: pixels, width, height } = imageData;
        const uvAttr = this._getUvAttribute(mesh.geometry, texture);
        if (!uvAttr) throw new Error('模型缺少 UV 属性');

        // ===== 1. 使用 imagequant 量化贴图得到调色板 =====
        const { Imagequant, ImagequantImage } = await import('imagequant');
        const rgba = new Uint8Array(pixels.buffer);
        const iqImage = new ImagequantImage(rgba, width, height, 0);
        const iq = new Imagequant();
        iq.set_max_colors(colorCount);
        iq.set_quality(0, 100);
        iq.set_speed(1); // 最高质量
        const quantizedPng = iq.process(iqImage);

        // 解码量化 PNG 提取调色板（imagequant 输出可能有 dithering）
        const quantizedImageData = await this._decodePng(quantizedPng);
        const qPixels = quantizedImageData.data;
        const qWidth = quantizedImageData.width;
        const qHeight = quantizedImageData.height;

        // 从量化图像提取实际调色板颜色
        const paletteSet = new Map();
        for (let i = 0; i < qWidth * qHeight; i++) {
            const r = qPixels[i * 4];
            const g = qPixels[i * 4 + 1];
            const b = qPixels[i * 4 + 2];
            const key = `${r}_${g}_${b}`;
            if (!paletteSet.has(key)) {
                paletteSet.set(key, { index: paletteSet.size, rgb: [r, g, b] });
            }
        }
        const palette = Array.from(paletteSet.values())
            .sort((a, b) => a.index - b.index)
            .map((entry) => entry.rgb);

        // 不使用 imagequant 的 dithered 输出做标签，而是自己对原始贴图做最近邻映射
        // 这样每个像素严格对应一个调色板颜色，不会有抖动杂点
        const labelMap = new Uint8Array(width * height);
        for (let i = 0; i < width * height; i++) {
            const offset = i * 4;
            const r = pixels[offset];
            const g = pixels[offset + 1];
            const b = pixels[offset + 2];
            let nearest = 0;
            let nearestDist = Infinity;
            for (let p = 0; p < palette.length; p++) {
                const dr = r - palette[p][0];
                const dg = g - palette[p][1];
                const db = b - palette[p][2];
                const dist = dr * dr + dg * dg + db * db;
                if (dist < nearestDist) {
                    nearestDist = dist;
                    nearest = p;
                }
            }
            labelMap[i] = nearest;
        }

        // ===== 2. UV 光栅化：面片 → 像素标签投票 =====
        const faceLabels = this._resolveFaceLabels(
            mesh.geometry,
            uvAttr,
            texture,
            labelMap,
            width,
            height,
            palette.length
        );

        // ===== 3. 重建 geometry.groups =====
        const quantizedMesh = this._buildGroupedMesh(mesh, faceLabels, palette);

        // ===== 4. 构建返回数据 =====
        const paletteInfo = palette.map(([r, g, b]) => {
            const color = new THREE.Color();
            color.setRGB(r / 255, g / 255, b / 255, THREE.SRGBColorSpace);
            return {
                color,
                rgb: [r, g, b],
                hex: `#${[r, g, b].map((v) => v.toString(16).padStart(2, '0')).join('')}`
            };
        });

        return {
            mesh: quantizedMesh,
            palette: paletteInfo,
            debugLabelMap: {
                labels: labelMap,
                coverage: new Uint8Array(width * height).fill(1),
                width,
                height,
                palette
            },
            debugOriginalImage: await this._getTextureDataUrl(texture)
        };
    },

    // ===== 解码 PNG =====
    async _decodePng(pngBytes) {
        const blob = new Blob([pngBytes], { type: 'image/png' });
        const bitmap = await createImageBitmap(blob, { colorSpaceConversion: 'none' });
        const canvas = new OffscreenCanvas(bitmap.width, bitmap.height);
        const ctx = canvas.getContext('2d', { colorSpace: 'srgb' });
        ctx.drawImage(bitmap, 0, 0);
        return ctx.getImageData(0, 0, bitmap.width, bitmap.height, { colorSpace: 'srgb' });
    },

    // ===== 面片标签投票 =====
    _resolveFaceLabels(geometry, uvAttr, texture, labelMap, mapWidth, mapHeight, paletteCount) {
        const index = geometry.getIndex();
        const position = geometry.getAttribute('position');
        const faceCount = index ? index.count / 3 : position.count / 3;
        const votes = new Uint32Array(faceCount * paletteCount);

        this._rasterizeUvTriangles(
            geometry,
            uvAttr,
            texture,
            mapWidth,
            mapHeight,
            (face, pixel) => {
                const label = labelMap[pixel];
                if (label < paletteCount) votes[face * paletteCount + label]++;
            }
        );

        const result = new Uint8Array(faceCount);
        for (let face = 0; face < faceCount; face++) {
            let bestLabel = 0;
            let bestVotes = 0;
            for (let label = 0; label < paletteCount; label++) {
                const count = votes[face * paletteCount + label];
                if (count > bestVotes) {
                    bestVotes = count;
                    bestLabel = label;
                }
            }
            if (bestVotes === 0) {
                // 兜底：用 UV 中心采样
                const [i0, i1, i2] = this._getFaceIndices(geometry, face);
                const uv0 = this._getUv(uvAttr, i0);
                const uv1 = this._getUv(uvAttr, i1);
                const uv2 = this._getUv(uvAttr, i2);
                const cx = (uv0.x + uv1.x + uv2.x) / 3;
                const cy = (uv0.y + uv1.y + uv2.y) / 3;
                const px = Math.min(
                    mapWidth - 1,
                    Math.max(0, Math.floor((((cx % 1) + 1) % 1) * mapWidth))
                );
                const py = Math.min(
                    mapHeight - 1,
                    Math.max(0, Math.floor((((cy % 1) + 1) % 1) * mapHeight))
                );
                result[face] = labelMap[py * mapWidth + px];
            } else {
                result[face] = bestLabel;
            }
        }
        return result;
    },

    // ===== 构建 geometry.groups =====
    _buildGroupedMesh(originalMesh, faceLabels, palette) {
        const geometry = originalMesh.geometry.clone();
        const sourceIndex = originalMesh.geometry.getIndex();
        const position = originalMesh.geometry.getAttribute('position');
        const faceCount = sourceIndex ? sourceIndex.count / 3 : position.count / 3;
        const buckets = palette.map(() => []);

        for (let face = 0; face < faceCount; face++) {
            const indices = this._getFaceIndices(originalMesh.geometry, face);
            buckets[faceLabels[face]].push(indices[0], indices[1], indices[2]);
        }

        const newIndices = [];
        geometry.clearGroups();
        buckets.forEach((indices, materialIndex) => {
            if (!indices.length) return;
            const start = newIndices.length;
            for (let i = 0; i < indices.length; i++) {
                newIndices.push(indices[i]);
            }
            geometry.addGroup(start, indices.length, materialIndex);
        });
        geometry.setIndex(newIndices);
        geometry.computeBoundingBox();
        geometry.computeBoundingSphere();

        const materials = palette.map(([r, g, b]) => {
            const color = new THREE.Color();
            color.setRGB(r / 255, g / 255, b / 255, THREE.SRGBColorSpace);
            return new THREE.MeshStandardMaterial({ color, roughness: 0.5, metalness: 0.05 });
        });

        const mesh = new THREE.Mesh(geometry, materials);
        mesh.name = 'quantized-mesh';
        mesh.matrix.copy(originalMesh.matrixWorld);
        mesh.matrixAutoUpdate = false;
        return mesh;
    },

    // ===== UV 三角形光栅化 =====
    _rasterizeUvTriangles(geometry, uvAttr, texture, width, height, callback) {
        const index = geometry.getIndex();
        const position = geometry.getAttribute('position');
        const faceCount = index ? index.count / 3 : position.count / 3;

        for (let face = 0; face < faceCount; face++) {
            const [i0, i1, i2] = this._getFaceIndices(geometry, face);
            const uv0 = this._getUv(uvAttr, i0);
            const uv1 = this._getUv(uvAttr, i1);
            const uv2 = this._getUv(uvAttr, i2);

            const a = {
                x: (((uv0.x % 1) + 1) % 1) * (width - 1),
                y: (((uv0.y % 1) + 1) % 1) * (height - 1)
            };
            const b = {
                x: (((uv1.x % 1) + 1) % 1) * (width - 1),
                y: (((uv1.y % 1) + 1) % 1) * (height - 1)
            };
            const c = {
                x: (((uv2.x % 1) + 1) % 1) * (width - 1),
                y: (((uv2.y % 1) + 1) % 1) * (height - 1)
            };

            const denom = (b.y - c.y) * (a.x - c.x) + (c.x - b.x) * (a.y - c.y);
            if (Math.abs(denom) < 1e-10) continue;

            const minX = Math.max(0, Math.floor(Math.min(a.x, b.x, c.x) - 1));
            const maxX = Math.min(width - 1, Math.ceil(Math.max(a.x, b.x, c.x) + 1));
            const minY = Math.max(0, Math.floor(Math.min(a.y, b.y, c.y) - 1));
            const maxY = Math.min(height - 1, Math.ceil(Math.max(a.y, b.y, c.y) + 1));
            let covered = false;

            for (let y = minY; y <= maxY; y++) {
                for (let x = minX; x <= maxX; x++) {
                    const px = x + 0.5;
                    const py = y + 0.5;
                    const w0 = ((b.y - c.y) * (px - c.x) + (c.x - b.x) * (py - c.y)) / denom;
                    const w1 = ((c.y - a.y) * (px - c.x) + (a.x - c.x) * (py - c.y)) / denom;
                    const w2 = 1 - w0 - w1;
                    if (w0 >= -0.01 && w1 >= -0.01 && w2 >= -0.01) {
                        callback(face, y * width + x);
                        covered = true;
                    }
                }
            }

            if (!covered) {
                const fx = Math.min(width - 1, Math.max(0, Math.round((a.x + b.x + c.x) / 3)));
                const fy = Math.min(height - 1, Math.max(0, Math.round((a.y + b.y + c.y) / 3)));
                callback(face, fy * width + fx);
            }
        }
    },

    // ===== 工具方法 =====
    _loadModel(url) {
        return new Promise((resolve, reject) => {
            this._loader.load(url, (gltf) => resolve(gltf.scene), undefined, reject);
        });
    },

    _getTextureImageData(texture) {
        const image = texture.image;
        if (!image) throw new Error('贴图图片尚未加载');
        const canvas = new OffscreenCanvas(image.width, image.height);
        const ctx = canvas.getContext('2d', { willReadFrequently: true, colorSpace: 'srgb' });
        ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
        return ctx.getImageData(0, 0, canvas.width, canvas.height, { colorSpace: 'srgb' });
    },

    async _getTextureDataUrl(texture) {
        const image = texture.image;
        if (!image) return '';
        const canvas = new OffscreenCanvas(image.width, image.height);
        const ctx = canvas.getContext('2d');
        ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
        const blob = await canvas.convertToBlob();
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => resolve(reader.result);
            reader.onerror = () => reject(reader.error);
            reader.readAsDataURL(blob);
        });
    },

    _getUvAttribute(geometry, texture) {
        const channel = texture.channel || 0;
        return geometry.getAttribute(channel === 0 ? 'uv' : `uv${channel}`) || null;
    },

    _getUv(uvAttr, index) {
        return { x: uvAttr.getX(index), y: uvAttr.getY(index) };
    },

    _getFaceIndices(geometry, face) {
        const index = geometry.getIndex();
        return index
            ? [index.getX(face * 3), index.getX(face * 3 + 1), index.getX(face * 3 + 2)]
            : [face * 3, face * 3 + 1, face * 3 + 2];
    }
};
