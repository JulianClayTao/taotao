<template>
    <section class="quant-page tool-layout" aria-label="3D 模型颜色量化">
        <!-- 模型导入与量化设置 -->
        <div class="side-panel">
            <div class="panel-block">
                <div class="workspace-heading"
                    ><p class="block-label">模型文件</p><ReturnLink inline
                /></div>
                <el-upload
                    drag
                    :auto-upload="false"
                    :show-file-list="false"
                    accept=".glb"
                    @change="fileAction.handleFileUpload"
                >
                    <el-icon class="upload-icon"><Upload /></el-icon>
                    <p class="upload-text">{{ state.fileName || '拖入或选择 GLB 模型' }}</p>
                </el-upload>
                <p v-if="state.quantizing" class="upload-hint" role="status">正在量化颜色…</p>
            </div>

            <!-- 颜色数量选择 -->
            <div class="panel-block">
                <p class="block-label">设置颜色数量</p>
                <div class="count-switch">
                    <button
                        class="switch-btn auto"
                        :class="{ active: state.autoMapping }"
                        @click="paletteAction.handleAutoMapping"
                    >
                        自动映射
                    </button>
                    <button
                        v-for="count in [4, 8, 12]"
                        :key="count"
                        class="switch-btn"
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
                    {{ state.palette.length }} 个区域，{{ state.palette.length }} 种不同颜色
                </p>
                <div class="color-grid">
                    <div
                        v-for="(color, index) in state.palette"
                        :key="index"
                        class="color-block"
                        :style="{ '--block-bg': color }"
                    >
                        <el-color-picker
                            v-model="state.palette[index]"
                            size="default"
                            @change="paletteAction.handleColorChange(index, $event)"
                        />
                    </div>
                </div>
            </div>

            <!-- 无调色板时的提示 -->
            <div v-else class="panel-block empty-hint">
                <p>上传模型并量化后，颜色将显示在此处</p>
            </div>

            <!-- 贴图调试面板 -->
            <div v-if="state.debugCanvasUrl" class="panel-block">
                <p class="block-label">原始贴图</p>
                <img :src="state.debugOriginalUrl" class="debug-texture" alt="original texture" />
                <p class="block-label" style="margin-top: 12px">量化区域标记</p>
                <img :src="state.debugCanvasUrl" class="debug-texture" alt="label map" />
            </div>
        </div>

        <!-- 模型与量化结果预览 -->
        <div class="canvas-area">
            <div ref="viewerRef" class="viewer-canvas"></div>

            <!-- 模型切换浮动标签 -->
            <div v-if="state.modelLoaded" class="view-tabs">
                <button
                    class="tab-btn"
                    :class="{ active: state.viewMode === 'original' }"
                    @click="renderAction.switchView('original')"
                >
                    原始模型
                </button>
                <button
                    class="tab-btn"
                    :class="{ active: state.viewMode === 'quantized' }"
                    :disabled="!state.quantized"
                    @click="renderAction.switchView('quantized')"
                >
                    量化模型
                </button>
            </div>

            <!-- 等待本地模型 -->
            <PreviewHint v-if="!state.modelLoaded"
                >打开 GLB 模型以预览原始颜色和量化结果。</PreviewHint
            >

            <!-- 左下角面片数 -->
            <div v-if="state.faceCount > 0" class="face-count-badge">
                △ {{ state.faceCount.toLocaleString() }} 面
            </div>
        </div>
    </section>
</template>

