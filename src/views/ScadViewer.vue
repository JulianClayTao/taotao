<template>
    <section class="scad-page tool-layout" aria-label="OpenSCAD 查看器">
        <!-- 左侧编辑面板 -->
        <div class="config-panel">
            <!-- 上传 SCAD -->
            <div class="panel-block">
                <div class="workspace-heading"
                    ><p class="block-label">上传 .scad 文件</p><ReturnLink inline
                /></div>
                <el-upload
                    class="file-upload"
                    drag
                    :auto-upload="false"
                    :show-file-list="false"
                    accept=".scad"
                    @change="fileAction.handleScadUpload"
                >
                    <div class="upload-inner">
                        <el-icon class="upload-icon"><UploadFilled /></el-icon>
                        <div class="upload-text">
                            <span v-if="!state.scadFileName">拖拽或点击选择 .scad 文件</span>
                            <span v-else class="file-name">{{ state.scadFileName }}</span>
                        </div>
                    </div>
                </el-upload>
            </div>

            <!-- 代码编辑器 -->
            <div class="panel-block code-block">
                <p class="block-label">SCAD 代码</p>
                <div class="editor-wrap">
                    <el-input
                        v-model="state.scadCode"
                        type="textarea"
                        :rows="16"
                        placeholder="输入 OpenSCAD 代码..."
                        class="code-editor"
                        spellcheck="false"
                    />
                </div>
            </div>

            <!-- 示例按钮 -->
            <div class="panel-block">
                <div class="example-btns">
                    <span class="example-label">示例：</span>
                    <el-button size="small" @click="fileAction.loadExample('cube')"
                        >立方体</el-button
                    >
                    <el-button size="small" @click="fileAction.loadExample('sphere')"
                        >球体</el-button
                    >
                    <el-button size="small" @click="fileAction.loadExample('cylinder')"
                        >圆柱</el-button
                    >
                    <el-button size="small" @click="fileAction.loadExample('combined')"
                        >组合体</el-button
                    >
                </div>
            </div>

            <!-- 编译按钮 -->
            <div class="panel-block">
                <el-button
                    type="primary"
                    size="large"
                    class="compile-btn"
                    :loading="state.isCompiling"
                    :disabled="!state.scadCode.trim() || state.isCompiling"
                    @click="renderAction.compileAndRender"
                >
                    {{ state.isCompiling ? '编译中...' : '编译并渲染' }}
                </el-button>
            </div>

            <!-- 状态信息 -->
            <div v-if="state.statusMsg" class="panel-block">
                <div class="status-msg" :class="{ error: state.isError }">{{
                    state.statusMsg
                }}</div>
            </div>
        </div>

        <!-- 右侧 3D 预览 -->
        <div class="preview-panel">
            <div class="preview-header">
                <h3>3D 预览</h3>
                <span v-if="state.meshInfo" class="mesh-info">{{ state.meshInfo }}</span>
            </div>
            <div ref="viewerRef" class="viewer-container">
                <PreviewHint v-if="!state.meshInfo">输入代码或选择示例，然后编译预览。</PreviewHint>
            </div>
        </div>
    </section>
</template>

