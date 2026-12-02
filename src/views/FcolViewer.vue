<template>
    <div class="viewer-page">
        <!-- 左侧配置面板 -->
        <div class="config-panel">
            <div class="panel-header">
                <h2 class="panel-title">FCOL 模型查看器</h2>
                <p class="panel-desc">上传 GLB 模型和 FCOL 文件，按颜色分组渲染 3D 模型</p>
            </div>

            <!-- 上传 GLB -->
            <div class="panel-block">
                <p class="block-label">1. 上传 GLB 模型</p>
                <el-upload
                    class="file-upload"
                    drag
                    :auto-upload="false"
                    :show-file-list="false"
                    accept=".glb"
                    @change="handleGlbSelect"
                >
                    <div class="upload-inner">
                        <el-icon class="upload-icon"><UploadFilled /></el-icon>
                        <div class="upload-text">
                            <span v-if="!glbFile">拖拽或点击选择 .glb 文件</span>
                            <span v-else class="file-name">{{ glbFile.name }}</span>
                        </div>
                    </div>
                </el-upload>
            </div>

            <!-- 上传 FCOL -->
            <div class="panel-block">
                <p class="block-label">2. 上传 FCOL 文件</p>
                <el-upload
                    class="file-upload"
                    drag
                    :auto-upload="false"
                    :show-file-list="false"
                    accept=".fcol"
                    @change="handleFcolSelect"
                >
                    <div class="upload-inner">
                        <el-icon class="upload-icon"><Document /></el-icon>
                        <div class="upload-text">
                            <span v-if="!fcolFile">拖拽或点击选择 .fcol 文件</span>
                            <span v-else class="file-name">{{ fcolFile.name }}</span>
                        </div>
                    </div>
                </el-upload>
            </div>

            <!-- 渲染按钮 -->
            <div class="panel-block">
                <el-button
                    type="primary"
                    size="large"
                    class="start-btn"
                    :loading="isProcessing"
                    :disabled="!glbFile || !fcolParsed || isProcessing"
                    @click="applyFcolToModel"
                >
                    {{ isProcessing ? '处理中...' : '应用颜色分组' }}
                </el-button>
            </div>

            <!-- FCOL 文件信息 -->
            <div v-if="fcolParsed" class="panel-block">
                <p class="block-label">文件信息</p>
                <div class="info-grid">
                    <div class="info-item">
                        <span class="info-label">Magic</span>
                        <span class="info-value">{{ fcolParsed.asciiHdr }}</span>
                    </div>
                    <div class="info-item">
                        <span class="info-label">格式版本</span>
                        <span class="info-value">{{ hexVer(fcolParsed.fmtVer) }}</span>
                    </div>
                    <div class="info-item">
                        <span class="info-label">面数</span>
                        <span class="info-value">{{ fcolParsed.faceCount.toLocaleString() }}</span>
                    </div>
                    <div class="info-item">
                        <span class="info-label">方案数</span>
                        <span class="info-value">{{ fcolParsed.schemeCount }}</span>
                    </div>
                    <div class="info-item">
                        <span class="info-label">Bits/Face</span>
                        <span class="info-value">{{ fcolParsed.bitsPerFace }}</span>
                    </div>
                </div>
            </div>

            <!-- Flags -->
            <div v-if="fcolParsed" class="panel-block">
                <p class="block-label">Flags</p>
                <div class="flag-list">
                    <template v-if="fcolParsed.flags === 0">
                        <span class="flag-badge">none</span>
                    </template>
                    <template v-else>
                        <span
                            v-for="(name, i) in FLAG_NAMES"
                            :key="i"
                            class="flag-badge"
                            :class="{ active: (fcolParsed.flags >> i) & 1 }"
                            >{{ name }}</span
                        >
                    </template>
                </div>
            </div>

            <!-- Scheme 切换 -->
            <div v-if="fcolParsed && fcolParsed.schemes.length > 1" class="panel-block">
                <p class="block-label">颜色方案</p>
                <div class="scheme-tabs">
                    <div
                        v-for="(s, i) in fcolParsed.schemes"
                        :key="i"
                        class="scheme-tab"
                        :class="{ active: activeSchemeIdx === i }"
                        @click="switchScheme(i)"
                    >
                        Scheme {{ i }} ({{ s.colorCount }} 色)
                    </div>
                </div>
            </div>

            <!-- 颜色表 -->
            <div v-if="activeScheme" class="panel-block">
                <div class="block-header">
                    <p class="block-label">调色板 &amp; 面分布</p>
                    <el-button v-if="hasColorChanges" size="small" text @click="resetPalette">
                        <el-icon><RefreshLeft /></el-icon>
                        重置
                    </el-button>
                </div>
                <div class="color-table-wrap">
                    <table class="color-table">
                        <thead>
                            <tr>
                                <th>#</th>
                                <th>颜色</th>
                                <th style="text-align: right">面数</th>
                                <th>%</th>
                            </tr>
                        </thead>
                        <tbody>
                            <tr
                                v-for="ci in sortedIndices"
                                :key="ci"
                                class="color-row"
                                :class="{
                                    highlight: highlightIdx === ci,
                                    modified: isColorModified(ci)
                                }"
                            >
                                <td class="idx-cell">{{ ci }}</td>
                                <td class="color-cell">
                                    <el-color-picker
                                        v-model="colorValues[paletteKey(activeSchemeIdx, ci)]"
                                        size="default"
                                        :show-alpha="false"
                                        @change="(val) => onColorChange(ci, val)"
                                        @click.stop
                                    />
                                </td>
                                <td class="cnt-cell">{{ getCount(ci).toLocaleString() }}</td>
                                <td class="pct-cell">{{ getPct(ci) }}%</td>
                            </tr>
                        </tbody>
                    </table>
                </div>
            </div>
        </div>

        <!-- 右侧 3D 预览 -->
        <div class="preview-panel">
            <div class="preview-header">
                <h3>3D 预览</h3>
                <span v-if="renderStatus" class="render-status">{{ renderStatus }}</span>
            </div>
            <div ref="viewerRef" class="viewer-container"></div>
        </div>
    </div>
