<template>
    <div class="quant-page">
        <!-- 左侧：全屏 3D 画布 -->
        <div class="canvas-area">
            <div ref="viewerRef" class="viewer-canvas"></div>

            <!-- 模型切换浮动标签 -->
            <div class="view-tabs">
                <button
                    class="tab-btn"
                    :class="{ active: viewMode === 'original' }"
                    @click="switchView('original')"
                >
                    原始模型
                </button>
                <button
                    class="tab-btn"
                    :class="{ active: viewMode === 'quantized' }"
                    :disabled="!quantized"
                    @click="switchView('quantized')"
                >
                    量化模型
                </button>
            </div>

            <!-- 顶部悬浮上传按钮 -->
            <div class="float-upload">
                <el-upload
                    :auto-upload="false"
                    :show-file-list="false"
                    accept=".glb"
                    @change="handleFileUpload"
                >
                    <button class="upload-btn">
                        <el-icon><Upload /></el-icon>
                        <span>{{ fileName || '选择模型' }}</span>
                    </button>
                </el-upload>

                <span v-if="quantizing" class="status-badge loading">
                    <span class="pulse-dot"></span>处理中
                </span>
                <span v-else-if="quantized" class="status-badge done">✓</span>
            </div>

            <!-- 空状态 -->
            <transition name="fade">
                <div v-if="!modelLoaded" class="empty-state">
                    <div class="empty-icon">
                        <svg viewBox="0 0 80 80" fill="none">
                            <rect x="10" y="20" width="60" height="45" rx="6" stroke="currentColor" stroke-width="2" stroke-dasharray="4 3" />
                            <path d="M30 45 L40 35 L50 42 L60 30" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" />
                            <circle cx="25" cy="32" r="4" stroke="currentColor" stroke-width="2" />
                        </svg>
                    </div>
                    <h2>上传 3D 模型</h2>
                    <p>支持 .glb 格式</p>
                </div>
            </transition>

            <!-- 左下角面片数 -->
            <div v-if="faceCount > 0" class="face-count-badge">
                △ {{ faceCount.toLocaleString() }} 面
            </div>
        </div>

        <!-- 右侧：控制面板 -->
        <div class="side-panel">
            <div class="panel-header">
                <h2 class="panel-title">颜色</h2>
            </div>

            <!-- 颜色数量选择 -->
            <div class="panel-block">
                <p class="block-label">设置颜色数量</p>
                <div class="count-switch">
                    <button
                        class="switch-btn auto"
                        :class="{ active: autoMapping }"
                        @click="handleAutoMapping"
                    >
                        自动映射
                    </button>
                    <button
                        v-for="count in [4, 8, 12]"
                        :key="count"
                        class="switch-btn"
                        :class="{ active: colorCount === count && !autoMapping }"
                        @click="handleColorCountChange(count)"
                    >
                        {{ count }}色
                    </button>
                </div>
            </div>

            <!-- 调色板 -->
            <div v-if="palette.length > 0" class="panel-block">
                <p class="block-label">
                    {{ palette.length }} 个区域，{{ palette.length }} 种不同颜色
                </p>
                <div class="color-grid">
                    <div
                        v-for="(color, index) in palette"
                        :key="index"
                        class="color-block"
                        :style="{ '--block-bg': color }"
                    >
                        <el-color-picker
                            v-model="palette[index]"
                            size="default"
                            @change="handleColorChange(index, $event)"
                        />
                    </div>
                </div>
            </div>

            <!-- 无调色板时的提示 -->
            <div v-else class="panel-block empty-hint">
                <p>上传模型并量化后，颜色将显示在此处</p>
            </div>

            <!-- 贴图调试面板 -->
            <div v-if="debugCanvasUrl" class="panel-block">
                <p class="block-label">原始贴图</p>
                <img :src="debugOriginalUrl" class="debug-texture" alt="original texture" />
                <p class="block-label" style="margin-top: 12px">量化区域标记</p>
                <img :src="debugCanvasUrl" class="debug-texture" alt="label map" />
            </div>
        </div>
    </div>
</template>

