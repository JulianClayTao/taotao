<template>
    <section class="quant-page tool-layout" aria-label="3D 模型颜色量化">
        <!-- 颜色工作台 -->
        <header
            ><ReturnLink inline /><h2>3D 模型颜色量化</h2><span class="format">GLB</span>
            <span class="render-status" role="status">{{
                state.quantizing ? '正在提取贴图颜色…' : state.status
            }}</span></header
        >

        <!-- 模型导入与量化设置 -->
        <div class="side-panel">
            <div class="panel-block">
                <p class="block-label">模型文件</p>
                <el-upload
                    :disabled="unavailable"
                    drag
                    :auto-upload="false"
                    :show-file-list="false"
                    accept=".glb"
                    @change="fileAction.handleFileUpload"
                >
                    <el-icon class="upload-icon"><Upload /></el-icon>
                    <p class="upload-text">{{ state.fileName || '拖入 GLB 或点击选择' }}</p>
                    <p class="upload-hint">需要带颜色贴图的模型</p></el-upload
                >
            </div>

            <!-- 颜色数量选择 -->
            <div class="panel-block">
                <p class="block-label">目标色数</p>
                <div class="count-switch">
                    <button
                        class="switch-btn auto"
                        :aria-pressed="state.autoMapping"
                        :class="{ active: state.autoMapping }"
                        @click="paletteAction.handleAutoMapping"
                    >
                        自动 · 6 色
                    </button>
                    <button
                        v-for="count in [4, 8, 12]"
                        :key="count"
                        class="switch-btn"
                        :aria-pressed="state.colorCount === count && !state.autoMapping"
                        :class="{ active: state.colorCount === count && !state.autoMapping }"
                        @click="paletteAction.handleColorCountChange(count)"
                    >
                        {{ count }}色
                    </button>
                </div>
            </div>

            <!-- 调色板 -->
            <div v-if="state.palette.length > 0" class="panel-block">
                <p class="block-label">
                    调色板 <small>{{ state.palette.length }} 色 · 点击色块编辑</small></p
                >
                <el-config-provider :locale="zhCn"
                    ><div class="color-grid">
                        <div
                            v-for="(color, index) in state.palette"
                            :key="index"
                            class="color-block"
                        >
                            <el-color-picker
                                popper-class="tool-color-panel"
                                :clearable="false"
                                color-format="hex"
                                :model-value="color"
                                :aria-label="'调整颜色 ' + (index + 1)"
                                size="default"
                                @change="paletteAction.handleColorChange(index, $event)"
                            /><code>{{ color }}</code>
                        </div>
                    </div>
                </el-config-provider>
            </div>

            <!-- 无调色板时的提示 -->
            <div v-else class="panel-block empty-hint">
                <p class="block-label">调色板</p
                ><div class="swatches" aria-hidden="true"
                    ><i v-for="n in state.colorCount" :key="n"></i></div
                ><p class="option-hint">量化完成后，可逐个调整颜色。</p>
            </div>

            <!-- 贴图调试面板 -->
            <div v-if="state.debugCanvasUrl" class="panel-block">
                <p class="block-label">原始贴图</p>
                <img :src="state.debugOriginalUrl" class="debug-texture" alt="original texture" />
                <p class="block-label" style="margin-top: 12px">量化区域标记</p>
                <img :src="state.debugCanvasUrl" class="debug-texture" alt="label map" />
            </div>
        </div>

        <!-- 固定视角对照贴图与量化结果 -->
        <section
            class="preview-panel"
            @dragover.prevent
            @drop.prevent="fileAction.handleFileUpload({ raw: $event.dataTransfer.files[0] })"
        >
            <div class="preview-header">
                <div class="view-tabs">
                    <button
                        v-for="(label, mode) in MODES"
                        :key="mode"
                        class="tab-btn"
                        :class="{ active: state.viewMode === mode }"
                        :aria-pressed="state.viewMode === mode"
                        :disabled="!state.modelLoaded || (mode === 'quantized' && !state.quantized)"
                        @click="renderAction.switchView(mode)"
                        >{{ label }}</button
                    ></div
                >
                <el-button :disabled="!state.modelLoaded" @click="preview.controls.reset()"
                    >重置视角</el-button
                >
            </div>
            <div ref="viewerRef" class="viewer-container">
                <PreviewHint
                    v-if="!state.modelLoaded"
                    :unavailable="unavailable"
                    title="从模型贴图提取颜色"
                    >拖入 GLB，或从左侧打开模型。你可以随时切换原色与量化结果。</PreviewHint
                >
            </div>
            <footer class="view-footer"
                ><span>左键旋转 · 右键平移 · 滚轮缩放</span
                ><span>{{ state.faceCount.toLocaleString() }} 个三角面</span></footer
            >
        </section>
    </section>
