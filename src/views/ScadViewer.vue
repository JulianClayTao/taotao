<template>
    <section class="scad-page tool-layout" aria-label="OpenSCAD 查看器">
        <!-- 源文件和编译状态 -->
        <header
            ><ReturnLink inline /><h2>OpenSCAD 建模</h2><span class="format">.scad</span
            ><span class="render-status">{{ state.meshInfo || '等待编译' }}</span></header
        >

        <!-- 编辑器 -->
        <div class="config-panel">
            <div class="source-bar"
                ><el-upload
                    drag
                    :auto-upload="false"
                    :show-file-list="false"
                    accept=".scad"
                    @change="fileAction.handleScadUpload"
                    ><div class="upload-inner"
                        ><el-icon><UploadFilled /></el-icon
                        >{{ state.scadFileName || '打开或拖入 .scad 脚本' }}</div
                    >
                </el-upload></div
            >
            <div class="editor-wrap">
                <textarea
                    v-model="state.scadCode"
                    aria-label="OpenSCAD 代码"
                    placeholder="// 输入 OpenSCAD 代码"
                    wrap="off"
                    spellcheck="false"
                    @keydown.ctrl.enter.prevent="renderAction.compileAndRender"
                    @scroll="scrollTop = $event.target.scrollTop"
                ></textarea>
                <div class="gutter" aria-hidden="true">
                    <pre
                        :style="{ transform: 'translateY(-' + (scrollTop % LINE_HEIGHT) + 'px)' }"
                        >{{ lineNumbers }}</pre>
                </div>
            </div>

            <!-- 示例按钮 -->
            <div class="example-btns">
                <span class="example-label">示例</span>
                <el-button size="small" @click="fileAction.loadExample('cube')">立方体</el-button>
                <el-button size="small" @click="fileAction.loadExample('sphere')">球体</el-button>
                <el-button size="small" @click="fileAction.loadExample('cylinder')">圆柱</el-button>
                <el-button size="small" @click="fileAction.loadExample('combined')"
                    >组合体</el-button
                >
            </div>

            <!-- 编译按钮 -->
            <div class="panel-block">
                <el-button
                    type="primary"
                    size="large"
                    class="compile-btn"
                    :loading="state.isCompiling"
                    :disabled="unavailable || !state.scadCode.trim() || state.isCompiling"
                    @click="renderAction.compileAndRender"
                >
                    {{ state.isCompiling ? '编译中...' : '编译并渲染  ·  Ctrl + Enter' }}
                </el-button>
            </div>
        </div>

        <!-- 编译反馈和预览 -->
        <div class="preview-panel">
            <div class="preview-header"
                ><h3>三维预览</h3
                ><el-button :disabled="!state.meshInfo" @click="preview.controls.reset()"
                    >重置视角</el-button
                ></div
            >
            <div ref="viewerRef" class="viewer-container">
                <PreviewHint
                    v-if="!state.meshInfo"
                    :unavailable="unavailable"
                    title="从脚本生成模型"
                    >可以打开本地文件，也可以从左侧选择一段示例。
                    <template #action
                        ><el-button
                            v-if="!state.scadCode.trim()"
                            type="primary"
                            @click="fileAction.loadExample('combined')"
                            >载入组合体示例</el-button
                        ></template
                    >
                </PreviewHint>
            </div>
            <footer class="view-footer"
                ><span class="status-msg" role="status" :class="{ error: state.isError }">{{
                    state.statusMsg || '等待输入代码'
                }}</span
                ><span>左键旋转 · 右键平移 · 滚轮缩放</span></footer
            >
        </div>
    </section>
</template>

