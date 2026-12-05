<template>
    <LessonFrame class="painting" title="自由绘画" tools-label="色板">
        <!-- 画布和作品操作放在一起，画笔选择独立成组 -->
        <template #default>
            <div class="sheet-picker" role="group" aria-label="选择画纸">
                <select
                    :value="selected"
                    aria-label="当前画纸"
                    @change="sheetAction.select($event.target.value)"
                >
                    <option v-for="option in options" :key="option.id" :value="option.id">{{
                        option.name
                    }}</option>
                </select>
                <button
                    v-for="option in options"
                    :key="option.id"
                    :aria-pressed="selected === option.id"
                    @click="sheetAction.select(option.id)"
                    >{{ option.name }}</button
                >
                <button class="import-trigger" aria-haspopup="dialog" @click="dialog.showModal()"
                    >上传底图</button
                >
            </div>

            <!-- 切换画纸保留各自的上色与撤销记录 -->
            <div class="drawing-stage">
                <KeepAlive
                    ><ColoringSheet
                        v-if="sheet"
                        ref="coloring"
                        :key="sheet.id"
                        :sheet="sheet"
                        :color="color"
                        :reference="reference"
                /></KeepAlive>
                <div v-show="!sheet" class="drawing-board"
                    ><canvas
                        ref="board"
                        width="32"
                        height="20"
                        tabindex="0"
                        aria-label="像素画布。方向键移动，空格上色。"
                        @keydown="paintAction.key"
                        @pointerdown="paintAction.start"
                        @pointermove="paintAction.move"
                        @pointerup="paintAction.finish"
                        @pointercancel="paintAction.finish"
                        @lostpointercapture="paintAction.finish"
                    ></canvas
                    ><i aria-hidden="true"></i></div
            ></div>
            <div class="drawing-actions">
                <span class="guide-text">{{ guidance }}</span>
                <button v-if="selected === 'upload'" @click="reference = !reference">{{
                    reference ? '返回填色' : '看量化色稿'
                }}</button>
                <button
                    :disabled="reference || !(sheet ? coloring?.history.length : undoCount)"
                    @click="sheet ? coloring.undo() : paintAction.undo()"
                    >撤销</button
                >
                <button @click="paintAction.save">{{ reference ? '保存色稿' : '保存图片' }}</button>
            </div>
        </template>

        <template #tools>
            <div class="palette-heading">
                <h2 id="palette-title"
                    >画笔颜色
                    <small v-if="sheet && !reference" class="dot-key">点点处可涂</small></h2
                >
                <button
                    v-if="sheet?.colors"
                    :aria-pressed="useExtracted"
                    @click="useExtracted = !useExtracted"
                    >{{ useExtracted ? '用画笔色' : '用底图色' }}</button
                >
            </div>
            <div
                v-if="!sheet?.colors || !useExtracted"
                class="palette"
                role="group"
                aria-labelledby="palette-title"
            >
                <button
                    v-for="[name, tint] in colors"
                    :key="tint"
                    :style="{ '--tint': tint }"
                    :aria-pressed="color === tint"
                    @click="color = tint"
                >
                    <i aria-hidden="true"></i>{{ name }}
                </button>
            </div>

            <!-- 导入图片与原图提取色均只在当前页面使用 -->
            <div v-else class="source-palette" role="group" aria-label="底图提取色">
                <button
                    v-for="tint in sheet.colors"
                    :key="tint"
                    :aria-label="`选择提取色 ${tint}`"
                    :aria-pressed="color === tint"
                    :style="{ '--tint': tint }"
                    @click="color = tint"
                ></button>
            </div>
            <!-- 像素画笔卡在宽屏显示当前笔色，窄屏留给画布 -->
            <div class="brush-card" aria-hidden="true" :style="{ '--tint': color }">
                <small>INK SLOT / 01</small>
                <svg viewBox="0 0 24 24" shape-rendering="crispEdges" focusable="false">
                    <path
                        fill="#213c42"
                        d="M17 2H21V3H22V7H20V9H18V11H16V13H14V16H12V19H10V21H5V22H2V19H4V15H6V13H9V11H11V9H13V7H15V5H17Z"
                    />
                    <path fill="#ffc67a" d="M18 4H20V6H18V8H16V10H14V12H12V10H14V8H16V6H18Z" />
                    <path fill="#c2e1cf" d="M10 12H12V14H13V15H11V16H9V14H8V13H10Z" />
                    <path fill="var(--tint)" d="M6 15H8V16H10V18H8V19H5V20H4V18H5V16H6Z" />
                </svg>
                <strong>{{ brushName }}</strong>
            </div>
            <dialog ref="dialog" class="import-sheet" aria-labelledby="paint-import-title">
                <header
                    ><h2 id="paint-import-title">用自己的图片</h2
                    ><button @click="dialog.close()">关闭</button></header
                >
                <label
                    >最多保留
                    <select v-model.number="colorCount"
                        ><option v-for="value in [4, 6, 8, 12]" :key="value" :value="value"
                            >{{ value }} 色</option
                        ></select
                    ></label
                >
                <label
                    >色块大小
                    <select v-model="mergeLevel">
                        <option value="detail">保留细节</option>
                        <option value="standard">适中 · 合并碎块</option>
                        <option value="large">大色块 · 更好涂</option>
                    </select>
                </label>
                <input
                    ref="upload"
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    hidden
                    @change="sheetAction.file"
                />
                <button @click="upload.click()">上传图片做底图</button>
                <button
                    v-if="
                        selected === 'upload' &&
                        (imported.count !== colorCount || imported.level !== mergeLevel)
                    "
                    @click="sheetAction.generate(source)"
                    >按新设置生成底图</button
                >
                <p role="status">{{ status || '支持 PNG、JPG、WebP，图片只在本机处理。' }}</p>
            </dialog>
        </template>
    </LessonFrame>