</template>

<script setup>
    import { reactive, onBeforeUnmount } from 'vue';
    import * as THREE from 'three';
    import { ElMessage } from 'element-plus';
    import { Upload } from '@element-plus/icons-vue';
    import zhCn from 'element-plus/es/locale/lang/zh-cn';

    import ReturnLink from '@/components/ReturnLink.vue';
    import PreviewHint from '@/components/PreviewHint.vue';

    import { ModelLoader } from '@/utils/threeScene';
    import { runWorker } from '@/services/runWorker';
    import { releaseModel } from '@/utils/releaseModel';
    import { unpackGeometry } from '@/utils/geometryPacket';
    import { useModelPreview } from '@/hooks/useModelPreview';
    import QuantizeWorker from '@/workers/quantizeWorker.js?worker';
    import { findTexturedMesh } from '@/utils/quantization/findTexturedMesh';

    const MODES = { original: '原始模型', quantized: '量化模型' };
    const state = reactive({
        status: '本地处理',
        colorCount: 4,
        autoMapping: false,
        modelLoaded: false,
        quantizing: false,
        quantized: false,
        fileName: '',
        palette: [],
        viewMode: 'original',
        faceCount: 0,
        debugCanvasUrl: '',
        debugOriginalUrl: ''
    });

    const { viewerRef, preview, unavailable } = useModelPreview(0xeeeef5);
    let originalModel = null;
    let quantizedMesh = null;
    let modelBlobUrl = null;
    let quantization;
    let fileRead;

    onBeforeUnmount(() => {
        fileRead?.abort();
        quantization?.abort();
        renderAction.release();
        if (modelBlobUrl) URL.revokeObjectURL(modelBlobUrl);
    });

    const fileAction = {
        async handleFileUpload(uploadFile) {
            const file = uploadFile.raw;
            if (!file || unavailable.value) return;

            if (!file.name.toLowerCase().endsWith('.glb')) {
                ElMessage.error('请上传 .glb 格式的模型文件');
                return;
            }

            fileRead?.abort();
            const request = new AbortController();
            fileRead = request;
            try {
                const next = await ModelLoader.loadFromFile(file);
                if (request.signal.aborted) {
                    releaseModel(next);
                    return;
                }
                quantization?.abort();
                renderAction.release();
                if (modelBlobUrl) URL.revokeObjectURL(modelBlobUrl);
                modelBlobUrl = URL.createObjectURL(file);
                originalModel = next;

                preview.value.scene.add(originalModel);
                ModelLoader.fitCamera(preview.value, originalModel, 1.7, [0.7, 0.5, 0.7]);
                state.debugCanvasUrl = '';
                state.debugOriginalUrl = '';
                state.modelLoaded = true;
                state.quantized = false;
                state.fileName = file.name;
                state.palette = [];
                state.viewMode = 'original';
                quantizedMesh = null;

                // 计算面片数
                let faces = 0;
                originalModel.traverse((child) => {
                    if (child.isMesh && child.geometry) {
                        const geo = child.geometry;
                        const idx = geo.getIndex();
                        faces += idx ? idx.count / 3 : geo.getAttribute('position').count / 3;
                    }
                });
                state.faceCount = faces;

                state.status = '模型已加载';
                await paletteAction.doQuantize();
            } catch (error) {
                if (request.signal.aborted) return;
                console.error('模型加载失败:', error);
                ElMessage.error('模型加载失败');
            }
        }
    };

    const renderAction = {
        release() {
            for (const root of [originalModel, quantizedMesh]) {
                if (!root) continue;
                root.removeFromParent();
                releaseModel(root);
            }
        },

        switchView(mode) {
            if (!originalModel || (mode === 'quantized' && !quantizedMesh)) return;
            // 两个版本留在同一场景，只改变可见性，保留用户刚调整的视角。
            state.viewMode = mode;
            originalModel.visible = mode === 'original';
            if (quantizedMesh) quantizedMesh.visible = mode === 'quantized';
            preview.value.invalidate();
        }
    };
    const paletteAction = {
        async handleAutoMapping() {
            if (state.autoMapping && state.quantized && !state.quantizing) return;
            state.autoMapping = true;
            state.colorCount = 6;
            if (state.modelLoaded) {
                await paletteAction.doQuantize();
            }
        },

        async handleColorCountChange(count) {
            state.autoMapping = false;
            if (count === state.colorCount && state.quantized) return;
            state.colorCount = count;
            if (state.modelLoaded) {
                await paletteAction.doQuantize();
            }
        },

        async doQuantize() {
            if (!modelBlobUrl) return;

            quantization?.abort();
            const request = new AbortController();
            quantization = request;
            state.quantizing = true;
            try {
                const packet = await runWorker(
                    QuantizeWorker,
                    { url: modelBlobUrl, colorCount: state.colorCount },
                    request.signal
                );
                request.signal.throwIfAborted();
                const source = findTexturedMesh(originalModel).mesh;
                // 量化只重排索引。复用原始顶点属性和 UV，不转移正在预览的缓冲区。
                const geometry = unpackGeometry({ ...packet, attributes: {} });
                geometry.attributes = { ...source.geometry.attributes };
                geometry.morphAttributes = { ...source.geometry.morphAttributes };
                geometry.morphTargetsRelative = source.geometry.morphTargetsRelative;
                const materials = packet.palette.map(
                    (color) =>
                        new THREE.MeshStandardMaterial({ color, roughness: 0.5, metalness: 0.05 })
                );
                if (quantizedMesh) {
                    quantizedMesh.removeFromParent();
                    releaseModel(quantizedMesh);
                }
                quantizedMesh = new THREE.Mesh(geometry, materials);
                quantizedMesh.name = 'quantized-mesh';
                source.updateWorldMatrix(true, false);
                quantizedMesh.matrix.copy(source.matrixWorld);
                quantizedMesh.matrixAutoUpdate = false;
                preview.value.scene.add(quantizedMesh);
                state.palette = packet.palette;
                state.debugCanvasUrl = packet.debugCanvasUrl;
                state.debugOriginalUrl = packet.debugOriginalUrl;
                state.quantized = true;
                renderAction.switchView('quantized');
                state.status = `已提取 ${state.palette.length} 种颜色`;
            } catch (error) {
                if (!request.signal.aborted) {
                    state.status = '量化失败';
                    ElMessage.error('量化失败：' + error.message);
                }
            } finally {
                if (quantization === request) state.quantizing = false;
            }
        },

        handleColorChange(index, newColor) {
            if (!quantizedMesh || !newColor) return;

            const materials = quantizedMesh.material;
            if (Array.isArray(materials) && materials[index]) {
                // 颜色选择器返回的是 sRGB hex，需要用 SRGBColorSpace 设置
                const c = new THREE.Color();
                c.setStyle(newColor, THREE.SRGBColorSpace);
                materials[index].color.copy(c);
                state.palette[index] = newColor;
                renderAction.switchView('quantized');
            }
        }
    };
