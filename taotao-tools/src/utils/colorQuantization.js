import * as THREE from 'three';

/**
 * 颜色量化工具
 * 使用 K-Means 聚类算法将贴图颜色量化为指定数量
 */
export const ColorQuantization = {
    /**
     * 从模型中提取所有贴图像素数据
     * @param {THREE.Group} model - Three.js 模型
     * @returns {Array<{mesh: THREE.Mesh, pixels: Uint8ClampedArray, width: number, height: number}>}
     */
    extractTextures(model) {
        const textureDataList = [];

        model.traverse((child) => {
            if (child.isMesh && child.material) {
                const materials = Array.isArray(child.material) ? child.material : [child.material];

                materials.forEach((material) => {
                    if (material.map) {
                        const texture = material.map;
                        const imageData = this._getTextureImageData(texture);
                        if (imageData) {
                            textureDataList.push({
                                mesh: child,
                                material,
                                texture,
                                pixels: imageData.data,
                                width: imageData.width,
                                height: imageData.height
                            });
                        }
                    }
                });
            }
        });

        return textureDataList;
    },

    /**
     * 从纹理对象中获取像素数据
     */
    _getTextureImageData(texture) {
        const image = texture.image;
        if (!image) return null;

        const canvas = document.createElement('canvas');
        canvas.width = image.width || image.naturalWidth || 256;
        canvas.height = image.height || image.naturalHeight || 256;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(image, 0, 0, canvas.width, canvas.height);

        return ctx.getImageData(0, 0, canvas.width, canvas.height);
    },

    /**
     * 执行颜色量化
     * @param {THREE.Group} model - 克隆后的模型
     * @param {number} colorCount - 目标颜色数量 (4, 6, 8, 12)
     * @returns {THREE.Group} 量化后的模型
     */
    quantize(model, colorCount) {
        const textureDataList = this.extractTextures(model);

        textureDataList.forEach((item) => {
            const { pixels, width, height, material } = item;

            // 采样颜色
            const colors = this._sampleColors(pixels);

            // 获取实际需要的颜色数量
            const uniqueColors = this._getUniqueColors(colors);
            const actualColorCount = Math.min(colorCount, uniqueColors.length);

            if (actualColorCount <= 1) return;

            // K-Means 聚类
            const palette = this._kMeans(colors, actualColorCount);

            // 应用量化后的颜色到像素
            const quantizedPixels = this._applyPalette(pixels, palette);

            // 创建新纹理
            const newTexture = this._createTexture(quantizedPixels, width, height);
            material.map = newTexture;
            material.needsUpdate = true;
        });

        return model;
    },

    /**
     * 从像素数据中采样颜色（降低计算量）
     */
    _sampleColors(pixels) {
        const colors = [];
        const step = Math.max(1, Math.floor(pixels.length / 4 / 10000)); // 最多采样10000个像素

        for (let i = 0; i < pixels.length; i += 4 * step) {
            const a = pixels[i + 3];
            if (a < 128) continue; // 跳过半透明像素
            colors.push([pixels[i], pixels[i + 1], pixels[i + 2]]);
        }

        return colors;
    },

    /**
     * 获取去重后的唯一颜色（以一定的容差）
     */
    _getUniqueColors(colors) {
        const seen = new Set();
        const unique = [];
        const tolerance = 8;

        colors.forEach(([r, g, b]) => {
            const key = `${Math.round(r / tolerance)}_${Math.round(g / tolerance)}_${Math.round(b / tolerance)}`;
            if (!seen.has(key)) {
                seen.add(key);
                unique.push([r, g, b]);
            }
        });

        return unique;
    },

    /**
     * K-Means 聚类算法
     * @param {Array} colors - 颜色数组 [[r,g,b], ...]
     * @param {number} k - 聚类数量
     * @returns {Array} 调色板 [[r,g,b], ...]
     */
    _kMeans(colors, k) {
        if (colors.length === 0) return [];

        // 使用 K-Means++ 初始化质心
        let centroids = this._kMeansPPInit(colors, k);

        const maxIterations = 20;

        for (let iter = 0; iter < maxIterations; iter++) {
            // 分配每个颜色到最近的质心
            const clusters = Array.from({ length: k }, () => []);

            colors.forEach((color) => {
                let minDist = Infinity;
                let minIdx = 0;

                centroids.forEach((centroid, idx) => {
                    const dist = this._colorDistance(color, centroid);
                    if (dist < minDist) {
                        minDist = dist;
                        minIdx = idx;
                    }
                });

                clusters[minIdx].push(color);
            });

            // 更新质心
            const newCentroids = clusters.map((cluster, idx) => {
                if (cluster.length === 0) return centroids[idx];

                const sum = [0, 0, 0];
                cluster.forEach(([r, g, b]) => {
                    sum[0] += r;
                    sum[1] += g;
                    sum[2] += b;
                });

                return [
                    Math.round(sum[0] / cluster.length),
                    Math.round(sum[1] / cluster.length),
                    Math.round(sum[2] / cluster.length)
                ];
            });

            // 检查收敛
            let converged = true;
            for (let i = 0; i < k; i++) {
                if (this._colorDistance(centroids[i], newCentroids[i]) > 1) {
                    converged = false;
                    break;
                }
            }

            centroids = newCentroids;
            if (converged) break;
        }

        return centroids;
    },

    /**
     * K-Means++ 初始化
     */
    _kMeansPPInit(colors, k) {
        const centroids = [];

        // 随机选取第一个质心
        centroids.push(colors[Math.floor(Math.random() * colors.length)]);

        for (let i = 1; i < k; i++) {
            // 计算每个点到最近质心的距离
            const distances = colors.map((color) => {
                let minDist = Infinity;
                centroids.forEach((centroid) => {
                    const dist = this._colorDistance(color, centroid);
                    minDist = Math.min(minDist, dist);
                });
                return minDist;
            });

            // 按距离概率选择下一个质心
            const totalDist = distances.reduce((a, b) => a + b, 0);
            let random = Math.random() * totalDist;
            let selectedIdx = 0;

            for (let j = 0; j < distances.length; j++) {
                random -= distances[j];
                if (random <= 0) {
                    selectedIdx = j;
                    break;
                }
            }

            centroids.push(colors[selectedIdx]);
        }

        return centroids;
    },

    /**
     * 计算两个颜色之间的欧氏距离
     */
    _colorDistance(c1, c2) {
        const dr = c1[0] - c2[0];
        const dg = c1[1] - c2[1];
        const db = c1[2] - c2[2];
        return dr * dr + dg * dg + db * db;
    },

    /**
     * 将量化调色板应用到所有像素
     */
    _applyPalette(pixels, palette) {
        const result = new Uint8ClampedArray(pixels.length);

        for (let i = 0; i < pixels.length; i += 4) {
            const r = pixels[i];
            const g = pixels[i + 1];
            const b = pixels[i + 2];
            const a = pixels[i + 3];

            if (a < 128) {
                // 保持透明像素不变
                result[i] = r;
                result[i + 1] = g;
                result[i + 2] = b;
                result[i + 3] = a;
                continue;
            }

            // 找到最近的调色板颜色
            let minDist = Infinity;
            let bestColor = palette[0];

            palette.forEach((pc) => {
                const dist = this._colorDistance([r, g, b], pc);
                if (dist < minDist) {
                    minDist = dist;
                    bestColor = pc;
                }
            });

            result[i] = bestColor[0];
            result[i + 1] = bestColor[1];
            result[i + 2] = bestColor[2];
            result[i + 3] = a;
        }

        return result;
    },

    /**
     * 从像素数据创建新的纹理
     */
    _createTexture(pixels, width, height) {
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        const imageData = new ImageData(pixels, width, height);
        ctx.putImageData(imageData, 0, 0);

        const texture = new THREE.CanvasTexture(canvas);
        texture.flipY = false;
        texture.colorSpace = THREE.SRGBColorSpace;
        return texture;
    }
};
