<template>
    <section class="viewer-page tool-layout" aria-label="FCOL 模型查看器">
        <!-- 左侧配置面板 -->
        <div class="config-panel">
            <!-- 上传 GLB -->
            <div class="panel-block">
                <div class="workspace-heading"
                    ><p class="block-label">1. 上传 GLB 模型</p><ReturnLink inline
                /></div>
                <el-upload
                    class="file-upload"
                    drag
                    :auto-upload="false"
                    :show-file-list="false"
                    accept=".glb"
                    @change="fileAction.handleGlbSelect"
                >
                    <div class="upload-inner">
                        <el-icon class="upload-icon"><UploadFilled /></el-icon>
                        <div class="upload-text">
                            <span v-if="!state.glbFile">拖拽或点击选择 .glb 文件</span>
                            <span v-else class="file-name">{{ state.glbFile.name }}</span>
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
                    @change="fileAction.handleFcolSelect"
                >
                    <div class="upload-inner">
                        <el-icon class="upload-icon"><Document /></el-icon>
                        <div class="upload-text">
                            <span v-if="!state.fcolFile">拖拽或点击选择 .fcol 文件</span>
                            <span v-else class="file-name">{{ state.fcolFile.name }}</span>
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
                    :loading="state.isProcessing"
                    :disabled="
                        !state.glbFile ||
                        !state.fcolParsed ||
                        state.isLoadingModel ||
                        state.isProcessing
                    "
                    @click="renderAction.applyFcolToModel"
                >
                    {{ state.isProcessing ? '处理中...' : '应用颜色分组' }}
                </el-button>
            </div>

            <!-- FCOL 文件信息 -->
            <div v-if="state.fcolParsed" class="panel-block">
                <p class="block-label">文件信息</p>
                <div class="info-grid">
                    <div class="info-item">
                        <span class="info-label">Magic</span>
                        <span class="info-value">{{ state.fcolParsed.asciiHdr }}</span>
                    </div>
                    <div class="info-item">
                        <span class="info-label">格式版本</span>
                        <span class="info-value">{{
                            paletteAction.hexVer(state.fcolParsed.fmtVer)
                        }}</span>
                    </div>
                    <div class="info-item">
                        <span class="info-label">面数</span>
                        <span class="info-value">{{
                            state.fcolParsed.faceCount.toLocaleString()
                        }}</span>
                    </div>
                    <div class="info-item">
                        <span class="info-label">方案数</span>
                        <span class="info-value">{{ state.fcolParsed.schemeCount }}</span>
                    </div>
                    <div class="info-item">
                        <span class="info-label">Bits/Face</span>
                        <span class="info-value">{{ state.fcolParsed.bitsPerFace }}</span>
                    </div>
                </div>
            </div>

            <!-- Flags -->
            <div v-if="state.fcolParsed" class="panel-block">
                <p class="block-label">Flags</p>
                <div class="flag-list">
                    <template v-if="state.fcolParsed.flags === 0">
                        <span class="flag-badge">none</span>
                    </template>
                    <template v-else>
                        <span
                            v-for="(name, i) in FLAG_NAMES"
                            :key="i"
                            class="flag-badge"
                            :class="{ active: (state.fcolParsed.flags >> i) & 1 }"
                            >{{ name }}</span
                        >
                    </template>
                </div>
            </div>

            <!-- Scheme 切换 -->
            <div v-if="state.fcolParsed && state.fcolParsed.schemes.length > 1" class="panel-block">
                <p class="block-label">颜色方案</p>
                <div class="scheme-tabs">
                    <div
                        v-for="(s, i) in state.fcolParsed.schemes"
                        :key="i"
                        class="scheme-tab"
                        :class="{ active: state.activeSchemeIdx === i }"
                        @click="paletteAction.switchScheme(i)"
                    >
                        Scheme {{ i }} ({{ s.colorCount }} 色)
                    </div>
                </div>
            </div>

            <!-- 颜色表 -->
            <div v-if="activeScheme" class="panel-block">
                <div class="block-header">
                    <p class="block-label">调色板 &amp; 面分布</p>
                    <el-button
                        v-if="hasColorChanges"
                        size="small"
                        text
                        @click="paletteAction.resetPalette"
                    >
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
                                    modified: paletteAction.isColorModified(ci)
                                }"
                            >
                                <td class="idx-cell">{{ ci }}</td>
                                <td class="color-cell">
                                    <el-color-picker
                                        :model-value="
                                            paletteAction.rgbToHex(...activeScheme.palette[ci])
                                        "
                                        size="default"
                                        :show-alpha="false"
                                        @change="(val) => paletteAction.onColorChange(ci, val)"
                                        @click.stop
                                    />
                                </td>
                                <td class="cnt-cell">{{
                                    paletteAction.getCount(ci).toLocaleString()
                                }}</td>
                                <td class="pct-cell">{{ paletteAction.getPct(ci) }}%</td>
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
                <span v-if="state.renderStatus" class="render-status">{{
                    state.renderStatus
                }}</span>
            </div>
            <div ref="viewerRef" class="viewer-container">
                <PreviewHint v-if="!state.glbFile">打开 GLB 模型，再载入 FCOL 配色。</PreviewHint>
            </div>
        </div>
    </section>
