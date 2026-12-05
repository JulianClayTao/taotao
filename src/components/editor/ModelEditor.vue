<template>
    <section
        class="tool-layout editor"
        :aria-label="'3D 模型编辑器 · ' + props.backend"
        @dragover.prevent
        @drop.prevent="fileAction.drop"
    >
        <!-- 返回入口与视口信息共用编辑器首行 -->
        <header class="editor-bar">
            <ReturnLink inline />
            <h3>{{ props.backend }} 视口</h3>
            <span v-if="state.ready" class="render-status">{{ state.fps ?? '—' }} FPS</span>
            <div class="file-actions" role="group" aria-label="模型文件">
                <button
                    type="button"
                    aria-label="导入模型"
                    aria-haspopup="dialog"
                    :disabled="!state.ready"
                    @click="fileAction.open()"
                >
                    <el-icon><UploadFilled /></el-icon
                    ><span>导入<span class="wide-word">模型</span></span>
                </button>
                <button
                    class="export-button"
                    type="button"
                    aria-label="导出模型"
                    title="将场景中的模型导出为 GLB"
                    :disabled="!state.items.length || state.exporting"
                    @click="fileAction.save"
                >
                    <el-icon><Download /></el-icon
                    ><span
                        >{{ state.exporting ? '导出中' : '导出'
                        }}<span v-if="!state.exporting" class="wide-word">模型</span></span
                    >
                </button>
            </div>
        </header>

        <!-- 本地导入、对象选择和编辑工具 -->
        <aside class="side-panel">
            <div class="tool-rail" role="group" aria-label="模型工具">
                <button
                    v-for="menu in MENUS"
                    :key="menu.id"
                    type="button"
                    :aria-expanded="state.panel === menu.id"
                    :aria-controls="'panel-' + menu.id"
                    @click="state.panel = state.panel === menu.id ? '' : menu.id"
                >
                    <el-icon><component :is="menu.icon" /></el-icon>{{ menu.label }}
                </button>
            </div>

            <!-- 场景对象面板贴在竖栏右侧，可随时收起 -->
            <section
                v-show="state.panel === 'objects'"
                id="panel-objects"
                class="object-panel panel-block"
                aria-label="场景对象"
            >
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
                <p v-else>场景为空。导入模型或添加立方体开始编辑。</p>
            </section>
            <section
                v-show="state.panel === 'geometry'"
                id="panel-geometry"
                class="object-panel panel-block"
                aria-label="基础几何"
            >
                <h2>基础几何</h2>
                <button
                    class="add-object"
                    type="button"
                    :disabled="!state.ready"
                    @click="editAction.addCube"
                    >添加立方体</button
                >
            </section>
        </aside>

        <!-- 当前版本的模型视口与任务反馈 -->
        <section class="preview-panel" aria-label="三维编辑视口">
            <div class="viewer-container" :aria-busy="state.starting">
                <div ref="canvas" class="canvas"></div>
                <div v-if="state.starting" class="overlay" role="status">
                    <el-icon class="is-loading"><Loading /></el-icon>
                    启动渲染器…
                </div>
                <div v-if="state.error" class="error" role="alert">{{ state.error }}</div>
            </div>
            <!-- 视口操作浮在底部，按键之外仍可拖动模型视角 -->
            <div class="transform-dock" role="group" aria-label="选中对象操作">
                <button
                    v-for="tool in MODES"
                    :key="tool.mode"
                    type="button"
                    :aria-pressed="state.mode === tool.mode"
                    :disabled="!state.selected"
                    @click="editAction.mode(tool.mode)"
                >
                    <el-icon><component :is="tool.icon" /></el-icon>{{ tool.name }}
                </button>
                <button
                    class="fit-button"
                    type="button"
                    aria-label="聚焦选中对象"
                    :disabled="!state.selected"
                    @click="viewAction.fit"
                >
                    <el-icon><Aim /></el-icon>聚焦
                </button>
            </div>
        </section>

        <!-- 弹框确认后才将预览对象交给编辑场景 -->
        <ModelImportDialog
            v-if="importFiles"
            :initial-files="importFiles"
            :render-action="renderAction"
            @close="importFiles = null"
            @confirm="fileAction.commit"
        />
    </section>
</template>