</template>
<script setup>
    import { ref, computed, onMounted, shallowRef, onBeforeUnmount } from 'vue';

    import LessonFrame from './LessonFrame.vue';
    import ColoringSheet from './ColoringSheet.vue';

    import { runWorker } from '@/services/runWorker';
    import { paper, coloringSheets } from '@/config/coloringSheets';
    import SheetWorker from '@/workers/coloringSheet.js?worker';

    const colors = [
        ['墨绿', '#20473e'],
        ['朱红', '#d35c46'],
        ['金黄', '#f3b64e'],
        ['草绿', '#81ad63'],
        ['湖蓝', '#4e99a6'],
        ['靛蓝', '#505598'],
        ['粉色', '#e995ad'],
        ['橡皮', paper]
    ];
    const history = [];
    const blank = { id: 'blank', name: '空白画纸' };
    const selected = ref(coloringSheets[0].id);
    const imported = shallowRef(null);
    const source = shallowRef(null);
    const upload = ref(null);
    const dialog = ref(null);
    const useExtracted = ref(false);
    const coloring = ref(null);
    const reference = ref(false);
    const colorCount = ref(6);
    const mergeLevel = ref('standard');
    const status = ref('');
    let task = null;
    const board = ref(null),
        color = ref(colors[2][1]),
        undoCount = ref(0);
    let ctx,
        last,
        active = null,
        keyX = 0,
        keyY = 0;

    const options = computed(() => [
        ...coloringSheets,
        ...(imported.value ? [imported.value] : []),
        blank
    ]);
    const sheet = computed(() =>
        selected.value === 'blank'
            ? null
            : options.value.find((entry) => entry.id === selected.value)
    );
    const brushName = computed(
        () => colors.find(([, tint]) => tint === color.value)?.[0] || '底图色'
    );
    const guidance = computed(() => {
        if (reference.value) return '这是量化后的参考色稿。';
        return sheet.value ? '选个颜色，点一块涂上吧！' : '选个颜色，在格子上自由画。';
    });
    onMounted(() => {
        ctx = board.value.getContext('2d');
        ctx.fillStyle = paper;
        ctx.fillRect(0, 0, 32, 20);
    });
    onBeforeUnmount(() => task?.abort());

    const sheetAction = {
        select(id) {
            task?.abort();
            status.value = '';
            selected.value = id;
            reference.value = false;
        },

        file(event) {
            const file = event.target.files[0];
            event.target.value = '';
            if (file) sheetAction.generate(file);
        },

        async generate(file) {
            task?.abort();
            if (
                !['image/png', 'image/jpeg', 'image/webp'].includes(file.type) ||
                file.size > 12 * 1024 * 1024
            ) {
                status.value = '请选择不超过 12 MB 的 PNG、JPG 或 WebP 图片。';
                return;
            }
            if (imported.value && !window.confirm('替换自定义底图？请先保存想保留的作品。')) {
                status.value = '';
                return;
            }
            const request = new AbortController();
            const count = colorCount.value;
            const level = mergeLevel.value;
            task = request;
            status.value = '正在提取颜色、生成可填色区域…';
            try {
                const result = await runWorker(SheetWorker, { file, count, level }, request.signal);
                request.signal.throwIfAborted();
                imported.value = { ...result, count, level };
                source.value = file;
                selected.value = 'upload';
                reference.value = false;
                useExtracted.value = false;
                status.value = `底图有 ${result.colors.length} 种颜色、${result.regions.length} 个涂色区。点一块就能上色。`;
                dialog.value?.close();
            } catch {
                if (!request.signal.aborted)
                    status.value = '没有读出这张图片，请换一张再试。原作品还在。';
            } finally {
                if (task === request) task = null;
            }
        }
    };

    const paintAction = {
        remember() {
            history.push(ctx.getImageData(0, 0, 32, 20));
            if (history.length > 45) history.shift();
            undoCount.value = history.length;
        },
        point(event) {
            const b = board.value.getBoundingClientRect();
            return [
                Math.min(31, Math.max(0, Math.floor(((event.clientX - b.left) * 32) / b.width))),
                Math.min(19, Math.max(0, Math.floor(((event.clientY - b.top) * 20) / b.height)))
            ];
        },
        start(event) {
            if (active !== null || event.button !== 0) return;
            active = event.pointerId;
            board.value.setPointerCapture(active);
            paintAction.remember();
            last = paintAction.point(event);
            paintAction.move(event);
        },
        move(event) {
            if (event.pointerId !== active) return;
            const [x, y] = paintAction.point(event);
            const steps = Math.max(1, Math.abs(x - last[0]), Math.abs(y - last[1]));
            ctx.fillStyle = color.value;
            for (let i = 0; i <= steps; i++)
                ctx.fillRect(
                    Math.round(last[0] + ((x - last[0]) * i) / steps),
                    Math.round(last[1] + ((y - last[1]) * i) / steps),
                    1,
                    1
                );
            last = [x, y];
        },
        finish(event) {
            if (active === event.pointerId) active = null;
        },
        key(event) {
            const moves = {
                ArrowLeft: [-1, 0],
                ArrowRight: [1, 0],
                ArrowUp: [0, -1],
                ArrowDown: [0, 1]
            };
            const d = moves[event.key];
            if (d) {
                event.preventDefault();
                keyX = Math.min(31, Math.max(0, keyX + d[0]));
                keyY = Math.min(19, Math.max(0, keyY + d[1]));
            } else if (event.key === ' ') {
                event.preventDefault();
                paintAction.remember();
                ctx.fillStyle = color.value;
                ctx.fillRect(keyX, keyY, 1, 1);
            } else return;
            board.value.parentElement.style.setProperty('--x', keyX);
            board.value.parentElement.style.setProperty('--y', keyY);
        },
        undo() {
            if (!history.length) return;
            ctx.putImageData(history.pop(), 0, 0);
            undoCount.value = history.length;
        },
        async save() {
            const name = sheet.value?.name || '我的像素画';
            let out;
            if (sheet.value) {
                try {
                    out = await coloring.value.image();
                } catch {
                    status.value = '图片保存失败，请重试。';
                    dialog.value?.showModal();
                    return;
                }
            } else {
                out = document.createElement('canvas');
                out.width = 640;
                out.height = 400;
                const target = out.getContext('2d');
                target.imageSmoothingEnabled = false;
                target.drawImage(board.value, 0, 0, 640, 400);
            }
            const link = document.createElement('a');
            link.download = name + '.png';
            link.href = out.toDataURL();
            link.click();
        }
    };