</template>

<script setup>
    import { ref, watch, computed, reactive, onMounted, onBeforeUnmount } from 'vue';
    import * as THREE from 'three';
    import { ElMessage } from 'element-plus';
    import { Document, RefreshLeft, UploadFilled } from '@element-plus/icons-vue';

    import ReturnLink from '@/components/ReturnLink.vue';
    import PreviewHint from '@/components/PreviewHint.vue';

    import { ModelLoader, SceneManager } from '@/utils/threeScene';
    import { runWorker } from '@/services/runWorker';
    import { unpackGeometry } from '@/utils/geometryPacket';
    import FcolWorker from '@/workers/fcolWorker.js?worker';

    const FLAG_NAMES = ['CRC present', 'Compressed', 'Has LOD', 'Extended palette'];

    const state = reactive({
        glbFile: null,
        fcolFile: null,
        fcolParsed: null,
        activeSchemeIdx: 0,
        isLoadingModel: false,
        isProcessing: false,
        renderStatus: '',
        originalPalettes: {}
    });

    const viewerRef = ref(null);
    let sceneCtx = null;

    let groupedMesh = null;
    let modelRead;
    let paletteRead;
    let grouping;

    const hasColorChanges = computed(() => {
        if (!state.fcolParsed) return false;
        for (const key of Object.keys(state.originalPalettes)) {
            const [si, ci] = key.split(':').map(Number);
            const orig = state.originalPalettes[key];
            const cur = state.fcolParsed.schemes[si]?.palette[ci];
            if (!cur) continue;
            if (orig[0] !== cur[0] || orig[1] !== cur[1] || orig[2] !== cur[2]) return true;
        }
        return false;
    });

    const activeScheme = computed(() => {
        if (!state.fcolParsed || !state.fcolParsed.schemes.length) return null;
        return state.fcolParsed.schemes[state.activeSchemeIdx];
    });

    const sortedIndices = computed(() => {
        if (!activeScheme.value) return [];
        const s = activeScheme.value;
        return s.palette.map((_, i) => i).sort((a, b) => s.counts[b] - s.counts[a]);
    });

    watch(
        () => state.fcolParsed,
        (val) => {
            if (val) {
                state.originalPalettes = {};
                val.schemes.forEach((scheme, si) => {
                    scheme.palette.forEach((rgb, ci) => {
                        state.originalPalettes[paletteAction.paletteKey(si, ci)] = [...rgb];
                    });
                });
            } else {
                state.originalPalettes = {};
            }
        }
    );

    onMounted(() => {
        sceneCtx = SceneManager.create(viewerRef.value);
        sceneCtx.scene.background = new THREE.Color(0x101e29);
        window.addEventListener('resize', renderAction.handleResize);
    });

    onBeforeUnmount(() => {
        window.removeEventListener('resize', renderAction.handleResize);
        modelRead?.abort();
        paletteRead?.abort();
        grouping?.abort();
        SceneManager.clearModel(sceneCtx);
        SceneManager.dispose(sceneCtx);
    });

    const fileAction = {
        async handleGlbSelect(uploadFile) {
            const file = uploadFile.raw;
            if (!file) return;
            modelRead?.abort();
            grouping?.abort();
            const request = new AbortController();
            modelRead = request;
            state.isLoadingModel = true;
            state.renderStatus = '加载模型中...';

            try {
                const model = await ModelLoader.loadFromFile(file);
                request.signal.throwIfAborted();
                ModelLoader.addToScene(sceneCtx, model);
                state.glbFile = file;
                groupedMesh = null;
                state.renderStatus = '模型已加载，请上传 FCOL 文件';
            } catch (err) {
                if (request.signal.aborted) return;
                state.renderStatus = '';
                ElMessage.error('GLB 加载失败: ' + err.message);
            } finally {
                if (modelRead === request) state.isLoadingModel = false;
            }
        },

        async handleFcolSelect(uploadFile) {
            const file = uploadFile.raw;
            if (!file) return;
            state.fcolFile = file;
            state.activeSchemeIdx = 0;

            paletteRead?.abort();
            grouping?.abort();
            const request = new AbortController();
            paletteRead = request;
            state.fcolParsed = null;
            try {
                const parsed = await runWorker(FcolWorker, { file }, request.signal);
                request.signal.throwIfAborted();
                state.fcolParsed = parsed;
                state.renderStatus = 'FCOL 已解析，点击「应用颜色分组」渲染';
            } catch (error) {
                if (!request.signal.aborted) ElMessage.error('FCOL 解析失败: ' + error.message);
            }
        }
    };

    const renderAction = {
        handleResize() {
            SceneManager.resize(sceneCtx);
        },

        async applyFcolToModel() {
            const scheme = activeScheme.value;
            if (!state.glbFile || !scheme || state.isLoadingModel) return;
            grouping?.abort();
            const request = new AbortController();
            grouping = request;
            state.isProcessing = true;
            state.renderStatus = '正在构建分组网格...';
            try {
                // 面索引仍用于切换方案，传给 Worker 的是独占副本。
                const faceIndices = scheme.faceIndices.slice();
                const data = {
                    file: state.glbFile,
                    scheme: { faceIndices, palette: scheme.palette.map((rgb) => [...rgb]) }
                };
                const packet = await runWorker(FcolWorker, data, request.signal, [
                    faceIndices.buffer
                ]);
                request.signal.throwIfAborted();
                const materials = scheme.palette.map(([r, g, b]) => {
                    const color = new THREE.Color().setRGB(
                        r / 255,
                        g / 255,
                        b / 255,
                        THREE.SRGBColorSpace
                    );
                    return new THREE.MeshStandardMaterial({
                        color,
                        roughness: 0.5,
                        metalness: 0.05
                    });
                });
                groupedMesh = new THREE.Mesh(unpackGeometry(packet), materials);
                groupedMesh.name = 'fcol-grouped-mesh';
                ModelLoader.addToScene(sceneCtx, groupedMesh);
                state.renderStatus = `已渲染 — Scheme ${state.activeSchemeIdx}，${scheme.colorCount} 色`;
            } catch (error) {
                if (request.signal.aborted) return;
                state.renderStatus = '';
                ElMessage.error('渲染失败: ' + error.message);
            } finally {
                if (grouping === request) state.isProcessing = false;
            }
        },

        updateSingleMaterial(ci, [r, g, b]) {
            if (!groupedMesh || !Array.isArray(groupedMesh.material)) return;
            const mat = groupedMesh.material[ci];
            if (mat) {
                mat.color.setRGB(r / 255, g / 255, b / 255, THREE.SRGBColorSpace);
            }
        },

        updateLiveMaterials() {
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
    };

    const paletteAction = {
        paletteKey(schemeIdx, colorIdx) {
            return `${schemeIdx}:${colorIdx}`;
        },

        onColorChange(ci, val) {
            if (!val || !activeScheme.value) return;
            const rgb = paletteAction.hexToRgb(val);
            if (!rgb) return;
            // 更新 scheme 的 palette
            activeScheme.value.palette[ci] = rgb;
            // 如果已经渲染了，只更新对应那一个材质
            renderAction.updateSingleMaterial(ci, rgb);
        },

        isColorModified(ci) {
            if (!activeScheme.value) return false;
            const key = paletteAction.paletteKey(state.activeSchemeIdx, ci);
            const orig = state.originalPalettes[key];
            if (!orig) return false;
            const cur = activeScheme.value.palette[ci];
            return orig[0] !== cur[0] || orig[1] !== cur[1] || orig[2] !== cur[2];
        },

        resetPalette() {
            if (!state.fcolParsed) return;
            state.fcolParsed.schemes.forEach((scheme, si) => {
                scheme.palette.forEach((rgb, ci) => {
                    const key = paletteAction.paletteKey(si, ci);
                    const orig = state.originalPalettes[key];
                    if (orig) scheme.palette[ci] = [...orig];
                });
            });
            renderAction.updateLiveMaterials();
            ElMessage.success('已重置为原始颜色');
        },

        switchScheme(idx) {
            state.activeSchemeIdx = idx;
            if (state.glbFile && state.fcolParsed) {
                renderAction.applyFcolToModel();
            }
        },

        getCount(ci) {
            if (!activeScheme.value) return 0;
            return activeScheme.value.counts[ci];
        },

        getPct(ci) {
            if (!state.fcolParsed) return '0.0';
            return ((paletteAction.getCount(ci) / state.fcolParsed.faceCount) * 100).toFixed(1);
        },

        hexVer(n) {
            return `${(n >> 8) & 0xff}.${n & 0xff}`;
        },

        rgbToHex(r, g, b) {
            return '#' + [r, g, b].map((v) => v.toString(16).padStart(2, '0')).join('');
        },

        hexToRgb(hex) {
            const m = hex.match(/^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i);
            if (!m) return null;
            return [parseInt(m[1], 16), parseInt(m[2], 16), parseInt(m[3], 16)];
        }
    };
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
</style>
