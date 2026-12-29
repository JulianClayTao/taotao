<template>
    <section class="viewer-page tool-layout" aria-label="FCOL 模型查看器">
        <!-- 当前模型与分组操作 -->
        <header
            ><ReturnLink inline /><h2>FCOL 模型查看器</h2><span class="format">GLB + FCOL</span
            ><span class="render-status" role="status">{{
                state.renderStatus || '本地处理'
            }}</span></header
        >

        <!-- 左侧配置面板 -->
        <div class="config-panel">
            <!-- 上传 GLB -->
            <div class="panel-block">
                <p class="block-label">模型网格<small>GLB</small></p
                ><el-upload
                    class="file-upload"
                    :disabled="unavailable"
                    drag
                    :auto-upload="false"
                    :show-file-list="false"
                    accept=".glb"
                    @change="fileAction.handleGlbSelect"
                >
                    <div class="upload-inner">
                        <el-icon class="upload-icon"><UploadFilled /></el-icon>
                        <div class="upload-text">
                            <span v-if="!state.glbFile">拖入或选择 GLB 模型</span>
                            <span v-else class="file-name">{{ state.glbFile.name }}</span>
                        </div>
                    </div>
                </el-upload>
            </div>

            <!-- 上传 FCOL -->
            <div class="panel-block">
                <p class="block-label">颜色分组<small>FCOL</small></p>
                <el-upload
                    class="file-upload"
                    :disabled="unavailable"
                    drag
                    :auto-upload="false"
                    :show-file-list="false"
                    accept=".fcol"
                    @change="fileAction.handleFcolSelect"
                >
                    <div class="upload-inner">
                        <el-icon class="upload-icon"><Document /></el-icon>
                        <div class="upload-text">
                            <span v-if="!state.fcolFile">拖入或选择 FCOL 配色</span>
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
                        state.isReadingPalette ||
                        state.isProcessing
                    "
                    @click="renderAction.applyFcolToModel"
                >
                    {{ state.isProcessing ? '处理中...' : '应用颜色分组' }}
                </el-button>
            </div>

            <!-- Scheme 切换 -->
            <div v-if="state.fcolParsed && state.fcolParsed.schemes.length > 1" class="panel-block">
                <p class="block-label">颜色方案</p>
                <div class="scheme-tabs">
                    <button
                        v-for="(s, i) in state.fcolParsed.schemes"
                        :key="i"
                        class="scheme-tab"
                        :disabled="state.isReadingPalette"
                        :aria-pressed="state.activeSchemeIdx === i"
                        :class="{ active: state.activeSchemeIdx === i }"
                        @click="paletteAction.switchScheme(i)"
                    >
                        方案 {{ i + 1 }} · {{ s.colorCount }} 色
                    </button>
                </div>
            </div>

            <!-- 颜色表 -->
            <div v-if="activeScheme" class="panel-block">
                <div class="block-header">
                    <p class="block-label">调色板与面数</p>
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
                <div class="distribution" aria-label="面数占比"
                    ><i
                        v-for="ci in sortedIndices"
                        :key="ci"
                        :title="
                            paletteAction.rgbToHex(...activeScheme.palette[ci]) +
                            ' · ' +
                            paletteAction.getPct(ci) +
                            '%'
                        "
                        :style="{
                            flexGrow: paletteAction.getCount(ci),
                            background: paletteAction.rgbToHex(...activeScheme.palette[ci])
                        }"
                    ></i
                ></div>
                <el-config-provider :locale="zhCn"
                    ><div class="color-table-wrap">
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
                                            popper-class="tool-color-panel"
                                            :clearable="false"
                                            color-format="hex"
                                            :model-value="
                                                paletteAction.rgbToHex(...activeScheme.palette[ci])
                                            "
                                            size="default"
                                            :aria-label="'调整分组 ' + ci + ' 的颜色'"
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
                </el-config-provider>
            </div>

            <!-- 附加文件信息 -->
            <details v-if="state.fcolParsed" class="panel-block"
                ><summary>文件参数与标记</summary
                ><div class="info-grid">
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
            </details>
        </div>

        <!-- 右侧 3D 预览 -->
        <div class="preview-panel">
            <div class="preview-header"
                ><h3>三维预览</h3
                ><el-button :disabled="!state.glbFile" @click="preview.controls.reset()"
                    >重置视角</el-button
                ></div
            >
            <div ref="viewerRef" class="viewer-container">
                <PreviewHint
                    v-if="!state.glbFile"
                    :unavailable="unavailable"
                    title="查看模型的颜色分布"
                    >在左侧打开 GLB 模型，再配对相应的 FCOL 文件。</PreviewHint
                >
            </div>
            <footer class="view-footer"
                ><span>左键旋转 · 右键平移 · 滚轮缩放</span
                ><span v-if="state.fcolParsed"
                    >{{ state.fcolParsed.faceCount.toLocaleString() }} 面 ·
                    {{ state.fcolParsed.schemeCount }} 套方案</span
                ></footer
            >
        </div>
    </section>
</template>