<script setup>
    import { ref, watch, reactive, onMounted, onBeforeUnmount } from 'vue';
    import * as THREE from 'three';
    import { ElMessage } from 'element-plus';
    import { UploadFilled } from '@element-plus/icons-vue';

    import ReturnLink from '@/components/ReturnLink.vue';
    import PreviewHint from '@/components/PreviewHint.vue';

    import { ModelLoader, SceneManager } from '@/utils/threeScene';
    import { runWorker } from '@/services/runWorker';
    import { examples } from '@/config/scadExamples';
    import { unpackGeometry } from '@/utils/geometryPacket';
    import ScadWorker from '@/workers/scadWorker.js?worker';

    const state = reactive({
        scadCode: '',
        scadFileName: '',
        isCompiling: false,
        statusMsg: '',
        isError: false,
        meshInfo: ''
    });

    const viewerRef = ref(null);
    let sceneCtx = null;
    let currentMesh = null;
    let job;
    let selectedRead;

    watch(
        () => state.scadCode,
        () => {
            if (!state.isCompiling) return;
            job.abort();
            state.isCompiling = false;
            state.statusMsg = '';
        },
        { flush: 'sync' }
    );

    onMounted(() => {
        sceneCtx = SceneManager.create(viewerRef.value);
        sceneCtx.scene.background = new THREE.Color(0x101e29);
        window.addEventListener('resize', renderAction.handleResize);
    });

    onBeforeUnmount(() => {
        window.removeEventListener('resize', renderAction.handleResize);
        job?.abort();
        selectedRead?.abort();
        currentMesh?.geometry.dispose();
        currentMesh?.material.dispose();
        SceneManager.dispose(sceneCtx);
    });

    const fileAction = {
        handleScadUpload(uploadFile) {
            const file = uploadFile.raw;
            if (!file) return;
            state.scadFileName = file.name;

            selectedRead?.abort();
            const reader = new FileReader();
            selectedRead = reader;
            reader.onload = (e) => {
                state.scadCode = e.target.result;
                state.statusMsg = '';
                state.isError = false;
            };
            reader.readAsText(file);
        },

        loadExample(name) {
            selectedRead?.abort();
            state.scadCode = examples[name] || '';
            state.scadFileName = '';
            state.statusMsg = '';
            state.isError = false;
        }
    };

    const renderAction = {
        handleResize() {
            SceneManager.resize(sceneCtx);
        },

        async compileAndRender() {
            if (!state.scadCode.trim()) return;
            job?.abort();
            const controller = new AbortController();
            job = controller;
            state.isCompiling = true;
            state.statusMsg = '正在编译 SCAD...';
            state.isError = false;

            try {
                const packet = await runWorker(ScadWorker, state.scadCode, controller.signal);
                controller.signal.throwIfAborted();
                renderAction.renderGeometry(unpackGeometry(packet));
                state.statusMsg = '编译渲染成功！';
            } catch (err) {
                if (controller.signal.aborted) return;
                console.error(err);
                state.statusMsg = '编译失败: ' + (err.message || err);
                state.isError = true;
                ElMessage.error('SCAD 编译失败');
            } finally {
                if (job === controller) state.isCompiling = false;
            }
        },

        renderGeometry(geometry) {
            // 创建材质和网格
            const material = new THREE.MeshStandardMaterial({
                color: 0x667eea,
                roughness: 0.4,
                metalness: 0.1,
                side: THREE.DoubleSide
            });

            const mesh = new THREE.Mesh(geometry, material);
            mesh.name = 'scad-mesh';

            // 清除旧模型
            if (currentMesh) {
                sceneCtx.scene.remove(currentMesh);
                currentMesh.geometry.dispose();
                currentMesh.material.dispose();
            }

            currentMesh = mesh;
            sceneCtx.scene.add(mesh);

            // 自动适配相机
            ModelLoader.fitCamera(sceneCtx, mesh, 2.2);

            // 显示网格信息
            const triCount = geometry.index
                ? geometry.index.count / 3
                : geometry.attributes.position.count / 3;
            state.meshInfo = `三角面: ${Math.round(triCount).toLocaleString()}`;
        }
    };
</script>

<style lang="scss" scoped>
    .scad-page {
        display: flex;
        height: 100%;
        overflow: hidden;
    }

    /* ── 左侧面板 ─────────────────────────────────────────── */
    .config-panel {
        width: 420px;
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

    .code-block {
        .editor-wrap {
            border-radius: 8px;
            overflow: hidden;
            border: 1px solid #e8ecf0;
        }

        :deep(.el-textarea__inner) {
            font-family: 'Consolas', 'Monaco', 'Courier New', monospace;
            font-size: 13px;
            line-height: 1.6;
            border: none;
            border-radius: 0;
            background: #1e1e2e;
            color: #cdd6f4;
            resize: none;

            &:focus {
                box-shadow: none;
            }

            &::placeholder {
                color: #585b70;
            }
        }
    }

    .example-btns {
        display: flex;
        align-items: center;
        gap: 8px;
        flex-wrap: wrap;

        .example-label {
            font-size: 12px;
            color: #8c8c8c;
        }
    }

    .compile-btn {
        width: 100%;
        height: 44px;
        border-radius: 10px;
        font-size: 15px;
        font-weight: 600;
    }

    .status-msg {
        padding: 12px 16px;
        border-radius: 8px;
        font-size: 13px;
        background: #f0f9eb;
        color: #67c23a;
        border: 1px solid #e1f3d8;

        &.error {
            background: #fef0f0;
            color: #f56c6c;
            border-color: #fde2e2;
        }
    }
</style>
