<template>
    <div class="quantization-page">
        <!-- 顶部操作栏 -->
        <div class="toolbar">
            <el-upload
                :auto-upload="false"
                :show-file-list="false"
                accept=".glb"
                @change="handleFileUpload"
            >
                <el-button type="primary" :icon="Upload">上传GLB模型</el-button>
            </el-upload>

            <div class="toolbar-right">
                <span class="label">量化颜色数：</span>
                <el-select v-model="colorCount" style="width: 100px">
                    <el-option :value="4" label="4色" />
                    <el-option :value="6" label="6色" />
                    <el-option :value="8" label="8色" />
                    <el-option :value="12" label="12色" />
                </el-select>
                <el-button
                    type="success"
                    :icon="MagicStick"
                    :disabled="!modelLoaded"
                    :loading="quantizing"
                    @click="handleQuantize"
                >
                    量化
                </el-button>
            </div>
        </div>

        <!-- 3D 预览区域 -->
        <div class="viewer-container">
            <div class="viewer-panel">
                <div class="panel-title">原始模型</div>
                <div ref="originalViewerRef" class="canvas-wrapper"></div>
            </div>
            <div class="viewer-panel">
                <div class="panel-title">量化后模型</div>
                <div ref="quantizedViewerRef" class="canvas-wrapper">
                    <div v-if="!quantized" class="placeholder">
                        <el-icon :size="48"><PictureFilled /></el-icon>
                        <p>量化后预览将显示在此处</p>
                    </div>
                </div>
            </div>
        </div>
    </div>
</template>

<script setup>
    import { ref, onMounted, onBeforeUnmount, nextTick } from 'vue';
    import { Upload, MagicStick, PictureFilled } from '@element-plus/icons-vue';
    import { ElMessage } from 'element-plus';
    import { SceneManager, ModelLoader } from '@/utils/threeScene';
    import { ColorQuantization } from '@/utils/colorQuantization';

    const originalViewerRef = ref(null);
    const quantizedViewerRef = ref(null);

    const colorCount = ref(8);
    const modelLoaded = ref(false);
    const quantizing = ref(false);
    const quantized = ref(false);

    let originalCtx = null;
    let quantizedCtx = null;
    let originalModel = null;

    onMounted(() => {
        originalCtx = SceneManager.create(originalViewerRef.value);
        window.addEventListener('resize', handleResize);
    });

    onBeforeUnmount(() => {
        window.removeEventListener('resize', handleResize);
        SceneManager.dispose(originalCtx);
        SceneManager.dispose(quantizedCtx);
    });

    function handleResize() {
        SceneManager.resize(originalCtx);
        if (quantizedCtx) {
            SceneManager.resize(quantizedCtx);
        }
    }

    async function handleFileUpload(uploadFile) {
        const file = uploadFile.raw;
        if (!file) return;

        if (!file.name.toLowerCase().endsWith('.glb')) {
            ElMessage.error('请上传 .glb 格式的模型文件');
            return;
        }

        try {
            ElMessage.info('正在加载模型...');
            originalModel = await ModelLoader.loadFromFile(file);
            ModelLoader.addToScene(originalCtx, originalModel);
            modelLoaded.value = true;
            quantized.value = false;

            // 清除量化侧
            if (quantizedCtx) {
                SceneManager.clearModel(quantizedCtx);
            }

            ElMessage.success('模型加载成功');
        } catch (error) {
            console.error('模型加载失败:', error);
            ElMessage.error('模型加载失败，请检查文件格式');
        }
    }

    async function handleQuantize() {
        if (!originalModel) return;

        quantizing.value = true;
        ElMessage.info('正在量化颜色，请稍候...');

        // 使用 setTimeout 让 UI 有机会更新
        await nextTick();

        setTimeout(() => {
            try {
                // 初始化量化侧场景
                if (!quantizedCtx) {
                    quantizedCtx = SceneManager.create(quantizedViewerRef.value);
                }

                // 深拷贝模型进行量化
                const clonedModel = ModelLoader.cloneModel(originalModel);
                ColorQuantization.quantize(clonedModel, colorCount.value);
                ModelLoader.addToScene(quantizedCtx, clonedModel);

                quantized.value = true;
                ElMessage.success(`颜色量化完成（${colorCount.value}色）`);
            } catch (error) {
                console.error('量化失败:', error);
                ElMessage.error('量化处理失败：' + error.message);
            } finally {
                quantizing.value = false;
            }
        }, 50);
    }
</script>

<style lang="scss" scoped>
    .quantization-page {
        height: 100%;
        display: flex;
        flex-direction: column;
        padding: 16px;
        gap: 16px;

        .toolbar {
            display: flex;
            align-items: center;
            justify-content: space-between;
            background: #fff;
            padding: 12px 20px;
            border-radius: 8px;
            box-shadow: 0 1px 4px rgba(0, 0, 0, 0.06);

            .toolbar-right {
                display: flex;
                align-items: center;
                gap: 12px;

                .label {
                    font-size: 14px;
                    color: #606266;
                    white-space: nowrap;
                }
            }
        }

        .viewer-container {
            flex: 1;
            display: flex;
            gap: 16px;
            min-height: 0;

            .viewer-panel {
                flex: 1;
                background: #fff;
                border-radius: 8px;
                box-shadow: 0 1px 4px rgba(0, 0, 0, 0.06);
                display: flex;
                flex-direction: column;
                overflow: hidden;

                .panel-title {
                    padding: 10px 16px;
                    font-size: 14px;
                    font-weight: 600;
                    color: #303133;
                    border-bottom: 1px solid #f0f0f0;
                    flex-shrink: 0;
                }

                .canvas-wrapper {
                    flex: 1;
                    position: relative;
                    min-height: 0;

                    .placeholder {
                        position: absolute;
                        inset: 0;
                        display: flex;
                        flex-direction: column;
                        align-items: center;
                        justify-content: center;
                        color: #c0c4cc;
                        gap: 12px;

                        p {
                            font-size: 14px;
                        }
                    }
                }
            }
        }
    }
</style>
