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
            <h3>模型编辑器</h3><span class="backend">{{ props.backend }}</span>
            <span v-if="state.ready" class="render-status">{{
                state.fps === null ? '按需渲染' : state.fps + ' FPS'
            }}</span>
            <div class="file-actions" role="group" aria-label="模型文件">
                <button
                    type="button"
                    aria-label="导入模型"
                    aria-haspopup="dialog"
                    :disabled="!state.ready"
                    @click="fileAction.open()"
                >
                    <el-icon><UploadFilled /></el-icon><span>导入模型</span>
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
                    ><span>{{ state.exporting ? '导出中' : '导出模型' }}</span>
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

                <!-- 空场景可直接开始建模 -->
                <div v-if="state.ready && !state.items.length" class="welcome">
                    <el-icon><Box /></el-icon><h2>新建场景</h2>
                    <p>拖入文件，或从基础几何开始。</p>
                    <div
                        ><button class="add-object" @click="editAction.addCube">添加立方体</button>
                        <button class="add-object" @click="fileAction.open()"
                            >从文件导入</button
                        ></div
                    >
                    <small>GLB · GLTF · OBJ · STL · 3MF · FBX</small>
                </div>

                <!-- 精确输入当前模式的三个分量 -->
                <section v-if="state.selected" class="coordinates" aria-label="选中对象参数">
                    <h3>{{ models.get(state.selected).root.name }}</h3>
                    <p>{{ activeMode.name }}{{ state.mode === 'rotate' ? ' (°)' : '' }}</p>
                    <div
                        ><label v-for="axis in AXES" :key="axis"
                            >{{ axis.toUpperCase() }}
                            <input
                                type="number"
                                step="any"
                                :value="state.values[axis]"
                                :aria-label="activeMode.name + ' ' + axis.toUpperCase()"
                                @change="editAction.apply(axis, $event.target)"
                                @keydown.enter="$event.target.blur()"
                            /> </label
                    ></div>
                </section>
                <div v-if="state.ready && !state.panel" class="scene-summary"
                    >{{ state.items.length }} 个对象 · 左键旋转 · 右键平移 · 滚轮缩放</div
                >
                <div v-if="state.starting" class="overlay" role="status">
                    <el-icon class="is-loading"><Loading /></el-icon>
                    启动渲染器…
                </div>
                <div
                    v-if="state.error"
                    class="error"
                    :class="{ unavailable: !state.ready }"
                    role="alert"
                    >{{ state.error }}
                    <RouterLink
                        v-if="!state.ready && props.backend === 'WebGPU'"
                        to="/model-editor/webgl"
                        >打开 WebGL 编辑器</RouterLink
                    >
                </div>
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
    import { ref, computed, reactive, onMounted, shallowRef, onBeforeUnmount } from 'vue';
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

    import { releaseModel } from '@/utils/releaseModel';
    import { createViewport } from '@/services/editor/viewport';
    import { exportScene } from '@/services/editor/exportScene';

    const props = defineProps({
        backend: { type: String, required: true },
        renderAction: { type: Object, required: true }
    });

    const MENUS = [
        { id: 'objects', label: '场景对象', icon: Collection },
        { id: 'geometry', label: '基础几何', icon: Box }
    ];
    const AXES = ['x', 'y', 'z'];
    const MODES = [
        { mode: 'translate', property: 'position', name: '移动', icon: Rank },
        { mode: 'rotate', property: 'rotation', name: '旋转', icon: RefreshRight },
        { mode: 'scale', property: 'scale', name: '缩放', icon: ScaleToOriginal }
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
        values: { x: 0, y: 0, z: 0 },
        mode: 'translate'
    });
    const importFiles = shallowRef(null);
    const canvas = ref(null);
    const models = new Map();
    let stage;
    const startup = new AbortController();
    let cubeCount = 0;

    const activeMode = computed(() => MODES.find((item) => item.mode === state.mode));

    onMounted(async () => {
        try {
            const renderer = await props.renderAction.createRenderer();
            if (startup.signal.aborted) {
                renderer.dispose();
                return;
            }
            stage = createViewport(canvas.value, renderer, viewAction.updateFrameRate);
            stage.gizmo.addEventListener('objectChange', editAction.read);
            state.ready = true;
        } catch (error) {
            if (!startup.signal.aborted) state.error = error.message;
        } finally {
            if (!startup.signal.aborted) state.starting = false;
        }
    });

    onBeforeUnmount(() => {
        startup.abort();
        stage?.gizmo.removeEventListener('objectChange', editAction.read);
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
            editAction.read();
        },

        mode(mode) {
            state.mode = mode;
            stage.gizmo.setMode(mode);
            editAction.read();
        },

        read() {
            const values = stage.gizmo.object[activeMode.value.property];
            const factor = state.mode === 'rotate' ? 180 / Math.PI : 1;
            for (const axis of AXES)
                state.values[axis] = Number((values[axis] * factor).toPrecision(7));
        },

        apply(axis, input) {
            const value = input.valueAsNumber;
            if (!Number.isFinite(value) || (state.mode === 'scale' && value === 0)) {
                input.value = state.values[axis];
                return;
            }
            const target = stage.gizmo.object[activeMode.value.property];
            target[axis] = state.mode === 'rotate' ? (value * Math.PI) / 180 : value;
            editAction.read();
            stage.ctx.invalidate();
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
        .backend {
            background: var(--ui-selected);
            color: var(--ui-accent);
            padding: 5px 10px;
            border-radius: 6px;
            font: 600 14px var(--arcade-mono);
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
            width: 220px;
            max-height: calc(100% - 84px);
            overflow: auto;
            border: 1px solid var(--ui-line);
            border-radius: 0 10px 10px 0;
            background: var(--ui-panel);
            box-shadow: 6px 6px 18px #06101850;
        }
        .render-status + .file-actions {
            margin-left: 0;
        }
        .file-actions {
            margin-left: auto;
            display: flex;
            gap: 6px;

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
                    background: var(--ui-selected);
                    color: var(--ui-accent);
                }
                &:enabled:hover {
                    border-color: var(--ui-accent);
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
            border: 1px solid var(--ui-line);
            border-radius: 12px;
            background: var(--ui-panel);
            box-shadow: 0 3px 12px #030a124d;
            button {
                display: grid;
                place-items: center;
                gap: 5px;
                min-width: 68px;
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
        .welcome,
        .coordinates {
            position: absolute;
            background: var(--ui-panel);
            border: 1px solid var(--ui-line);
            border-radius: 14px;
            box-shadow: 0 10px 30px #02071a38;
            p,
            small {
                color: var(--ui-muted);
                font-size: 13px;
            }
        }
        .welcome {
            top: 45%;
            left: 50%;
            transform: translate(-50%, -50%);
            min-width: 320px;
            display: grid;
            justify-items: center;
            gap: 14px;
            padding: 30px;
            .el-icon {
                font-size: 40px;
                color: var(--ui-accent);
            }
            div {
                display: flex;
                gap: 10px;
                margin: 6px 0;
            }
            button {
                padding: 10px 16px;
                &:first-child {
                    background: var(--ui-accent);
                    color: var(--ui-on-accent);
                }
            }
            small {
                font: 12px var(--arcade-mono);
            }
        }
        .scene-summary {
            position: absolute;
            top: 18px;
            left: 20px;
            font-size: 12px;
            color: var(--ui-muted);
            pointer-events: none;
        }
        .coordinates {
            right: 16px;
            top: 16px;
            width: 260px;
            padding: 16px;
            h3 {
                white-space: nowrap;
                overflow: hidden;
                text-overflow: ellipsis;
                font-size: 14px;
            }
            p {
                margin: 12px 0 8px;
            }
            div {
                display: flex;
                gap: 5px;
            }
            label {
                color: #ff9e91;
                min-width: 0;
                font: 12px var(--arcade-mono);
                &:nth-child(2) {
                    color: #98d8b1;
                }
                &:nth-child(3) {
                    color: #94beff;
                }
            }
            input {
                width: 100%;
                padding: 6px;
                font: 13px var(--arcade-mono);
                border-radius: 5px;
                color: var(--ui-text);
                border: 1px solid var(--ui-line);
                background: var(--ui-base);
                margin-top: 4px;
                &:focus {
                    outline: 1px solid var(--ui-accent);
                }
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
                bottom: 88px;
                &.unavailable {
                    top: 42%;
                    bottom: auto;
                    border: 1px solid var(--ui-line);
                    a {
                        display: block;
                        margin-top: 12px;
                        text-align: center;
                        color: var(--ui-accent);
                        text-decoration: underline;
                    }
                }
                color: #ffb2aa;
                overflow-wrap: anywhere;
                max-width: 90%;
            }
        }
    }
</style>