<script setup>
    import { ref, watch, computed, reactive, onBeforeUnmount } from 'vue';
    import * as THREE from 'three';
    import { ElMessage } from 'element-plus';
    import { UploadFilled } from '@element-plus/icons-vue';

    import ReturnLink from '@/components/ReturnLink.vue';
    import PreviewHint from '@/components/PreviewHint.vue';

    import { ModelLoader } from '@/utils/threeScene';
    import { runWorker } from '@/services/runWorker';
    import { examples } from '@/config/scadExamples';
    import { unpackGeometry } from '@/utils/geometryPacket';
    import { useModelPreview } from '@/hooks/useModelPreview';
    import ScadWorker from '@/workers/scadWorker.js?worker';

    const LINE_HEIGHT = 24;
    const state = reactive({
        scadCode: '',
        scadFileName: '',
        isCompiling: false,
        statusMsg: '',
        isError: false,
        meshInfo: ''
    });

    const { viewerRef, preview, unavailable } = useModelPreview(0x1c2438);
    const scrollTop = ref(0);
    let currentMesh = null;
    let job;
    let selectedRead;

    // 只绘制滚动位置附近的行号，大文件也不创建逐行 DOM。
    const lineNumbers = computed(() => {
        const first = Math.floor(scrollTop.value / LINE_HEIGHT) + 1;
        return Array.from(
            { length: Math.ceil(window.screen.height / LINE_HEIGHT) + 2 },
            (_, i) => i + first
        ).join('\n');
    });

    watch(
        () => state.scadCode,
        () => {
            state.statusMsg = state.scadCode.trim() ? '代码已更改，等待编译' : '';
            state.isError = false;
            if (!state.isCompiling) return;
            job.abort();
            state.isCompiling = false;
        },
        { flush: 'sync' }
    );

    onBeforeUnmount(() => {
        job?.abort();
        selectedRead?.abort();
        currentMesh?.geometry.dispose();
        currentMesh?.material.dispose();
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
                state.statusMsg = '已读取脚本，等待编译';
                state.isError = false;
            };
            reader.readAsText(file);
        },

        loadExample(name) {
            selectedRead?.abort();
            state.scadCode = examples[name] || '';
            state.scadFileName = '';
            state.statusMsg = '示例已载入，按 Ctrl + Enter 编译';
            state.isError = false;
        }
    };

    const renderAction = {
        async compileAndRender() {
            if (unavailable.value || state.isCompiling || !state.scadCode.trim()) return;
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
                state.statusMsg = '编译完成';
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
                color: 0xbdc9ff,
                roughness: 0.4,
                metalness: 0.1,
                side: THREE.DoubleSide
            });

            const mesh = new THREE.Mesh(geometry, material);
            mesh.name = 'scad-mesh';

            // 清除旧模型
            if (currentMesh) {
                preview.value.scene.remove(currentMesh);
                currentMesh.geometry.dispose();
                currentMesh.material.dispose();
            }

            currentMesh = mesh;
            preview.value.scene.add(mesh);

            // 自动适配相机
            ModelLoader.fitCamera(preview.value, mesh, 1.6);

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
        .config-panel {
            display: flex;
            flex-direction: column;
        }
        .source-bar {
            padding: 12px 16px;
            .upload-inner {
                display: flex;
                justify-content: center;
                align-items: center;
                gap: 10px;
                overflow-wrap: anywhere;
                color: var(--ui-accent);
            }
        }
        .editor-wrap {
            position: relative;
            flex: 1;
            min-height: 160px;
            background: var(--ui-base);
            textarea,
            .gutter pre {
                font: 14px/24px var(--arcade-mono);
                padding-block: 16px;
            }
            textarea {
                display: block;
                position: absolute;
                inset: 0 0 0 58px;
                width: calc(100% - 58px);
                height: 100%;
                background: none;
                color: #d5e7ff;
                tab-size: 4;
                resize: none;
                padding-inline: 14px;
                border: 1px solid transparent;
                &:focus {
                    outline: none;
                    border-color: var(--ui-accent);
                }
                &::placeholder {
                    color: #94a3bd;
                }
            }
            .gutter {
                position: absolute;
                inset: 1px auto 1px 0;
                width: 58px;
                padding-right: 12px;
                border-right: 1px solid var(--ui-line);
                overflow: hidden;
                pointer-events: none;
                text-align: right;
                color: #8394af;
                pre {
                    font-size: 12px;
                }
            }
        }
        .example-btns {
            display: flex;
            align-items: center;
            gap: 6px;
            flex-wrap: wrap;
            margin: 18px 12px 0;
            justify-content: center;
            .el-button {
                margin: 0;
            }
            .example-label {
                font-size: 12px;
                color: var(--ui-muted);
            }
        }
        .status-msg {
            max-height: 18vh;
            overflow: auto;
            white-space: pre-wrap;
        }
    }
</style>
