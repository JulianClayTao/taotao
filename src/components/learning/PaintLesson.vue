<template>
    <LessonFrame class="painting" title="自由绘画" tools-label="色板">
        <!-- 画布和作品操作放在一起，画笔选择独立成组 -->
        <template #default>
            <div class="sheet-picker" role="group" aria-label="选择画纸">
                <button class="browse sunny" aria-haspopup="dialog" @click="album.showModal()"
                    >选画纸</button
                >
                <div class="pages">
                    <button @click="sheetAction.step(-1)" aria-label="上一张画纸">‹</button>
                    <strong>{{ sheet?.name || blank.name }}</strong>
                    <button @click="sheetAction.step(1)" aria-label="下一张画纸">›</button>
                </div>
                <button class="blank" :aria-pressed="!sheet" @click="sheetAction.select('blank')"
                    >空白画纸</button
                >
                <button class="import-trigger" aria-haspopup="dialog" @click="dialog.showModal()"
                    >上传底图</button
                >
            </div>

            <!-- 缩略图只展示线稿，不改变正在画的颜色 -->
            <dialog ref="album" class="album" aria-label="我的画纸">
                <header><h2>我的画纸</h2><button @click="album.close()">关闭</button></header>
                <div class="papers">
                    <button
                        v-for="option in options"
                        :key="option.id"
                        :aria-pressed="selected === option.id"
                        @click="sheetAction.select(option.id)"
                    >
                        <svg
                            v-if="option.regions"
                            :viewBox="['0 0', option.width, option.height].join(' ')"
                            aria-hidden="true"
                        >
                            <path
                                v-for="([, path], i) in option.regions"
                                :key="i"
                                :d="path"
                                :fill="paper"
                                :stroke="option.colors ? 'none' : '#284746'"
                                stroke-width="2"
                            />
                            <path v-if="option.ink" :d="option.ink" fill="#284746" />
                            <path
                                v-if="option.detail"
                                :d="option.detail"
                                stroke="#284746"
                                fill="none"
                                stroke-width="2"
                            />
                        </svg>
                        <i v-else>＋</i>{{ option.name }}
                    </button>
                </div>
            </dialog>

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
                        :pixel="pixel && !sheet.colors"
                /></KeepAlive>
                <div v-show="!sheet" class="drawing-board" :class="{ mirror }"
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
                <button v-if="sheet && !sheet.colors" :aria-pressed="pixel" @click="pixel = !pixel"
                    >像素轮廓</button
                >
                <button v-if="!sheet" :aria-pressed="mirror" @click="mirror = !mirror"
                    >对称画{{ mirror ? '开' : '关' }}</button
                >
                <span v-else-if="!reference" class="progress"
                    >{{ coloring?.painted || 0 }} / {{ sheet.regions.length }}</span
                >
                <button v-if="selected === 'upload'" @click="reference = !reference">{{
                    reference ? '返回填色' : '看量化色稿'
                }}</button>
                <button
                    :disabled="reference || !(sheet ? coloring?.history.length : undoCount)"
                    @click="sheet ? coloring.undo() : paintAction.undo()"
                    >撤销</button
                >
                <button class="save" @click="paintAction.save">{{
                    reference ? '保存色稿' : '保存图片'
                }}</button>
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
                    :style="{ '--paint': tint }"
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
                    :style="{ '--paint': tint }"
                    @click="color = tint"
                ></button>
            </div>
            <!-- 笔尖随当前颜色更新 -->
            <div class="brush-card" aria-hidden="true" :style="{ '--paint': color }">
                <svg viewBox="0 0 64 64">
                    <path fill="#b7674d" d="M24 35Q51 -2 60 4Q68 10 31 41Z" />
                    <path fill="#f4b665" d="M24 35Q51 -2 60 4L28 38Z" />
                    <path fill="#879aae" d="M12 38l16 -13 11 11-14 16z" />
                    <path fill="#dbe4e4" d="M12 38l16 -13 5 5-15 14z" />
                    <path
                        fill="var(--paint)"
                        stroke="#75484a"
                        stroke-width="1.4"
                        d="M26 44Q27 63 1 59Q9 56 9 46Q15 29 26 44Z"
                    />
                </svg>
                <div
                    ><small>我的画笔</small><strong>{{ brushName }}</strong></div
                >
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
    import { pixelOutline } from '@/utils/pixelOutline';
    import { gallerySheets } from '@/config/gallerySheets';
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
        ['橘橙', '#f48a3c'],
        ['浅蓝', '#8ad6ed'],
        ['紫罗兰', '#995eb1'],
        ['栗棕', '#9f6246'],
        ['橡皮', paper]
    ];
    const papers = [...gallerySheets(), ...coloringSheets()];
    const pixelPapers = [...gallerySheets(pixelOutline), ...coloringSheets(pixelOutline)];
    const history = [];
    const blank = { id: 'blank', name: '空白画纸' };
    const album = ref(null);
    const mirror = ref(false);
    const pixel = ref(false);
    const selected = ref(papers[0].id);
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
        ...(pixel.value ? pixelPapers : papers),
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
        if (!sheet.value)
            return mirror.value ? '画左边，右边也会跟着画！' : '选个颜色，在格子上自由画。';
        if (coloring.value?.painted === sheet.value.regions.length)
            return '涂满啦！把作品保存下来吧。';
        return sheet.value.prompt || '选个颜色，点一块涂上吧！';
    });
    onMounted(() => {
        ctx = board.value.getContext('2d');
        ctx.fillStyle = paper;
        ctx.fillRect(0, 0, 32, 20);
    });
    onBeforeUnmount(() => task?.abort());

    const sheetAction = {
        step(offset) {
            const size = options.value.length;
            const index = options.value.findIndex((item) => item.id === selected.value);
            sheetAction.select(options.value[(index + offset + size) % size].id);
        },

        select(id) {
            album.value.close();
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
                paintAction.dot(
                    Math.round(last[0] + ((x - last[0]) * i) / steps),
                    Math.round(last[1] + ((y - last[1]) * i) / steps)
                );
            last = [x, y];
        },
        dot(x, y) {
            ctx.fillRect(x, y, 1, 1);
            if (mirror.value) ctx.fillRect(31 - x, y, 1, 1);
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
                paintAction.dot(keyX, keyY);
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
    .school.activity.painting {
        --ink: #513b5b;
        --tint: #fce5dc;
        --wash: #ebe4fc;
        --accent: #915192;
        --side: clamp(206px, 20%, 260px);
        :deep(.sheet) {
            grid-template-rows: auto minmax(0, 1fr);
        }
        :deep(.lesson-heading) {
            justify-self: stretch;
            &::after {
                content: '';
                margin-left: auto;
                width: 124px;
                height: 29px;
                border-radius: 15px;
                background: linear-gradient(
                    112deg,
                    #f58a7b 19%,
                    transparent 19% 21%,
                    #f9c959 21% 39%,
                    transparent 39% 41%,
                    #7abe73 41% 59%,
                    transparent 59% 61%,
                    #69c3db 61% 79%,
                    transparent 79% 81%,
                    #bd9aee 81%
                );
                transform: rotate(-3deg);
                @media (max-width: 550px), (max-height: 480px) {
                    display: none;
                }
            }
        }
        :deep(.lesson-main) {
            display: grid;
            grid-template-rows: auto minmax(0, 1fr) auto;
            gap: var(--gap);
        }
        :deep(.lesson-side) {
            padding: clamp(8px, 1vw, 16px);
        }
        .drawing-actions .save {
            background: var(--accent);
            color: white;
        }
        @media (max-width: 760px) and (min-height: 521px),
            (max-width: 480px),
            (orientation: portrait) and (max-width: 1200px) {
            :deep(.lesson-spread) {
                grid-template-columns: minmax(0, 1fr);
                grid-template-rows: minmax(0, 1fr) auto;
            }
        }
        @media (max-height: 520px) and (orientation: landscape) {
            --side: 166px;
            :deep(.lesson-side) {
                padding: 5px;
            }
        }
    }
    .painting.activity .sheet-picker {
        display: flex;
        gap: 8px;
        align-items: center;
        button {
            font-family: var(--type);
            padding-inline: 10px;
        }
        .browse {
            font-weight: 700;
        }
        .pages {
            display: flex;
            align-items: center;
            gap: 10px;
            strong {
                font: 800 clamp(16px, 1.7vw, 24px)/1 var(--type);
            }
            button {
                font: 700 24px/1 monospace;
            }
        }
        .blank {
            margin-left: auto;
        }
    }
    .album {
        margin: auto;
        width: min(840px, 98%, 105dvh);
        max-height: calc(100dvh - 12px);
        padding: 14px;
        background: #fff3ed;
        border-radius: var(--curve);
        color: #244239;
        border: 2px solid white;
        &::backdrop {
            background: #142b2799;
        }
        header {
            display: flex;
            align-items: center;
            justify-content: space-between;
            margin-bottom: 12px;
            h2 {
                font: 400 26px/1 var(--type);
            }
        }
        .papers {
            display: grid;
            grid-template-columns: repeat(3, minmax(0, 1fr));
            gap: 10px;
            button {
                display: grid;
                place-items: center;
                gap: 5px;
                padding: 6px;
                font: 700 17px/1.3 var(--type);
            }
            svg,
            i {
                display: grid;
                place-items: center;
                width: 100%;
                aspect-ratio: 1.6;
                max-height: min(21dvh, 138px);
                background: #fffbea;
                border-radius: 9px;
                font-size: 34px;
                color: #357677;
            }
            &:has(button:nth-child(10)) {
                grid-template-columns: repeat(5, minmax(0, 1fr));
            }
        }
        @media (max-width: 640px), (max-height: 670px) {
            padding: 8px;
            .papers,
            .papers:has(button:nth-child(10)) {
                grid-template-columns: repeat(3, 1fr);
                gap: 5px;
                button {
                    font-size: 14px;
                    padding: 3px;
                }
            }
        }
        @media (max-height: 670px) and (min-width: 481px) {
            width: min(98%, 227dvh);
            .papers,
            .papers:has(button:nth-child(10)) {
                grid-template-columns: repeat(5, minmax(0, 1fr));
                button {
                    min-width: 0;
                }
                svg,
                i {
                    max-height: 24dvh;
                }
            }
        }
    }
    .drawing-stage {
        width: 100%;
        min-height: 0;
        container-type: size;
        display: grid;
        place-items: center;
        grid-template: minmax(0, 1fr) / minmax(0, 1fr);
        padding: 4px;
        background: linear-gradient(145deg, #f8eee5, #f3e4dc);
        border-radius: 16px;
        box-shadow: inset 0 2px 7px #986e4925;
        :deep(.coloring-sheet) {
            box-shadow: 0 2px 8px #784f391f;
            border-radius: 6px;
        }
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
            font-family: var(--type);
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
    .painting.activity .source-palette {
        display: grid;
        grid-template-columns: repeat(4, minmax(0, 1fr));
        gap: 5px;
        button {
            padding: 0;
            background: var(--paint);
            &:hover {
                background: var(--paint);
            }
            &[aria-pressed='true'] {
                outline: 3px solid var(--accent);
                background: var(--paint);
            }
        }
    }
    .import-sheet {
        margin: auto;
        width: min(340px, calc(100% - 20px));
        max-height: calc(100dvh - 12px);
        padding: clamp(8px, 2vh, 20px);
        border: 2px solid white;
        border-radius: var(--curve);
        box-shadow: 4px 4px #6b405122;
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
        .progress {
            font: 700 15px/1 monospace;
            white-space: nowrap;
        }
        .guide-text {
            flex: 1;
            font-size: clamp(13px, 1.1vw, 17px);
            margin-right: auto;
            font-weight: 700;
        }
    }
    .painting.activity .palette {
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
            min-height: clamp(39px, 8.2vh, 76px);
            i {
                flex: none;
                border-radius: 45% 55% 52% 48%;
                background:
                    radial-gradient(ellipse at 33% 23%, #ffffffa0, transparent 40%), var(--paint);
                box-shadow:
                    inset 0 -3px 3px #65362d1a,
                    0 1px 2px #6b4b4322;
            }
            &[aria-pressed='true'] {
                color: var(--ink);
                background: white;
                box-shadow: 0 0 0 2px var(--accent);
            }
        }
        @media (max-width: 760px) and (min-height: 521px),
            (max-width: 480px),
            (orientation: portrait) and (max-width: 1200px) {
            grid-template-columns: repeat(4, minmax(0, 1fr));
            gap: 4px;
        }
    }
    .brush-card {
        display: none;
        @media (min-width: 901px) and (min-height: 620px) and (orientation: landscape) {
            display: grid;
            grid-template-columns: 58px 1fr;
            align-items: center;
            gap: 12px;
            margin-top: 20px;
            background: #f8e4ee;
            border-radius: 18px;
            padding: 12px;
            svg {
                width: 58px;
            }
            strong {
                display: block;
                font-size: 18px;
            }
        }
    }
    @media (max-width: 850px), (max-height: 560px) {
        .painting.activity .sheet-picker {
            gap: 5px;
            .blank {
                display: none;
            }
            .import-trigger {
                margin-left: auto;
            }
            .pages {
                gap: 5px;
            }
            button {
                font-size: 14px;
                padding: 3px 6px;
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
    .painting.activity {
        .palette button {
            font-size: 14px;
            i {
                width: clamp(24px, 3vw, 42px);
                height: clamp(24px, 3vw, 42px);
                border: 1px solid #76413e20;
            }
        }
        @media (min-width: 660px) and (max-width: 1200px) and (orientation: portrait) {
            .palette,
            .source-palette {
                grid-template-columns: repeat(6, minmax(0, 1fr));
                gap: 8px;
            }
            .palette button {
                font-size: 16px;
                i {
                    width: 34px;
                    height: 34px;
                }
            }
            .drawing-actions .guide-text {
                display: block;
            }
        }
        @media (max-width: 650px), (max-height: 520px) {
            :deep(.sheet) {
                padding-inline: 5px;
            }
            :deep(.lesson-main) {
                padding: 6px;
                gap: 6px;
            }
            :deep(.lesson-side) {
                padding: 5px;
            }
            :deep(button) {
                min-height: 34px;
            }
            .palette {
                gap: 4px;
                button {
                    min-height: 34px;
                    padding: 2px;
                    font-size: 12px;
                    gap: 3px;
                    i {
                        width: 18px;
                        height: 18px;
                    }
                }
            }
            .sheet-picker {
                justify-content: space-between;
                .pages {
                    gap: 3px;
                    strong {
                        font-size: 14px;
                    }
                }
                .import-trigger {
                    margin-left: 0;
                }
                button {
                    font-size: 13px;
                    padding: 2px 4px;
                }
            }
            .drawing-actions {
                gap: 5px;
                .progress {
                    margin-right: auto;
                }
                button {
                    font-size: 13px;
                    padding: 3px 5px;
                }
            }
        }
        @media (max-width: 640px) and (min-height: 720px) and (orientation: portrait) {
            .drawing-actions .guide-text {
                display: block;
                flex: 0 0 100%;
                text-align: center;
                padding: 6px;
                background: #fff8db;
            }
            .palette button {
                min-height: 46px;
                font-size: 14px;
            }
        }
        @media (max-width: 500px) and (min-height: 770px) {
            .palette {
                grid-template-columns: repeat(3, minmax(0, 1fr));
                gap: 7px;
                button {
                    min-height: 6vh;
                    font-size: 16px;
                    gap: 6px;
                    i {
                        width: 28px;
                        height: 28px;
                    }
                }
            }
            .sheet-picker button,
            .drawing-actions button {
                min-height: 44px;
            }
        }
        @media (max-height: 520px) and (orientation: landscape) {
            .palette button {
                min-height: 29px;
            }
            .palette-heading {
                flex-wrap: wrap;
                margin-bottom: 3px;
                button {
                    min-height: 27px;
                    padding-block: 1px;
                }
            }
        }
    }
    .drawing-board {
        &.mirror::before {
            content: '';
            position: absolute;
            left: 50%;
            top: 0;
            bottom: 0;
            border-left: 2px dashed #2f584f99;
            pointer-events: none;
        }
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