</template>

<script setup>
    import { ref, computed, watch, onMounted, onBeforeUnmount } from 'vue';
    import { UploadFilled, Document, RefreshLeft } from '@element-plus/icons-vue';
    import { ElMessage } from 'element-plus';
    import * as THREE from 'three';
    import { SceneManager, ModelLoader } from '@/utils/threeScene';

    // ── FCOL 常量 ──────────────────────────────────────────────────────────
    const MAGIC = 'CREATITY_FCOL';
    const ASCII_HDR_LEN = 32;
    const BIN_HDR_LEN = 28;
    const SCHEME_TBL_OFF = ASCII_HDR_LEN + BIN_HDR_LEN;
    const FLAG_CRC = 0x0001;
    const FLAG_NAMES = ['CRC present', 'Compressed', 'Has LOD', 'Extended palette'];

    // ── 状态 ───────────────────────────────────────────────────────────────
    const viewerRef = ref(null);
    const glbFile = ref(null);
    const fcolFile = ref(null);
    const fcolParsed = ref(null);
    const activeSchemeIdx = ref(0);
    const isProcessing = ref(false);
    const renderStatus = ref('');
    const highlightIdx = ref(null);

    let sceneCtx = null;
    let originalModel = null;
    let groupedMesh = null;

    // 颜色编辑状态：key = "schemeIdx:colorIdx", value = 原始 [r,g,b]
    const originalPalettes = ref({});
    // 当前编辑中的颜色值，key = "schemeIdx:colorIdx", value = hex string
    const colorValues = ref({});

    function paletteKey(schemeIdx, colorIdx) {
        return `${schemeIdx}:${colorIdx}`;
    }

    // 监听 scheme 切换，同步 colorValues
    watch(activeSchemeIdx, () => {
        syncColorValues();
    });

    // 监听 fcolParsed 变化（仅引用变化，即加载新文件时），保存原始调色板
    watch(fcolParsed, (val) => {
        if (val) {
            originalPalettes.value = {};
            val.schemes.forEach((scheme, si) => {
                scheme.palette.forEach((rgb, ci) => {
                    originalPalettes.value[paletteKey(si, ci)] = [...rgb];
                });
            });
            syncColorValues();
        } else {
            originalPalettes.value = {};
            colorValues.value = {};
        }
    });

    function syncColorValues() {
        if (!fcolParsed.value) return;
        const newValues = {};
        fcolParsed.value.schemes.forEach((scheme, si) => {
            scheme.palette.forEach((rgb, ci) => {
                const key = paletteKey(si, ci);
                newValues[key] = rgbToHex(rgb[0], rgb[1], rgb[2]);
            });
        });
        colorValues.value = newValues;
    }

    function rgbToHex(r, g, b) {
        return '#' + [r, g, b].map((v) => v.toString(16).padStart(2, '0')).join('');
    }

    function hexToRgb(hex) {
        const m = hex.match(/^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i);
        if (!m) return null;
        return [parseInt(m[1], 16), parseInt(m[2], 16), parseInt(m[3], 16)];
    }

    function onColorChange(ci, val) {
        if (!val || !activeScheme.value) return;
        const rgb = hexToRgb(val);
        if (!rgb) return;
        // 更新 scheme 的 palette
        activeScheme.value.palette[ci] = rgb;
        // 如果已经渲染了，只更新对应那一个材质
        updateSingleMaterial(ci, rgb);
    }

    function isColorModified(ci) {
        if (!activeScheme.value) return false;
        const key = paletteKey(activeSchemeIdx.value, ci);
        const orig = originalPalettes.value[key];
        if (!orig) return false;
        const cur = activeScheme.value.palette[ci];
        return orig[0] !== cur[0] || orig[1] !== cur[1] || orig[2] !== cur[2];
    }

    const hasColorChanges = computed(() => {
        if (!fcolParsed.value) return false;
        for (const key of Object.keys(originalPalettes.value)) {
            const [si, ci] = key.split(':').map(Number);
            const orig = originalPalettes.value[key];
            const cur = fcolParsed.value.schemes[si]?.palette[ci];
            if (!cur) continue;
            if (orig[0] !== cur[0] || orig[1] !== cur[1] || orig[2] !== cur[2]) return true;
        }
        return false;
    });

    function resetPalette() {
        if (!fcolParsed.value) return;
        fcolParsed.value.schemes.forEach((scheme, si) => {
            scheme.palette.forEach((rgb, ci) => {
                const key = paletteKey(si, ci);
                const orig = originalPalettes.value[key];
                if (orig) scheme.palette[ci] = [...orig];
            });
        });
        syncColorValues();
        updateLiveMaterials();
        ElMessage.success('已重置为原始颜色');
    }

    /** 实时更新单个材质颜色 */
    function updateSingleMaterial(ci, [r, g, b]) {
        if (!groupedMesh || !Array.isArray(groupedMesh.material)) return;
        const mat = groupedMesh.material[ci];
        if (mat) {
            mat.color.setRGB(r / 255, g / 255, b / 255, THREE.SRGBColorSpace);
        }
    }

    /** 重置时更新全部材质 */
    function updateLiveMaterials() {
        if (!groupedMesh || !activeScheme.value) return;
        const scheme = activeScheme.value;
        const materials = groupedMesh.material;
        if (!Array.isArray(materials)) return;
        scheme.palette.forEach(([r, g, b], ci) => {
            if (materials[ci]) {
                materials[ci].color.setRGB(r / 255, g / 255, b / 255, THREE.SRGBColorSpace);
                materials[ci].needsUpdate = true;
            }
        });
    }

    // ── Computed ───────────────────────────────────────────────────────────
    const activeScheme = computed(() => {
        if (!fcolParsed.value || !fcolParsed.value.schemes.length) return null;
        return fcolParsed.value.schemes[activeSchemeIdx.value];
    });

    const sortedIndices = computed(() => {
        if (!activeScheme.value) return [];
        const s = activeScheme.value;
        return s.palette
            .map((_, i) => i)
            .sort((a, b) => s.facesByColor[b].length - s.facesByColor[a].length);
    });

    // ── 生命周期 ───────────────────────────────────────────────────────────
    onMounted(() => {
        sceneCtx = SceneManager.create(viewerRef.value);
        sceneCtx.scene.background = new THREE.Color(0x1a1b26);
        window.addEventListener('resize', handleResize);
    });

    onBeforeUnmount(() => {
        window.removeEventListener('resize', handleResize);
        SceneManager.dispose(sceneCtx);
    });

    function handleResize() {
        SceneManager.resize(sceneCtx);
    }

    // ── 文件处理 ───────────────────────────────────────────────────────────
    async function handleGlbSelect(uploadFile) {
        const file = uploadFile.raw;
        if (!file) return;
        glbFile.value = file;
        renderStatus.value = '加载模型中...';

        try {
            const model = await ModelLoader.loadFromFile(file);
            SceneManager.clearModel(sceneCtx);
            originalModel = model;
            groupedMesh = null;

            const clone = ModelLoader.cloneModel(model);
            ModelLoader.addToScene(sceneCtx, clone);
            renderStatus.value = '模型已加载，请上传 FCOL 文件';
        } catch (err) {
            renderStatus.value = '';
            ElMessage.error('GLB 加载失败: ' + err.message);
        }
    }

    function handleFcolSelect(uploadFile) {
        const file = uploadFile.raw;
        if (!file) return;
        fcolFile.value = file;
        activeSchemeIdx.value = 0;
        highlightIdx.value = null;

        const reader = new FileReader();
        reader.onload = (ev) => {
            try {
                fcolParsed.value = parseFcol(ev.target.result);
                renderStatus.value = 'FCOL 已解析，点击「应用颜色分组」渲染';
            } catch (err) {
                fcolParsed.value = null;
                ElMessage.error('FCOL 解析失败: ' + err.message);
            }
        };
        reader.readAsArrayBuffer(file);
    }

    // ── 核心：将 FCOL 分组应用到 GLB 模型 ──────────────────────────────────
    function applyFcolToModel() {
        if (!originalModel || !fcolParsed.value) return;
        isProcessing.value = true;
        renderStatus.value = '正在构建分组网格...';

        // 用 setTimeout 让 UI 有机会更新
        setTimeout(() => {
            try {
                const scheme = activeScheme.value;
                const mesh = buildGroupedMesh(originalModel, scheme);

                SceneManager.clearModel(sceneCtx);
                groupedMesh = mesh;
                ModelLoader.addToScene(sceneCtx, mesh);

                renderStatus.value = `已渲染 — Scheme ${activeSchemeIdx.value}，${scheme.colorCount} 色`;
            } catch (err) {
                renderStatus.value = '';
                ElMessage.error('渲染失败: ' + err.message);
            } finally {
                isProcessing.value = false;
            }
        }, 50);
    }

    /**
     * 根据 FCOL scheme 数据重建 geometry.groups 并创建多材质网格
     * 支持多 Mesh 模型：合并所有几何体后应用分组
     */
    function buildGroupedMesh(modelRoot, scheme) {
        // 收集所有 Mesh
        const meshes = [];
        modelRoot.traverse((child) => {
            if (child.isMesh) meshes.push(child);
        });
        if (!meshes.length) throw new Error('模型中没有找到 Mesh');

        // 统计总面数
        let totalFaceCount = 0;
        const meshInfos = meshes.map((mesh) => {
            mesh.updateMatrixWorld(true);
            const geo = mesh.geometry.clone();
            geo.applyMatrix4(mesh.matrixWorld);

            const index = geo.getIndex();
            const position = geo.getAttribute('position');
            const faceCount = index ? index.count / 3 : position.count / 3;

            const info = { geometry: geo, faceCount, vertexOffset: totalFaceCount * 3 };
            totalFaceCount += faceCount;
            return info;
        });

        if (scheme.faceIndices.length !== totalFaceCount) {
            throw new Error(
                `面数不匹配：FCOL 记录 ${scheme.faceIndices.length} 个面，模型共有 ${totalFaceCount} 个面（${meshes.length} 个 Mesh）`
            );
        }

        // 合并所有几何体的顶点属性
        const mergedPositions = [];
        const mergedNormals = [];
        const mergedUvs = [];
        let totalVertexCount = 0;

        for (const info of meshInfos) {
            const geo = info.geometry;
            const pos = geo.getAttribute('position');
            const nor = geo.getAttribute('normal');
            const uv = geo.getAttribute('uv');

            for (let i = 0; i < pos.count; i++) {
                mergedPositions.push(pos.getX(i), pos.getY(i), pos.getZ(i));
                if (nor) mergedNormals.push(nor.getX(i), nor.getY(i), nor.getZ(i));
                if (uv) mergedUvs.push(uv.getX(i), uv.getY(i));
            }
            info.vertexStartIndex = totalVertexCount;
            totalVertexCount += pos.count;
        }

        // 按颜色分桶收集三角面索引（考虑多 Mesh 的顶点偏移）
        const buckets = scheme.palette.map(() => []);
        let globalFaceIdx = 0;

        for (const info of meshInfos) {
            const geo = info.geometry;
            const index = geo.getIndex();
            const pos = geo.getAttribute('position');
            const faceCount = info.faceCount;
            const vOffset = info.vertexStartIndex;

            for (let f = 0; f < faceCount; f++) {
                const colorIdx = scheme.faceIndices[globalFaceIdx];
                globalFaceIdx++;

                if (colorIdx >= scheme.palette.length) continue;

                let i0, i1, i2;
                if (index) {
                    i0 = index.getX(f * 3) + vOffset;
                    i1 = index.getX(f * 3 + 1) + vOffset;
                    i2 = index.getX(f * 3 + 2) + vOffset;
                } else {
                    i0 = f * 3 + vOffset;
                    i1 = f * 3 + 1 + vOffset;
                    i2 = f * 3 + 2 + vOffset;
                }
                buckets[colorIdx].push(i0, i1, i2);
            }
        }

        // 构建合并后的几何体
        const mergedGeo = new THREE.BufferGeometry();
        mergedGeo.setAttribute('position', new THREE.Float32BufferAttribute(mergedPositions, 3));
        if (mergedNormals.length)
            mergedGeo.setAttribute('normal', new THREE.Float32BufferAttribute(mergedNormals, 3));
        if (mergedUvs.length)
            mergedGeo.setAttribute('uv', new THREE.Float32BufferAttribute(mergedUvs, 2));

        // 重建索引缓冲区 + geometry.groups
        const newIndices = [];
        buckets.forEach((indices, materialIndex) => {
            if (!indices.length) return;
            const start = newIndices.length;
            for (let i = 0; i < indices.length; i++) {
                newIndices.push(indices[i]);
            }
            mergedGeo.addGroup(start, indices.length, materialIndex);
        });
        mergedGeo.setIndex(newIndices);
        mergedGeo.computeBoundingBox();
        mergedGeo.computeBoundingSphere();

        // 创建多材质数组
        const materials = scheme.palette.map(([r, g, b]) => {
            const color = new THREE.Color();
            color.setRGB(r / 255, g / 255, b / 255, THREE.SRGBColorSpace);
            return new THREE.MeshStandardMaterial({ color, roughness: 0.5, metalness: 0.05 });
        });

        const mesh = new THREE.Mesh(mergedGeo, materials);
        mesh.name = 'fcol-grouped-mesh';

        return mesh;
    }

    // ── Scheme 切换 ────────────────────────────────────────────────────────
    function switchScheme(idx) {
        activeSchemeIdx.value = idx;
        highlightIdx.value = null;
        if (originalModel && fcolParsed.value) {
            applyFcolToModel();
        }
    }

    // ── 颜色表辅助 ─────────────────────────────────────────────────────────
    function getHex(ci) {
        if (!activeScheme.value) return '#000';
        const [r, g, b] = activeScheme.value.palette[ci];
        return '#' + [r, g, b].map((v) => v.toString(16).padStart(2, '0')).join('');
    }

    function getCount(ci) {
        if (!activeScheme.value) return 0;
        return activeScheme.value.facesByColor[ci].length;
    }

    function getPct(ci) {
        if (!fcolParsed.value) return '0.0';
        return ((getCount(ci) / fcolParsed.value.faceCount) * 100).toFixed(1);
    }

    function toggleHighlight(ci) {
        highlightIdx.value = highlightIdx.value === ci ? null : ci;
        // TODO: 可以在 3D 场景中高亮对应 group
    }

    // ── FCOL 二进制解析器 ──────────────────────────────────────────────────
    const crc32Table = (() => {
        const t = new Uint32Array(256);
        for (let i = 0; i < 256; i++) {
            let c = i;
            for (let j = 0; j < 8; j++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
            t[i] = c;
        }
        return t;
    })();

    function crc32(bytes) {
        let c = 0xffffffff;
        for (const b of bytes) c = crc32Table[(c ^ b) & 0xff] ^ (c >>> 8);
        return (c ^ 0xffffffff) >>> 0;
    }

    function hexVer(n) {
        return `${(n >> 8) & 0xff}.${n & 0xff}`;
    }

    function unpackFaceIndices(bytes, offset, bits, count) {
        const out = [];
        if (bits === 8) {
            for (let i = 0; i < count; i++) out.push(bytes[offset + i]);
        } else {
            const byteCount = Math.ceil((count * 4) / 8);
            for (let b = 0; b < byteCount; b++) {
                const byte = bytes[offset + b];
                out.push(byte & 0x0f);
                out.push((byte >> 4) & 0x0f);
            }
            out.length = count;
        }
        return out;
    }

    function parseFcol(buffer) {
        const data = new DataView(buffer);
        const bytes = new Uint8Array(buffer);
        const len = buffer.byteLength;

        if (len < ASCII_HDR_LEN + BIN_HDR_LEN) throw new Error(`文件太小 (${len} bytes)`);

        const magic = String.fromCharCode(...bytes.slice(0, MAGIC.length));
        if (magic !== MAGIC) throw new Error(`无效的 magic: "${magic}"`);

        const asciiHdr = String.fromCharCode(...bytes.slice(0, ASCII_HDR_LEN)).replace(/\0/g, '');

        let off = ASCII_HDR_LEN;
        const faceCount = data.getUint32(off, true);
        off += 4;
        const schemeCount = data.getUint16(off, true);
        off += 2;
        const bitsPerFace = data.getUint8(off);
        off += 1;
        off += 1;
        const paletteOff = data.getUint32(off, true);
        off += 4;
        const faceDataOff = data.getUint32(off, true);
        off += 4;
        const fmtVer = data.getUint16(off, true);
        off += 2;
        const creVer = data.getUint16(off, true);
        off += 2;
        const flags = data.getUint16(off, true);

        if (bitsPerFace !== 4 && bitsPerFace !== 8)
            throw new Error(`Invalid bitsPerFace: ${bitsPerFace}`);
        if (!(paletteOff < faceDataOff && faceDataOff < len)) throw new Error(`Invalid offsets`);

        if (flags & FLAG_CRC) {
            const stored = data.getUint32(len - 4, true);
            const computed = crc32(bytes.slice(0, len - 4));
            if (stored !== computed) throw new Error(`CRC 校验失败`);
        }

        const schemeColorCounts = [];
        for (let i = 0; i < schemeCount; i++) schemeColorCounts.push(bytes[SCHEME_TBL_OFF + i]);

        const paletteSlots = 1 << bitsPerFace;
        const perSchemeFaceBytes = Math.ceil((faceCount * bitsPerFace) / 8);

        const schemes = [];
        for (let i = 0; i < schemeCount; i++) {
            const count = schemeColorCounts[i];
            const palette = [];
            const palOff = paletteOff + i * paletteSlots * 3;
            for (let j = 0; j < count; j++) {
                const o = palOff + j * 3;
                palette.push([bytes[o], bytes[o + 1], bytes[o + 2]]);
            }

            const fiOff = faceDataOff + i * perSchemeFaceBytes;
            const faceIndices = unpackFaceIndices(bytes, fiOff, bitsPerFace, faceCount);

            const facesByColor = Array.from({ length: count }, () => []);
            for (let f = 0; f < faceIndices.length; f++) {
                const ci = faceIndices[f];
                if (ci < count) facesByColor[ci].push(f);
            }

            schemes.push({ colorCount: count, palette, faceIndices, facesByColor });
        }

        return { asciiHdr, faceCount, schemeCount, bitsPerFace, fmtVer, creVer, flags, schemes };
    }
</script>

<style lang="scss" scoped>
    .viewer-page {
        display: flex;
        height: 100%;
        overflow: hidden;
    }

    /* ── 左侧面板 ─────────────────────────────────────────── */
    .config-panel {
        width: 380px;
        flex-shrink: 0;
        border-right: 1px solid #e8ecf0;
        overflow-y: auto;
        padding: 32px 24px;
        background: #fafbfc;
    }

    .panel-header {
        margin-bottom: 28px;

        .panel-title {
            font-size: 20px;
            color: #1a1a2e;
            font-weight: 700;
        }

        .panel-desc {
            margin-top: 6px;
            font-size: 13px;
            color: #8c8c8c;
        }
    }

    .panel-block {
        margin-bottom: 20px;

        .block-label {
            font-size: 13px;
            font-weight: 600;
            color: #1a1a2e;
            margin-bottom: 10px;
        }

        .block-header {
            display: flex;
            align-items: center;
            justify-content: space-between;
            margin-bottom: 10px;

            .block-label {
                margin-bottom: 0;
            }
        }
    }

    .file-upload {
        :deep(.el-upload) {
            width: 100%;
        }

        :deep(.el-upload-dragger) {
            padding: 20px;
            border-radius: 10px;
            border-color: #d0d5dd;
            background: #fff;
            transition: border-color 0.2s;

            &:hover {
                border-color: #667eea;
            }
        }
    }

    .upload-inner {
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 8px;

        .upload-icon {
            font-size: 28px;
            color: #667eea;
        }

        .upload-text {
            font-size: 13px;
            color: #606266;

            .file-name {
                color: #667eea;
                font-weight: 500;
                word-break: break-all;
            }
        }
    }

    .start-btn {
        width: 100%;
        height: 44px;
        border-radius: 10px;
        font-size: 15px;
        font-weight: 600;
    }

    .info-grid {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 8px;

        .info-item {
            background: #fff;
            border-radius: 8px;
            padding: 8px 12px;
            border: 1px solid #e8ecf0;

            .info-label {
                display: block;
                font-size: 11px;
                color: #8c8c8c;
                margin-bottom: 2px;
            }

            .info-value {
                font-size: 14px;
                font-weight: 600;
                color: #1a1a2e;
            }
        }
    }

    .flag-list {
        display: flex;
        flex-wrap: wrap;
        gap: 6px;

        .flag-badge {
            padding: 3px 12px;
            border-radius: 12px;
            font-size: 12px;
            background: #f0f2f5;
            color: #606266;

            &.active {
                background: #667eea;
                color: #fff;
            }
        }
    }

    .scheme-tabs {
        display: flex;
        flex-wrap: wrap;
        gap: 6px;

        .scheme-tab {
            padding: 5px 14px;
            border-radius: 8px;
            cursor: pointer;
            background: #f0f2f5;
            border: 2px solid transparent;
            font-size: 12px;
            color: #606266;
            transition: all 0.2s;

            &.active {
                border-color: #667eea;
                color: #667eea;
                background: #f0f2ff;
            }

            &:hover {
                background: #e8ecf0;
            }
        }
    }

    .color-table-wrap {
        max-height: 320px;
        overflow-y: auto;
        border-radius: 8px;
        border: 1px solid #e8ecf0;
        background: #fff;
    }

    .color-table {
        width: 100%;
        border-collapse: collapse;

        th {
            text-align: left;
            font-size: 11px;
            color: #8c8c8c;
            padding: 6px 10px;
            border-bottom: 1px solid #e8ecf0;
            position: sticky;
            top: 0;
            background: #fff;
        }

        td {
            padding: 6px 10px;
            font-size: 12px;
        }
    }

    .color-row {
        cursor: pointer;
        transition: background 0.15s;

        &:hover {
            background: #f7f8fa;
        }

        &.highlight {
            background: #f0f2ff;
        }

        &.modified {
            .idx-cell::after {
                content: '';
                display: inline-block;
                width: 5px;
                height: 5px;
                border-radius: 50%;
                background: #e6a23c;
                margin-left: 4px;
                vertical-align: middle;
            }
        }
    }

    .color-cell {
        :deep(.el-color-picker) {
            width: 36px;
            height: 36px;
        }

        :deep(.el-color-picker__trigger) {
            width: 36px;
            height: 36px;
            padding: 3px;
            border-radius: 6px;
        }
    }

    .modified-dot {
        display: inline-block;
        width: 5px;
        height: 5px;
        border-radius: 50%;
        background: #e6a23c;
        margin-left: 4px;
        vertical-align: middle;
    }

    .idx-cell {
        color: #8c8c8c;
    }

    .swatch {
        display: inline-block;
        width: 28px;
        height: 18px;
        border-radius: 3px;
        border: 1px solid rgba(0, 0, 0, 0.06);
        vertical-align: middle;
    }

    .hex-cell {
        font-family: monospace;
        color: #1a1a2e;
    }

    .cnt-cell {
        text-align: right;
        color: #1a1a2e;
    }

    .pct-cell {
        color: #67c23a;
    }

    /* ── 右侧预览 ─────────────────────────────────────────── */
    .preview-panel {
        flex: 1;
        display: flex;
        flex-direction: column;
        overflow: hidden;
    }

    .preview-header {
        padding: 16px 24px;
        border-bottom: 1px solid #e8ecf0;
        display: flex;
        align-items: center;
        justify-content: space-between;
        background: #fafbfc;

        h3 {
            font-size: 15px;
            color: #1a1a2e;
            font-weight: 600;
        }

        .render-status {
            font-size: 12px;
            color: #667eea;
        }
    }

    .viewer-container {
        flex: 1;
        position: relative;
        overflow: hidden;
    }
</style>