<script setup>
    import { watch, computed, reactive, onBeforeUnmount } from 'vue';
    import * as THREE from 'three';
    import { ElMessage } from 'element-plus';
    import { Document, RefreshLeft, UploadFilled } from '@element-plus/icons-vue';
    import zhCn from 'element-plus/es/locale/lang/zh-cn';

    import ReturnLink from '@/components/ReturnLink.vue';
    import PreviewHint from '@/components/PreviewHint.vue';

    import { ModelLoader, SceneManager } from '@/utils/threeScene';
    import { runWorker } from '@/services/runWorker';
    import { releaseModel } from '@/utils/releaseModel';
    import { unpackGeometry } from '@/utils/geometryPacket';
    import { useModelPreview } from '@/hooks/useModelPreview';
    import FcolWorker from '@/workers/fcolWorker.js?worker';

    const FLAG_NAMES = ['CRC present', 'Compressed', 'Has LOD', 'Extended palette'];

    const state = reactive({
        glbFile: null,
        fcolFile: null,
        fcolParsed: null,
        activeSchemeIdx: 0,
        isLoadingModel: false,
        isReadingPalette: false,
        isProcessing: false,
        renderStatus: '',
        originalPalettes: {}
    });

    const { viewerRef, preview, unavailable } = useModelPreview(0xe9f0f0);

    let groupedMesh = null;
    let displayedScheme = null;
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

    onBeforeUnmount(() => {
        modelRead?.abort();
        paletteRead?.abort();
        grouping?.abort();
        SceneManager.clearModel(preview.value);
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
                if (request.signal.aborted) {
                    releaseModel(model);
                    return;
                }
                ModelLoader.addToScene(preview.value, model);
                state.glbFile = file;
                groupedMesh = null;
                displayedScheme = null;
                state.renderStatus = state.fcolParsed
                    ? '文件已就绪，可以应用颜色分组'
                    : '模型已加载，请选择 FCOL 文件';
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
            state.isReadingPalette = true;
            state.renderStatus = '解析配色中…';

            paletteRead?.abort();
            grouping?.abort();
            const request = new AbortController();
            paletteRead = request;

            try {
                const parsed = await runWorker(FcolWorker, { file }, request.signal);
                request.signal.throwIfAborted();
                if (!parsed.schemes.length) throw new Error('未找到可用的配色方案');
                state.fcolFile = file;
                state.activeSchemeIdx = 0;
                state.fcolParsed = parsed;
                displayedScheme = null;
                state.renderStatus = state.glbFile
                    ? '文件已就绪，可以应用颜色分组'
                    : '配色已加载，请选择 GLB 文件';
            } catch (error) {
                if (request.signal.aborted) return;
                state.renderStatus = '配色读取失败，已保留原预览';
                ElMessage.error('FCOL 解析失败: ' + error.message);
            } finally {
                if (paletteRead === request) state.isReadingPalette = false;
            }
        }
    };

    const renderAction = {
        async applyFcolToModel() {
            const scheme = activeScheme.value;
            if (!state.glbFile || !scheme) return;
            if (state.isLoadingModel || state.isReadingPalette) return;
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
                // 面分组沿用同一模型的世界坐标，切换配色不打断用户的观察角度。
                displayedScheme = scheme;
                ModelLoader.addToScene(preview.value, groupedMesh, { fit: false });
                state.renderStatus = `已应用方案 ${state.activeSchemeIdx + 1} · ${scheme.colorCount} 色`;
            } catch (error) {
                if (request.signal.aborted) return;
                state.renderStatus = '';
                ElMessage.error('渲染失败: ' + error.message);
            } finally {
                if (grouping === request) state.isProcessing = false;
            }
        },

        updateSingleMaterial(ci, [r, g, b]) {
            if (!groupedMesh || displayedScheme !== activeScheme.value) return;
            const mat = groupedMesh.material[ci];
            if (mat) {
                mat.color.setRGB(r / 255, g / 255, b / 255, THREE.SRGBColorSpace);
                preview.value.invalidate();
            }
        },

        updateLiveMaterials() {
            if (!groupedMesh || displayedScheme !== activeScheme.value) return;
            const scheme = activeScheme.value;
            const materials = groupedMesh.material;

            scheme.palette.forEach(([r, g, b], ci) => {
                if (materials[ci]) {
                    materials[ci].color.setRGB(r / 255, g / 255, b / 255, THREE.SRGBColorSpace);
                }
            });
            preview.value.invalidate();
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
            if (state.activeSchemeIdx === idx) return;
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
            if (!state.fcolParsed?.faceCount) return '0.0';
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

<style scoped lang="scss">
    .viewer-page {
        .upload-inner,
        .block-header,
        .flag-list,
        .scheme-tabs {
            display: flex;
            align-items: center;
            gap: 8px;
        }
        .upload-inner {
            justify-content: center;
            .upload-text {
                margin: 0;
            }
        }
        .block-header {
            justify-content: space-between;
        }
        .flag-list,
        .scheme-tabs {
            flex-wrap: wrap;
        }
        .distribution {
            display: flex;
            border: 1px solid var(--ui-line);
            border-radius: 6px;
            overflow: hidden;
            height: 22px;
            margin-bottom: 12px;
        }
        .color-table {
            width: 100%;
            border-collapse: collapse;
            font-size: 13px;
            font-variant-numeric: tabular-nums;
            th,
            td {
                text-align: center;
                padding: 6px;
                border-bottom: 1px solid var(--ui-line);
            }
            th {
                background: var(--ui-base);
                color: var(--ui-muted);
            }
            .color-row:hover,
            .modified {
                background: var(--ui-selected);
            }
            .cnt-cell {
                text-align: right;
            }
        }
        summary {
            cursor: pointer;
            font-weight: 600;
        }
        .info-grid {
            margin: 15px 0;
            display: grid;
            gap: 6px;
            .info-item {
                display: flex;
                justify-content: space-between;
            }
        }
        .info-label {
            color: var(--ui-muted);
        }
        .flag-badge {
            background: var(--ui-base);
            color: var(--ui-muted);
            padding: 4px 7px;
            border-radius: 5px;
            font-size: 12px;
            &.active {
                color: var(--ui-accent);
                background: var(--ui-selected);
            }
        }
    }
</style>