<script setup>
    import { ref, reactive, onMounted, shallowRef, onBeforeUnmount } from 'vue';
    import { Mesh, BoxGeometry } from 'three';
    import {
        Aim,
        Box,
        Rank,
        Loading,
        Download,
        Collection,
        RefreshRight,
        UploadFilled,
        ScaleToOriginal
    } from '@element-plus/icons-vue';

    import ModelImportDialog from './ModelImportDialog.vue';
    import ReturnLink from '@/components/ReturnLink.vue';

    import { SceneManager } from '@/utils/threeScene';
    import { createViewport } from '@/services/editor/viewport';
    import { exportScene } from '@/services/editor/exportScene';
    import { releaseModel } from '@/services/editor/importModel';

    const props = defineProps({
        backend: { type: String, required: true },
        renderAction: { type: Object, required: true }
    });

    const MENUS = [
        { id: 'objects', label: '场景对象', icon: Collection },
        { id: 'geometry', label: '基础几何', icon: Box }
    ];
    const MODES = [
        { mode: 'translate', name: '移动', icon: Rank },
        { mode: 'rotate', name: '旋转', icon: RefreshRight },
        { mode: 'scale', name: '缩放', icon: ScaleToOriginal }
    ];
    const state = reactive({
        ready: false,
        fps: null,
        starting: true,
        panel: '',
        exporting: false,
        error: '',
        items: [],
        selected: '',
        mode: 'translate'
    });
    const importFiles = shallowRef(null);
    const canvas = ref(null);
    const models = new Map();
    let stage;
    const startup = new AbortController();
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
        async save() {
            if (state.exporting || !models.size) return;
            state.exporting = true;
            state.error = '';
            try {
                await exportScene(
                    Array.from(models.values(), (asset) => asset.root),
                    startup.signal
                );
            } catch (error) {
                if (!startup.signal.aborted) state.error = '导出失败：' + error.message;
            } finally {
                if (!startup.signal.aborted) state.exporting = false;
            }
        },

        open(files = []) {
            if (state.ready && !importFiles.value) importFiles.value = files;
        },

        drop(event) {
            const files = Array.from(event.dataTransfer.files);
            if (files.length) fileAction.open(files);
        },

        commit(assets) {
            editAction.add(assets);
            state.panel = '';
            importFiles.value = null;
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
            editAction.add([{ root, dispose: () => releaseModel(root) }]);
        },

        add(assets) {
            for (const asset of assets) {
                const { root } = asset;
                models.set(root.uuid, asset);
                stage.ctx.scene.add(root);
                state.items.push({ id: root.uuid, name: root.name });
            }
            editAction.select(assets[assets.length - 1].root.uuid);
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
        .tool-rail {
            display: grid;
            gap: 5px;
            padding: 8px 4px;
            button {
                display: grid;
                place-items: center;
                gap: 5px;
                padding: 10px 0;
                border: 1px solid transparent;
                border-radius: 8px;
                background: transparent;
                color: var(--ui-muted);
                font-size: 12px;
                .el-icon {
                    font-size: 20px;
                }
                &:enabled:hover,
                &[aria-expanded='true'] {
                    color: var(--ui-accent);
                    background: var(--ui-selected);
                    border-color: var(--ui-line);
                }
            }
        }
        .object-panel {
            position: absolute;
            top: 6px;
            left: 100%;
            width: min(220px, calc(100vw - 96px));
            max-height: calc(100% - 84px);
            overflow: auto;
            border: 1px solid var(--ui-line);
            border-radius: 0 10px 10px 0;
            background: var(--ui-panel);
            box-shadow: 6px 6px 18px #06101850;
        }
        .file-actions {
            display: flex;
            gap: 6px;
            margin-inline-end: 8px;
            button {
                display: inline-flex;
                align-items: center;
                gap: 5px;
                padding: 7px 10px;
                border: 1px solid var(--ui-line);
                border-radius: 6px;
                background: var(--ui-panel);
                color: var(--ui-text);
                white-space: nowrap;
                font-size: 13px;
                &.export-button {
                    border-color: #4d827f;
                    background: #1b403f;
                    color: #c8f4e5;
                }
                &:enabled:hover {
                    border-color: var(--ui-accent);
                }
            }
            @media (max-width: 560px) {
                gap: 4px;
                margin-inline-end: 4px;
                button {
                    padding: 7px 6px;
                    gap: 3px;
                }
                .wide-word {
                    display: none;
                }
            }
        }
        .transform-dock {
            position: absolute;
            bottom: 12px;
            left: 50%;
            transform: translateX(-50%);
            display: flex;
            gap: 2px;
            padding: 4px;
            border: 1px solid #44616b;
            border-radius: 12px;
            background: #162b35f5;
            box-shadow: 0 3px 12px #030a124d;
            button {
                display: grid;
                place-items: center;
                gap: 5px;
                min-width: clamp(36px, 4vw, 50px);
                padding: 7px 4px;
                border: 0;
                background: transparent;
                border-radius: 7px;
                color: var(--ui-muted);
                font-size: 12px;
                .el-icon {
                    font-size: 17px;
                }
                &:enabled:hover,
                &[aria-pressed='true']:enabled {
                    background: var(--ui-selected);
                    color: var(--ui-accent);
                }
            }
            .fit-button {
                border-left: 1px solid var(--ui-line);
                border-radius: 0 7px 7px 0;
            }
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
            opacity: 0.6;
        }
        .add-object,
        .object {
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
        .add-object {
            padding: 8px;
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
                bottom: 88px;
                color: #ffb2aa;
                overflow-wrap: anywhere;
                max-width: 90%;
            }
        }
    }
</style>
