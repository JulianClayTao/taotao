<template>
    <!-- 系统模态层负责焦点限制、Esc 和关闭后的焦点恢复 -->
    <dialog
        ref="dialog"
        class="import-dialog"
        aria-labelledby="import-title"
        @cancel.prevent="emit('close')"
        @dragover.stop.prevent
        @drop.stop.prevent="fileAction.read(Array.from($event.dataTransfer.files))"
    >
        <header>
            <h2 id="import-title">导入模型</h2>
            <button class="close" aria-label="关闭" @click="emit('close')">×</button>
        </header>

        <!-- 共用当前编辑器后端，预览对象在确认后移交主场景 -->
        <div class="preview">
            <div ref="canvas" class="canvas"></div>
            <div v-if="!state.names.length && !state.busy" class="empty">
                <el-icon><UploadFilled /></el-icon>
                <button type="button" :disabled="!state.ready" @click="picker.click()"
                    >选择模型文件</button
                >
                <small>或拖入 STL、GLB、GLTF、OBJ、3MF、FBX</small>
            </div>
            <ImportProgress
                v-if="state.busy"
                :name="state.file"
                :index="state.index"
                :total="state.total"
                :progress="state.progress"
                @cancel="emit('close')"
            />
        </div>

        <!-- 附件与主文件可以一起选；多模型逐个检查、整批加入 -->
        <div class="details">
            <input ref="picker" type="file" multiple hidden @change="fileAction.select" />
            <template v-if="state.names.length">
                <label for="import-preview-file">预览模型</label>
                <select
                    id="import-preview-file"
                    v-model.number="state.active"
                    @change="previewAction.show"
                >
                    <option v-for="(name, index) in state.names" :key="index" :value="index">{{
                        name
                    }}</option>
                </select>
                <button type="button" @click="picker.click()">重新选择</button>
            </template>
            <p>{{
                state.names.length
                    ? '拖动旋转，滚轮缩放。'
                    : '如有外部贴图、BIN 或 MTL，请与模型一起选择。'
            }}</p>
            <p v-if="state.error" class="error" role="alert">{{ state.error }}</p>
        </div>
        <footer>
            <button type="button" @click="emit('close')">取消</button>
            <button
                class="confirm"
                type="button"
                :disabled="state.busy || !state.names.length"
                @click="fileAction.confirm"
            >
                加入场景<span v-if="state.names.length > 1">（{{ state.names.length }}）</span>
            </button>
        </footer>
    </dialog>
</template>

<script setup>
    import { ref, reactive, onMounted, onBeforeUnmount } from 'vue';
    import { UploadFilled } from '@element-plus/icons-vue';

    import ImportProgress from './ImportProgress.vue';

    import { SceneManager } from '@/utils/threeScene';
    import { fitEditorCamera } from '@/services/editor/viewport';
    import { MODEL_FILE, importModel } from '@/services/editor/importModel';

    const props = defineProps({
        initialFiles: { type: Array, required: true },
        renderAction: { type: Object, required: true }
    });
    const state = reactive({
        ready: false,
        busy: false,
        names: [],
        active: 0,
        error: '',
        file: '',
        index: 0,
        total: 0,
        progress: { stage: '', percent: null }
    });
    const dialog = ref(null);
    const picker = ref(null);
    const canvas = ref(null);
    const lifetime = new AbortController();
    let request;
    let ctx;
    let observer;
    let assets = [];
    const emit = defineEmits(['close', 'confirm']);

    onMounted(async () => {
        dialog.value.showModal();
        try {
            const renderer = await props.renderAction.createRenderer();
            if (lifetime.signal.aborted) {
                renderer.dispose();
                renderer.forceContextLoss?.();
                return;
            }
            ctx = SceneManager.create(canvas.value, renderer);
            ctx.scene.background.set(0x10212b);
            observer = new ResizeObserver(() => SceneManager.resize(ctx));
            observer.observe(canvas.value);
            state.ready = true;
            if (props.initialFiles.length) await fileAction.read(props.initialFiles);
        } catch (error) {
            if (!lifetime.signal.aborted) state.error = error.message;
        }
    });

    onBeforeUnmount(() => {
        lifetime.abort();
        request?.abort();
        observer?.disconnect();
        previewAction.clear();
        SceneManager.dispose(ctx);
        ctx?.renderer.forceContextLoss?.();
        dialog.value.close();
    });

    const previewAction = {
        show() {
            if (ctx.model) ctx.model.removeFromParent();
            ctx.model = assets[state.active].root;
            ctx.scene.add(ctx.model);
            fitEditorCamera(ctx, ctx.model);
        },
        clear() {
            if (ctx?.model) {
                ctx.model.removeFromParent();
                ctx.model = null;
            }
            for (const asset of assets) asset.dispose();
            assets = [];
            state.names = [];
            state.active = 0;
        }
    };

    const fileAction = {
        select(event) {
            const files = Array.from(event.target.files);
            event.target.value = '';
            fileAction.read(files);
        },

        async read(files) {
            if (!state.ready || !files.length) return;
            request?.abort();
            const controller = new AbortController();
            request = controller;
            previewAction.clear();
            const inputs = files.filter((file) => MODEL_FILE.test(file.name));
            const batch = [];
            state.error = '';
            state.total = inputs.length;
            state.busy = true;
            try {
                if (!inputs.length) throw new Error('请选择支持的模型文件。');
                for (const [index, file] of inputs.entries()) {
                    state.file = file.name;
                    state.index = index + 1;
                    state.progress = { stage: '读取模型', percent: null };
                    const asset = await importModel(file, files, controller.signal, (progress) => {
                        if (!controller.signal.aborted) state.progress = progress;
                    });
                    batch.push(asset);
                    controller.signal.throwIfAborted();
                }
                assets = batch.splice(0);
                previewAction.show();
                state.names = assets.map((asset) => asset.root.name);
            } catch (error) {
                if (!controller.signal.aborted) {
                    previewAction.clear();
                    state.error = error.message;
                }
            } finally {
                for (const asset of batch) asset.dispose();
                if (request === controller) state.busy = false;
            }
        },

        confirm() {
            if (state.busy || !assets.length) return;
            // 转交所有权，关闭预览时只释放渲染器。
            const selected = assets;
            assets = [];
            ctx.model.removeFromParent();
            ctx.model = null;
            emit('confirm', selected);
        }
    };