<script setup>
    import { ref, onMounted, onBeforeUnmount, nextTick } from 'vue';
    import { Upload } from '@element-plus/icons-vue';
    import { ElMessage } from 'element-plus';
    import * as THREE from 'three';
    import { SceneManager, ModelLoader } from '@/utils/threeScene';
    import { QuantizeModel } from '@/utils/quantizeModel';

    const viewerRef = ref(null);

    const colorCount = ref(4);
    const autoMapping = ref(false);
    const modelLoaded = ref(false);
    const quantizing = ref(false);
    const quantized = ref(false);
    const fileName = ref('');
    const palette = ref([]);
    const viewMode = ref('original');
    const faceCount = ref(0);
    const debugCanvasUrl = ref('');
    const debugOriginalUrl = ref('');

    let sceneCtx = null;
    let originalModel = null;
    let quantizedMesh = null;
    let modelBlobUrl = null;

    onMounted(() => {
        sceneCtx = SceneManager.create(viewerRef.value);
        sceneCtx.scene.background = new THREE.Color(0x1a1b26);
        window.addEventListener('resize', handleResize);
    });

    onBeforeUnmount(() => {
        window.removeEventListener('resize', handleResize);
        SceneManager.dispose(sceneCtx);
        if (modelBlobUrl) URL.revokeObjectURL(modelBlobUrl);
    });

    function handleResize() {
        SceneManager.resize(sceneCtx);
    }

    function switchView(mode) {
        if (mode === 'quantized' && !quantized.value) return;
        viewMode.value = mode;

        SceneManager.clearModel(sceneCtx);

        if (mode === 'original' && originalModel) {
            const clone = originalModel.clone(true);
            sceneCtx.model = clone;
            sceneCtx.scene.add(clone);
            fitCamera(clone);
        } else if (mode === 'quantized' && quantizedMesh) {
            sceneCtx.model = quantizedMesh;
            sceneCtx.scene.add(quantizedMesh);
            fitCamera(quantizedMesh);
        }
    }

    function fitCamera(obj) {
        const box = new THREE.Box3().setFromObject(obj);
        const center = box.getCenter(new THREE.Vector3());
        const size = box.getSize(new THREE.Vector3());
        const maxDim = Math.max(size.x, size.y, size.z);
        const distance = maxDim * 2.2;

        sceneCtx.camera.position.set(
            center.x + distance * 0.7,
            center.y + distance * 0.5,
            center.z + distance * 0.7
        );
        sceneCtx.controls.target.copy(center);
        sceneCtx.controls.update();
    }

    async function handleFileUpload(uploadFile) {
        const file = uploadFile.raw;
        if (!file) return;

        if (!file.name.toLowerCase().endsWith('.glb')) {
            ElMessage.error('请上传 .glb 格式的模型文件');
            return;
        }

        try {
            if (modelBlobUrl) URL.revokeObjectURL(modelBlobUrl);
            modelBlobUrl = URL.createObjectURL(file);

            originalModel = await ModelLoader.loadFromFile(file);

            SceneManager.clearModel(sceneCtx);
            const displayClone = originalModel.clone(true);
            sceneCtx.model = displayClone;
            sceneCtx.scene.add(displayClone);
            fitCamera(displayClone);

            modelLoaded.value = true;
            quantized.value = false;
            fileName.value = file.name;
            palette.value = [];
            viewMode.value = 'original';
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
            faceCount.value = faces;

            ElMessage.success('模型加载成功');
            await doQuantize();
        } catch (error) {
            console.error('模型加载失败:', error);
            ElMessage.error('模型加载失败');
        }
    }

    async function handleAutoMapping() {
        autoMapping.value = true;
        colorCount.value = 6;
        if (modelLoaded.value) {
            await doQuantize();
        }
    }

    async function handleColorCountChange(count) {
        autoMapping.value = false;
        if (count === colorCount.value && quantized.value) return;
        colorCount.value = count;
        if (modelLoaded.value) {
            await doQuantize();
        }
    }

    async function doQuantize() {
        if (!modelBlobUrl) return;

        quantizing.value = true;
        await nextTick();

        setTimeout(async () => {
            try {
                const result = await QuantizeModel.process(modelBlobUrl, {
                    colorCount: colorCount.value
                });

                quantizedMesh = result.mesh;
                palette.value = result.palette.map((p) => p.hex);
                quantized.value = true;

                // 生成调试贴图
                if (result.debugLabelMap) {
                    debugCanvasUrl.value = generateDebugTexture(result.debugLabelMap, result.palette);
                }
                if (result.debugOriginalImage) {
                    debugOriginalUrl.value = result.debugOriginalImage;
                }

                // 自动切换到量化视图
                viewMode.value = 'quantized';
                SceneManager.clearModel(sceneCtx);
                sceneCtx.model = quantizedMesh;
                sceneCtx.scene.add(quantizedMesh);
                fitCamera(quantizedMesh);

                ElMessage.success(`${colorCount.value}色量化完成`);
            } catch (error) {
                console.error('量化失败:', error);
                ElMessage.error('量化失败：' + error.message);
            } finally {
                quantizing.value = false;
            }
        }, 50);
    }

    function handleColorChange(index, newColor) {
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

    function generateDebugTexture(debugData, paletteInfo) {
        const { labels, coverage, width, height, palette } = debugData;
        // 缩放到最大 512 方便页面展示
        const scale = Math.min(1, 512 / Math.max(width, height));
        const canvasW = Math.round(width * scale);
        const canvasH = Math.round(height * scale);
        const canvas = document.createElement('canvas');
        canvas.width = canvasW;
        canvas.height = canvasH;
        const ctx = canvas.getContext('2d');

        // 半透明背景
        ctx.fillStyle = '#222';
        ctx.fillRect(0, 0, canvasW, canvasH);

        const imageData = ctx.createImageData(canvasW, canvasH);
        const data = imageData.data;

        for (let y = 0; y < canvasH; y++) {
            const srcY = Math.floor(y / scale);
            for (let x = 0; x < canvasW; x++) {
                const srcX = Math.floor(x / scale);
                const srcIdx = srcY * width + srcX;
                const dstIdx = (y * canvasW + x) * 4;

                if (!coverage[srcIdx]) {
                    // 未覆盖区域：深灰色半透明
                    data[dstIdx] = 40;
                    data[dstIdx + 1] = 40;
                    data[dstIdx + 2] = 40;
                    data[dstIdx + 3] = 180;
                } else {
                    const label = labels[srcIdx];
                    if (label < palette.length) {
                        const [r, g, b] = palette[label];
                        data[dstIdx] = r;
                        data[dstIdx + 1] = g;
                        data[dstIdx + 2] = b;
                        data[dstIdx + 3] = 255;
                    } else {
                        data[dstIdx] = 255;
                        data[dstIdx + 1] = 0;
                        data[dstIdx + 2] = 255;
                        data[dstIdx + 3] = 255;
                    }
                }
            }
        }

        ctx.putImageData(imageData, 0, 0);

        // 画颜色区域边界线
        ctx.strokeStyle = 'rgba(255,255,255,0.4)';
        ctx.lineWidth = 0.5;
        for (let y = 0; y < canvasH - 1; y++) {
            const srcY = Math.floor(y / scale);
            for (let x = 0; x < canvasW - 1; x++) {
                const srcX = Math.floor(x / scale);
                const idx = srcY * width + srcX;
                if (!coverage[idx]) continue;
                const current = labels[idx];
                const right = labels[srcY * width + Math.min(srcX + 1, width - 1)];
                const down = labels[Math.min(srcY + 1, height - 1) * width + srcX];
                if ((coverage[srcY * width + srcX + 1] && right !== current) ||
                    (coverage[(srcY + 1) * width + srcX] && down !== current)) {
                    ctx.fillStyle = 'rgba(255,255,255,0.7)';
                    ctx.fillRect(x, y, 1, 1);
                }
            }
        }

        return canvas.toDataURL();
    }
</script>

<style lang="scss" scoped>
    .quant-page {
        width: 100%;
        height: 100%;
        display: flex;
        overflow: hidden;
        background: #1a1b26;

        // ========= 左侧 3D 区域 =========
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

            .float-upload {
                position: absolute;
                top: 16px;
                left: 16px;
                display: flex;
                align-items: center;
                gap: 10px;
                z-index: 10;

                .upload-btn {
                    display: flex;
                    align-items: center;
                    gap: 6px;
                    padding: 8px 16px;
                    border: 1px solid rgba(255, 255, 255, 0.1);
                    border-radius: 22px;
                    background: rgba(20, 21, 30, 0.7);
                    backdrop-filter: blur(12px);
                    color: rgba(255, 255, 255, 0.8);
                    font-size: 13px;
                    cursor: pointer;
                    transition: all 0.2s;

                    &:hover {
                        background: rgba(30, 31, 45, 0.9);
                        border-color: rgba(102, 126, 234, 0.5);
                    }
                }

                .status-badge {
                    font-size: 12px;
                    padding: 4px 10px;
                    border-radius: 12px;
                    background: rgba(20, 21, 30, 0.7);
                    backdrop-filter: blur(8px);

                    &.loading {
                        color: #fbbf24;
                        display: flex;
                        align-items: center;
                        gap: 5px;

                        .pulse-dot {
                            width: 6px;
                            height: 6px;
                            border-radius: 50%;
                            background: #fbbf24;
                            animation: pulse-anim 1s ease-in-out infinite;
                        }
                    }

                    &.done {
                        color: #52c41a;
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

            .empty-state {
                position: absolute;
                inset: 0;
                display: flex;
                flex-direction: column;
                align-items: center;
                justify-content: center;
                pointer-events: none;

                .empty-icon {
                    width: 72px;
                    height: 72px;
                    color: rgba(255, 255, 255, 0.12);
                    margin-bottom: 16px;

                    svg {
                        width: 100%;
                        height: 100%;
                    }
                }

                h2 {
                    font-size: 18px;
                    font-weight: 600;
                    color: rgba(255, 255, 255, 0.3);
                    margin-bottom: 6px;
                }

                p {
                    font-size: 13px;
                    color: rgba(255, 255, 255, 0.15);
                }
            }
        }

        // ========= 右侧面板 =========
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

            .panel-header {
                padding: 20px 20px 0;

                .panel-title {
                    font-size: 18px;
                    font-weight: 700;
                    color: rgba(255, 255, 255, 0.9);
                }
            }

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

    @keyframes pulse-anim {
        0%,
        100% {
            opacity: 1;
            transform: scale(1);
        }
        50% {
            opacity: 0.4;
            transform: scale(1.5);
        }
    }

    .fade-enter-active,
    .fade-leave-active {
        transition: opacity 0.3s;
    }

    .fade-enter-from,
    .fade-leave-to {
        opacity: 0;
    }
</style>