</script>

<style scoped lang="scss">
    .quant-page {
        .count-switch {
            display: grid;
            grid-template-columns: auto repeat(3, 1fr);
            gap: 5px;
            white-space: nowrap;
        }
        .view-tabs {
            display: flex;
            gap: 6px;
        }
        .swatches {
            display: flex;
            gap: 4px;
            margin-bottom: 12px;
            i {
                flex: 1;
                height: 42px;
                border: 1px dashed #bcc3d5;
                background: var(--ui-base);
                border-radius: 6px;
            }
        }
        .color-grid {
            display: grid;
            grid-template-columns: repeat(2, 1fr);
            gap: 8px;
            .color-block {
                display: flex;
                align-items: center;
                gap: 6px;
                padding: 6px;
                border-radius: 7px;
                background: var(--ui-raised);
                code {
                    font: 13px var(--arcade-mono);
                    text-transform: uppercase;
                }
                :deep(.el-color-picker__trigger) {
                    padding: 0;
                    border: none;
                }
                :deep(.el-color-picker__color) {
                    border: 1px solid #0001;
                    border-radius: 6px;
                    overflow: hidden;
                }
            }
        }
        .debug-texture {
            display: block;
            width: 100%;
            max-height: 240px;
            object-fit: contain;
        }
    }
</style>