<script setup>
    import { ref, reactive, onMounted, onBeforeUnmount } from 'vue';
    import * as THREE from 'three';
    import { ElMessage } from 'element-plus';
    import { Upload } from '@element-plus/icons-vue';

    import ReturnLink from '@/components/ReturnLink.vue';
    import PreviewHint from '@/components/PreviewHint.vue';

    import { ModelLoader, SceneManager } from '@/utils/threeScene';
    import { runWorker } from '@/services/runWorker';
    import { unpackGeometry } from '@/utils/geometryPacket';
    import QuantizeWorker from '@/workers/quantizeWorker.js?worker';
    import { findTexturedMesh } from '@/utils/quantization/findTexturedMesh';

    const state = reactive({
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

    const viewerRef = ref(null);
    let sceneCtx = null;
    let originalModel = null;
    let quantizedMesh = null;
    let modelBlobUrl = null;
    let quantization;
    let fileRead;

    onMounted(() => {
        sceneCtx = SceneManager.create(viewerRef.value);
        sceneCtx.scene.background = new THREE.Color(0x101e29);
        window.addEventListener('resize', renderAction.handleResize);
    });

    onBeforeUnmount(() => {
        window.removeEventListener('resize', renderAction.handleResize);
        fileRead?.abort();
        quantization?.abort();
        SceneManager.clearModel(sceneCtx);
        SceneManager.dispose(sceneCtx);
        if (modelBlobUrl) URL.revokeObjectURL(modelBlobUrl);
    });

    const fileAction = {
        async handleFileUpload(uploadFile) {
            const file = uploadFile.raw;
            if (!file) return;

            if (!file.name.toLowerCase().endsWith('.glb')) {
                ElMessage.error('请上传 .glb 格式的模型文件');
                return;
            }

            fileRead?.abort();
            const request = new AbortController();
            fileRead = request;
            try {
                const next = await ModelLoader.loadFromFile(file);
                request.signal.throwIfAborted();
                quantization?.abort();
                if (modelBlobUrl) URL.revokeObjectURL(modelBlobUrl);
                modelBlobUrl = URL.createObjectURL(file);
                originalModel = next;

                SceneManager.clearModel(sceneCtx);
                const displayClone = originalModel.clone(true);
                sceneCtx.model = displayClone;
                sceneCtx.scene.add(displayClone);
                ModelLoader.fitCamera(sceneCtx, displayClone, 2.2, [0.7, 0.5, 0.7]);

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

                ElMessage.success('模型加载成功');
                await paletteAction.doQuantize();
            } catch (error) {
                if (request.signal.aborted) return;
                console.error('模型加载失败:', error);
                ElMessage.error('模型加载失败');
            }
        }
    };

    const renderAction = {
        handleResize() {
            SceneManager.resize(sceneCtx);
        },

        switchView(mode) {
            if (mode === 'quantized' && !state.quantized) return;
            state.viewMode = mode;

            SceneManager.clearModel(sceneCtx);

            if (mode === 'original' && originalModel) {
                const clone = originalModel.clone(true);
                sceneCtx.model = clone;
                sceneCtx.scene.add(clone);
                ModelLoader.fitCamera(sceneCtx, clone, 2.2, [0.7, 0.5, 0.7]);
            } else if (mode === 'quantized' && quantizedMesh) {
                sceneCtx.model = quantizedMesh;
                sceneCtx.scene.add(quantizedMesh);
                ModelLoader.fitCamera(sceneCtx, quantizedMesh, 2.2, [0.7, 0.5, 0.7]);
            }
        }
    };

    const paletteAction = {
        async handleAutoMapping() {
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
                quantizedMesh = new THREE.Mesh(geometry, materials);
                quantizedMesh.name = 'quantized-mesh';
                source.updateWorldMatrix(true, false);
                quantizedMesh.matrix.copy(source.matrixWorld);
                quantizedMesh.matrixAutoUpdate = false;
                state.palette = packet.palette;
                state.debugCanvasUrl = packet.debugCanvasUrl;
                state.debugOriginalUrl = packet.debugOriginalUrl;
                state.quantized = true;
                renderAction.switchView('quantized');
                ElMessage.success(`${state.colorCount}色量化完成`);
            } catch (error) {
                if (!request.signal.aborted) ElMessage.error('量化失败：' + error.message);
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
                materials[index].needsUpdate = true;
            }
        }
    };
</script>

<style lang="scss" scoped>
    .quant-page {
        width: 100%;
        height: 100%;
        display: flex;
        overflow: hidden;
        background: #1a1b26;

        // ========= 3D 预览 =========
        .canvas-area {
            flex: 1;
            position: relative;
            min-width: 0;

            .viewer-canvas {
                width: 100%;
                height: 100%;
            }

            .view-tabs {
                position: absolute;
                bottom: 24px;
                left: 50%;
                transform: translateX(-50%);
                display: flex;
                gap: 4px;
                background: rgba(255, 255, 255, 0.06);
                backdrop-filter: blur(12px);
                border-radius: 28px;
                padding: 4px;
                border: 1px solid rgba(255, 255, 255, 0.08);

                .tab-btn {
                    padding: 8px 22px;
                    border: none;
                    border-radius: 24px;
                    font-size: 13px;
                    color: rgba(255, 255, 255, 0.45);
                    background: transparent;
                    cursor: pointer;
                    transition: all 0.25s;

                    &:hover:not(:disabled) {
                        color: rgba(255, 255, 255, 0.8);
                    }

                    &.active {
                        background: rgba(102, 126, 234, 0.85);
                        color: #fff;
                        box-shadow: 0 4px 14px rgba(102, 126, 234, 0.4);
                    }

                    &:disabled {
                        opacity: 0.3;
                        cursor: not-allowed;
                    }
                }
            }

            .face-count-badge {
                position: absolute;
                bottom: 16px;
                left: 16px;
                padding: 6px 12px;
                background: rgba(20, 21, 30, 0.7);
                backdrop-filter: blur(8px);
                border-radius: 12px;
                font-size: 12px;
                color: rgba(255, 255, 255, 0.6);
                border: 1px solid rgba(255, 255, 255, 0.08);
                z-index: 5;
            }
        }

        // ========= 操作面板 =========
        .side-panel {
            width: 380px;
            flex-shrink: 0;
            background: #1e1f2e;
            margin: 12px 12px 12px 0;
            border-radius: 16px;
            border: 1px solid rgba(255, 255, 255, 0.06);
            display: flex;
            flex-direction: column;
            overflow-y: auto;

            .panel-block {
                padding: 16px 20px;

                .block-label {
                    font-size: 13px;
                    color: rgba(255, 255, 255, 0.45);
                    margin-bottom: 12px;
                }

                // 颜色数量切换
                .count-switch {
                    display: flex;
                    flex-wrap: wrap;
                    gap: 8px;

                    .switch-btn {
                        padding: 8px 16px;
                        border: 1px solid rgba(255, 255, 255, 0.1);
                        border-radius: 20px;
                        background: rgba(255, 255, 255, 0.04);
                        color: rgba(255, 255, 255, 0.6);
                        font-size: 13px;
                        cursor: pointer;
                        transition: all 0.2s;

                        &:hover {
                            border-color: #52c41a;
                            color: #52c41a;
                        }

                        &.active {
                            background: #52c41a;
                            color: #fff;
                            border-color: #52c41a;
                            font-weight: 600;
                        }

                        &.auto {
                            &.active {
                                background: rgba(255, 255, 255, 0.08);
                                color: rgba(255, 255, 255, 0.8);
                                border-color: rgba(255, 255, 255, 0.2);
                                font-weight: 600;
                            }
                        }
                    }
                }

                // 颜色方块网格
                .color-grid {
                    display: flex;
                    flex-wrap: wrap;
                    gap: 10px;

                    .color-block {
                        position: relative;
                        width: 44px;
                        height: 44px;
                        border-radius: 10px;
                        background: var(--block-bg);
                        border: 2px solid rgba(255, 255, 255, 0.08);
                        cursor: pointer;
                        transition: all 0.2s;
                        overflow: hidden;

                        &:hover {
                            transform: scale(1.1);
                            border-color: var(--block-bg);
                            box-shadow: 0 4px 14px rgba(0, 0, 0, 0.3);
                        }

                        // 隐藏 el-color-picker 视觉，只保留交互
                        :deep(.el-color-picker) {
                            position: absolute;
                            inset: 0;
                            width: 100% !important;
                            height: 100% !important;

                            .el-color-picker__trigger {
                                width: 100% !important;
                                height: 100% !important;
                                border: none !important;
                                padding: 0 !important;
                                border-radius: 10px;

                                .el-color-picker__color {
                                    border: none !important;
                                    border-radius: 10px;
                                }

                                .el-color-picker__icon {
                                    display: none;
                                }
                            }
                        }
                    }
                }

                &.empty-hint {
                    p {
                        font-size: 13px;
                        color: rgba(255, 255, 255, 0.3);
                        line-height: 1.6;
                    }
                }

                .debug-texture {
                    width: 100%;
                    border-radius: 8px;
                    border: 1px solid rgba(255, 255, 255, 0.1);
                }
            }
        }
    }
</style>
