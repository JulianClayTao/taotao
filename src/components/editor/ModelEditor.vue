<template>
    <section
        class="tool-layout editor"
        :aria-label="'3D 模型编辑器 · ' + props.backend"
        @dragover.prevent
        @drop.prevent="fileAction.drop"
    >
        <!-- 本地导入、对象选择和编辑工具 -->
        <aside class="side-panel">
            <div class="panel-block">
                <h2>导入模型</h2>
                <input ref="picker" type="file" multiple hidden @change="fileAction.select" />
                <button
                    class="import-zone"
                    type="button"
                    :disabled="!state.ready || state.busy"
                    @click="picker.click()"
                >
                    <el-icon><UploadFilled /></el-icon>
                    <strong>选择或拖入模型</strong>
                    <small>STL · GLB · GLTF · OBJ · 3MF · FBX</small>
                </button>
                <p>有外部贴图、BIN 或 MTL 时，请与模型一起选择。</p>
            </div>

            <div class="panel-block">
                <header
                    ><h2>场景对象</h2><span>{{ state.items.length }}</span></header
                >
                <ul v-if="state.items.length" aria-label="选择模型">
                    <li v-for="item in state.items" :key="item.id">
                        <button
                            class="object"
                            :aria-pressed="state.selected === item.id"
                            @click="editAction.select(item.id)"
                        >
                            <el-icon><Box /></el-icon>{{ item.name }}
                        </button>
                    </li>
                </ul>
                <p v-else>场景为空。导入文件或添加立方体开始编辑。</p>
                <el-button size="small" :disabled="!state.ready" @click="editAction.addCube"
                    >添加立方体</el-button
                >
            </div>

            <div class="panel-block">
                <h2>对象变换</h2>
                <div class="choices">
                    <button
                        v-for="tool in MODES"
                        :key="tool.mode"
                        :aria-pressed="state.mode === tool.mode"
                        :disabled="!state.selected"
                        @click="editAction.mode(tool.mode)"
                        >{{ tool.name }}</button
                    >
                </div>
                <p v-if="state.selected">拖动视口中的彩色手柄调整选中对象。</p>
            </div>
        </aside>

        <!-- 当前版本的模型视口与任务反馈 -->
        <section class="preview-panel" aria-label="三维编辑视口">
            <header class="preview-header">
                <h3>{{ props.backend }} 视口</h3>
                <span v-if="state.ready" class="render-status">{{ state.fps ?? '—' }} FPS</span>
            </header>
            <div class="viewer-container" :aria-busy="state.busy || state.starting">
                <div ref="canvas" class="canvas"></div>
                <ImportProgress
                    v-if="state.busy"
                    :name="state.loadingName"
                    :index="state.fileIndex"
                    :total="state.fileCount"
                    :progress="state.progress"
                    @cancel="fileAction.cancel"
                />
                <div v-else-if="state.starting" class="overlay" role="status">
                    <el-icon class="is-loading"><Loading /></el-icon>
                    启动渲染器…
                </div>
                <div v-if="state.error" class="error" role="alert">{{ state.error }}</div>
            </div>
            <footer
                ><span>拖动旋转视角 · 滚轮缩放</span>
                <el-button size="small" :disabled="!state.selected" @click="viewAction.fit"
                    >聚焦选中对象</el-button
                >
            </footer>
        </section>
    </section>
</template>