</script>
<style scoped lang="scss">
    @use '@/styles/pixelFont';

    .painting.activity {
        --pixel-ink: #233f43;
        --pixel-shadow: #486961;
        --pixel-frame: #34736d;
        --pixel-font: 'Fusion Pixel', 'Microsoft YaHei', sans-serif;
        overflow: clip;
        background: repeating-conic-gradient(#e6dfbd 0 25%, #f2ecd1 0 50%) 0 0 / 16px 16px;
        :deep(.sheet) {
            height: 100%;
            display: grid;
            grid-template-rows: auto minmax(0, 1fr);
            padding-block: clamp(4px, 1.5vh, 12px);
        }
        :deep(.lesson-heading) {
            border-bottom: 4px solid var(--pixel-ink);
            h1 {
                display: flex;
                align-items: center;
                gap: 8px;
                font: 400 clamp(24px, 3vw, 40px)/1 var(--pixel-font);
                &::before {
                    content: '';
                    width: 34px;
                    height: 34px;
                    background: url('@/assets/learning/paintingIcon.png') center / contain no-repeat;
                    image-rendering: pixelated;
                }
            }
            &::after {
                content: 'PIXEL PAINT   /   08-BIT';
                margin-left: auto;
                font: 400 16px/1 var(--pixel-font);
                color: var(--pixel-ink);
                @media (max-width: 620px) {
                    display: none;
                }
            }
            margin-bottom: 12px;
            padding-bottom: 10px;
        }
        :deep(.lesson-spread) {
            border: 3px solid var(--pixel-ink);
            border-radius: 0;
            background: #efe4bf;
            box-shadow: 3px 3px 0 var(--pixel-shadow);
            grid-template-columns: minmax(0, 1fr) clamp(180px, 19%, 236px);
            grid-template-rows: minmax(0, 1fr);
        }
        :deep(.lesson-main) {
            padding: clamp(8px, 1vw, 16px);
            display: grid;
            grid-template-rows: auto minmax(0, 1fr) auto;
            gap: 8px;
            min-height: 0;
        }
        :deep(.lesson-side) {
            background: #c8ddbe;
            border-left: 3px solid var(--pixel-ink);
            padding: 8px;
        }
        :deep(button),
        :deep(select),
        :deep(.workspace-return) {
            border: 2px solid var(--pixel-ink);
            border-radius: 0;
            box-shadow:
                inset 2px 2px #ffffff65,
                2px 2px var(--pixel-shadow);
        }
        :deep(button[aria-pressed='true']) {
            box-shadow:
                inset 2px 2px #203c3a,
                2px 2px var(--pixel-shadow);
        }
        @media (max-width: 720px) and (orientation: portrait) {
            :deep(.sheet) {
                padding-inline: 6px;
            }
            :deep(.lesson-spread) {
                grid-template-columns: minmax(0, 1fr);
                grid-template-rows: minmax(0, 1fr) auto;
            }
            :deep(.lesson-side) {
                border-left: 0;
                border-top: 3px solid var(--pixel-ink);
            }
        }
        @media (max-height: 480px) {
            :deep(.lesson-heading) {
                margin-bottom: 4px;
                padding-bottom: 4px;
            }
            :deep(.lesson-side) {
                border-top: none;
                border-left: 1px dashed #aeb8a0;
            }
        }
    }
    .sheet-picker {
        display: flex;
        flex-wrap: wrap;
        gap: 6px;
        align-items: center;
        select {
            display: none;
        }
        .import-trigger {
            margin-left: auto;
        }
        button {
            padding: 6px 10px;
            font-family: var(--pixel-font);
        }
    }
    .drawing-stage {
        width: 100%;
        min-height: 0;
        container-type: size;
        display: grid;
        place-items: center;
        grid-template: minmax(0, 1fr) / minmax(0, 1fr);
        padding: 3px;
        border: 3px solid var(--pixel-ink);
        background: var(--pixel-frame);
        box-shadow: 2px 2px var(--pixel-shadow);
        overflow: hidden;
    }
    .palette-heading {
        display: flex;
        justify-content: space-between;
        align-items: center;
        margin-bottom: 6px;
        h2#palette-title {
            margin: 0;
            font-size: 16px;
            font-family: var(--pixel-font);
            .dot-key {
                display: inline-flex;
                align-items: center;
                gap: 3px;
                color: #496b5b;
                font-size: 12px;
                white-space: nowrap;
                &::before {
                    content: '';
                    width: 14px;
                    height: 14px;
                    border: 1px solid #839d88;
                    background: repeating-conic-gradient(#527966 0 25%, #fffbea 0 100%) center / 4px
                        4px;
                }
            }
        }
        button {
            padding-inline: 6px;
            font-size: 13px;
        }
    }
    .source-palette {
        display: grid;
        grid-template-columns: repeat(4, minmax(0, 1fr));
        gap: 5px;
        button {
            padding: 0;
            background: var(--tint);
            &[aria-pressed='true'] {
                outline: 3px solid #385b48;
            }
        }
    }
    .import-sheet {
        margin: auto;
        width: min(340px, calc(100% - 20px));
        max-height: calc(100dvh - 12px);
        padding: clamp(8px, 2vh, 20px);
        border: 2px solid #718b72;
        box-shadow: 4px 4px var(--pixel-shadow);
        background: #fffbea;
        color: #244239;
        &[open] {
            display: grid;
            gap: 6px;
        }
        &::backdrop {
            background: #142b2799;
        }
        header {
            display: flex;
            justify-content: space-between;
            align-items: center;
            h2 {
                margin: 0;
            }
        }
        label {
            display: flex;
            align-items: center;
            gap: 6px;
        }
        p {
            font-size: 13px;
            line-height: 1.5;
        }
    }
    .drawing-actions {
        display: flex;
        justify-content: center;
        align-items: center;
        flex-wrap: wrap;
        gap: 10px;
        margin: 0;
        span {
            margin-right: auto;
            font-weight: 700;
        }
    }
    .palette {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 8px;
        button {
            display: flex;
            align-items: center;
            justify-content: center;
            gap: 6px;
            padding: 6px 3px;
            font-size: 14px;
            i {
                width: 17px;
                height: 17px;
                flex: none;
                background: var(--tint);
                border: 1px solid #5a675e;
                box-shadow:
                    inset 2px 2px #ffffff70,
                    2px 2px #233f4350;
            }
        }
        @media (max-width: 720px) and (orientation: portrait) {
            grid-template-columns: repeat(4, minmax(0, 1fr));
            gap: 4px;
        }
    }
    .brush-card {
        display: none;
        @media (min-width: 851px) and (min-height: 570px) {
            display: grid;
            grid-template-columns: 52px 1fr;
            align-items: center;
            gap: 4px 12px;
            margin-top: 18px;
            padding: 12px;
            border: 3px solid var(--pixel-ink);
            box-shadow: 3px 3px var(--pixel-shadow);
            background: #37736c;
            color: #fff6d9;
            font-family: var(--pixel-font);
            small {
                grid-column: 1 / -1;
                color: #ffe2a1;
                font-size: 14px;
            }
            svg {
                width: 52px;
                background: #e9ddba;
            }
            strong {
                font-weight: 400;
                font-size: 20px;
            }
        }
    }
    @media (max-width: 850px), (max-height: 560px) {
        .sheet-picker {
            select {
                display: block;
            }
            button:not(.import-trigger) {
                display: none;
            }
        }
        .drawing-actions {
            justify-content: flex-end;
            gap: 4px;
            .guide-text {
                display: none;
            }
            button {
                padding-inline: 8px;
            }
        }
    }
    .drawing-board {
        position: relative;
        width: min(100cqw, 160cqh);
        &::after {
            content: '';
            position: absolute;
            inset: 0;
            pointer-events: none;
            background:
                linear-gradient(to right, #607d5c25 1px, transparent 1px) 0 0 / calc(100% / 32) 100%,
                linear-gradient(to bottom, #607d5c25 1px, transparent 1px) 0 0 / 100% 5%;
        }
        &:has(canvas:focus-visible) i {
            position: absolute;
            z-index: 1;
            left: calc(var(--x, 0) * 100% / 32);
            top: calc(var(--y, 0) * 5%);
            width: calc(100% / 32);
            height: 5%;
            box-shadow:
                inset 0 0 0 2px white,
                inset 0 0 0 4px #254f43;
            pointer-events: none;
        }
        canvas {
            width: 100%;
            aspect-ratio: 8/5;
            display: block;
            image-rendering: pixelated;
            touch-action: none;
            cursor: crosshair;
            outline: 1px solid #819384;
            &:focus-visible {
                outline: 3px solid #458a76;
            }
        }
    }
</style>