</script>

<style scoped lang="scss">
    .import-dialog {
        margin: auto;
        width: min(540px, calc(100% - 24px));
        max-height: calc(100dvh - 24px);
        padding: 0;
        overflow: auto;
        border: 1px solid #45636b;
        border-radius: 13px;
        background: var(--ui-panel);
        color: var(--ui-text);
        box-shadow: 0 16px 60px #020a1280;
        &::backdrop {
            background: #050d15aa;
        }
        > header,
        > footer {
            display: flex;
            align-items: center;
            gap: 10px;
            padding: 12px 18px;
        }
        > header {
            justify-content: space-between;
            background: var(--ui-raised);
            h2 {
                font-size: 17px;
            }
        }
        > footer {
            justify-content: flex-end;
            border-top: 1px solid var(--ui-line);
        }
        button,
        select {
            font: inherit;
            font-size: 13px;
            padding: 8px 12px;
            color: var(--ui-text);
            border: 1px solid var(--ui-line);
            background: var(--ui-raised);
            border-radius: 6px;
        }
        button {
            cursor: pointer;
            &:enabled:hover {
                border-color: var(--ui-accent);
            }
            &:disabled {
                opacity: 0.45;
                cursor: default;
            }
            &.close {
                padding: 2px 8px;
                font-size: 20px;
            }
            &.confirm {
                background: var(--ui-accent);
                color: var(--ui-on-accent);
                font-weight: 700;
            }
        }
        .preview {
            height: clamp(180px, 35vh, 320px);
            position: relative;
            background: #10212b;
            .canvas {
                position: absolute;
                inset: 0;
                :deep(canvas) {
                    display: block;
                }
            }
            .empty {
                position: absolute;
                inset: 0;
                display: grid;
                gap: 12px;
                align-content: center;
                justify-items: center;
                text-align: center;
                padding: 12px;
                .el-icon {
                    font-size: 28px;
                    color: var(--ui-accent);
                }
                small {
                    font-size: 12px;
                    color: var(--ui-muted);
                }
            }
        }
        .details {
            padding: 14px 18px;
            display: flex;
            gap: 8px;
            align-items: center;
            flex-wrap: wrap;
            font-size: 13px;
            select {
                flex: 1;
                min-width: 80px;
                max-width: 100%;
            }
            p {
                width: 100%;
                line-height: 1.5;
                color: var(--ui-muted);
            }
            .error {
                color: #ffb4aa;
                overflow-wrap: anywhere;
            }
        }
    }
</style>