<script setup>
    import { ref, reactive, onMounted, onBeforeUnmount } from 'vue';
    import { Mesh, BoxGeometry } from 'three';
    import { Box, Loading, UploadFilled } from '@element-plus/icons-vue';

    import ImportProgress from './ImportProgress.vue';

    import { SceneManager } from '@/utils/threeScene';
    import { createViewport } from '@/services/editor/viewport';
    import { MODEL_FILE, importModel, releaseModel } from '@/services/editor/importModel';

    const props = defineProps({
        backend: { type: String, required: true },
        renderAction: { type: Object, required: true }
    });

    const MODES = [
        { mode: 'translate', name: '移动' },
        { mode: 'rotate', name: '旋转' },
        { mode: 'scale', name: '缩放' }
    ];
    const state = reactive({
        ready: false,
        fps: null,
        starting: true,
        busy: false,
        loadingName: '',
        fileIndex: 0,
        fileCount: 0,
        progress: { stage: '', percent: null },
        error: '',
        items: [],
        selected: '',
        mode: 'translate'
    });
    const picker = ref(null);
    const canvas = ref(null);
    const models = new Map();
    let stage;
    const startup = new AbortController();
    let load;
    let observer;
    let cubeCount = 0;

    onMounted(async () => {
        observer = new ResizeObserver(() => SceneManager.resize(stage?.ctx));
        observer.observe(canvas.value);
        try {
            const renderer = await props.renderAction.createRenderer();
            if (startup.signal.aborted) {
                renderer.dispose();
                return;
            }
            stage = createViewport(canvas.value, renderer, viewAction.updateFrameRate);
            state.ready = true;
        } catch (error) {
            if (!startup.signal.aborted) state.error = error.message;
        } finally {
            if (!startup.signal.aborted) state.starting = false;
        }
    });

    onBeforeUnmount(() => {
        startup.abort();
        load?.abort();
        observer?.disconnect();
        stage?.dispose();
        for (const asset of models.values()) asset.dispose();
        models.clear();
    });

    const viewAction = {
        updateFrameRate(fps) {
            state.fps = fps;
        },

        fit() {
            const asset = models.get(state.selected);
            if (asset) stage.fit(asset.root);
        }
    };

    const fileAction = {
        select(event) {
            const files = Array.from(event.target.files);
            event.target.value = '';
            fileAction.open(files);
        },

        drop(event) {
            fileAction.open(Array.from(event.dataTransfer.files));
        },

        cancel() {
            load?.abort();
        },

        async open(files) {
            if (!files.length || !stage) return;
            load?.abort();
            const request = new AbortController();
            load = request;
            const inputs = files.filter((file) => MODEL_FILE.test(file.name));
            state.error = '';
            state.busy = true;
            state.fileCount = inputs.length;
            try {
                if (!inputs.length) throw new Error('请选择支持的模型文件。');
                for (const [index, file] of inputs.entries()) {
                    request.signal.throwIfAborted();
                    state.fileIndex = index + 1;
                    state.loadingName = file.name;
                    state.progress = { stage: '准备读取', percent: null };
                    const asset = await importModel(file, files, request.signal, (progress) => {
                        if (load === request && !request.signal.aborted) state.progress = progress;
                    });
                    if (request.signal.aborted) {
                        asset.dispose();
                        return;
                    }
                    state.progress = { stage: '显示模型', percent: null };
                    editAction.add(asset);
                    await new Promise(requestAnimationFrame);
                }
            } catch (error) {
                if (!request.signal.aborted) state.error = error.message;
            } finally {
                if (load === request) state.busy = false;
            }
        }
    };

    const editAction = {
        addCube() {
            const root = new Mesh(
                new BoxGeometry(20, 20, 20),
                props.renderAction.createMaterial({ color: 0x81c9bd, roughness: 0.6 })
            );
            root.name = '立方体 ' + ++cubeCount;
            root.position.y = 10;
            editAction.add({ root, dispose: () => releaseModel(root) });
        },

        add(asset) {
            const { root } = asset;
            models.set(root.uuid, asset);
            stage.ctx.scene.add(root);
            state.items.push({ id: root.uuid, name: root.name });
            editAction.select(root.uuid);
            viewAction.fit();
        },

        select(id) {
            state.selected = id;
            stage.gizmo.attach(models.get(id).root);
        },

        mode(mode) {
            state.mode = mode;
            stage.gizmo.setMode(mode);
        }
    };
</script>

<style scoped lang="scss">
    .editor {
        h2,
        h3,
        p,
        ul {
            margin: 0;
        }
        .panel-block {
            display: grid;
            gap: 12px;
            h2 {
                font-size: 15px;
            }
            p,
            small,
            header span {
                color: var(--ui-muted);
                font-size: 12px;
                line-height: 1.6;
            }
            header {
                display: flex;
                align-items: center;
                justify-content: space-between;
            }
            ul {
                padding: 0;
                list-style: none;
                display: grid;
                gap: 4px;
            }
        }
        button {
            font: inherit;
            cursor: pointer;
        }
        button:disabled {
            cursor: default;
        }
        .import-zone,
        .object,
        .choices button {
            border: 1px solid var(--ui-line);
            background: var(--ui-raised);
            color: var(--ui-text);
            border-radius: 5px;
            &:enabled:hover,
            &[aria-pressed='true']:enabled {
                background: var(--ui-selected);
                border-color: var(--ui-accent);
                color: var(--ui-accent);
            }
            &:disabled {
                opacity: 0.55;
            }
        }
        .import-zone {
            padding: 18px 8px;
            display: grid;
            gap: 6px;
            justify-items: center;
            border-style: dashed;
            .el-icon {
                font-size: 24px;
                color: var(--ui-accent);
            }
        }
        .object {
            width: 100%;
            text-align: start;
            display: flex;
            align-items: center;
            gap: 8px;
            padding: 8px;
            overflow-wrap: anywhere;
        }
        .choices {
            display: flex;
            gap: 5px;
            button {
                padding: 5px 12px;
                font-size: 13px;
            }
        }
        .viewer-container {
            .canvas {
                position: absolute;
                inset: 0;
                :deep(canvas) {
                    display: block;
                }
            }
            .overlay,
            .error {
                position: absolute;
                left: 50%;
                transform: translateX(-50%);
                padding: 10px 16px;
                border-radius: 6px;
                background: var(--ui-panel);
                color: var(--ui-text);
            }
            .overlay {
                top: 42%;
                display: flex;
                align-items: center;
                gap: 8px;
            }
            .error {
                bottom: 12px;
                color: #ffb2aa;
                overflow-wrap: anywhere;
                max-width: 90%;
            }
        }
        footer {
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 8px;
            padding: 8px 14px;
            color: var(--ui-muted);
            font-size: 12px;
        }
    }
</style>
