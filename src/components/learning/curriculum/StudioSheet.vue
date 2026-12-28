<template>
    <!-- 每笔坐标都落在固定画纸内，旋转设备时仍保留形状 -->
    <div class="studio" @keydown="studioAction.shortcut">
        <div class="actions" :class="{ compact: !grid }">
            <button
                v-for="(ink, i) in inks"
                :key="ink"
                :aria-label="'画笔' + names[i]"
                :style="{ '--color': ink }"
                :aria-pressed="color === i && !write"
                :disabled="!!draft"
                @click="
                    write = false;
                    color = i;
                "
                ><span
            /></button>
            <button v-if="grid" @click="show = !show">{{ show ? '隐藏' : '底稿' }}</button>
            <button
                :disabled="!!draft || !record.lines?.length"
                @click="studioAction.undo"
                title="撤销上一笔"
                >撤销</button
            >
            <button
                :disabled="!!draft || !future.length"
                @click="studioAction.redo"
                title="重做上一笔"
                >重做</button
            >
            <button
                :disabled="!record.lines?.length"
                @click="studioAction.save"
                aria-label="导出图片"
                >{{ failed ? '重试' : '导出' }}</button
            >
            <button :disabled="!!draft" @click="write = !write">{{
                write ? '画图' : '写字'
            }}</button>
        </div>
        <textarea
            v-if="write"
            maxlength="360"
            :value="record.note"
            placeholder="我发现……我还想试试……"
            aria-label="我的发现"
            @input="emit('edit', { note: $event.target.value })"
        />
        <div v-else ref="frame" class="paper-frame"
            ><svg
                ref="paper"
                tabindex="0"
                :viewBox="'0 0 600 ' + height"
                :style="{
                    width: 'min(100cqw, ' + 60000 / height + 'cqh)',
                    height: 'min(100cqh, ' + height / 6 + 'cqw)'
                }"
                aria-label="我的画纸"
                @pointerdown="studioAction.start"
                @pointermove="studioAction.draw"
                @pointerup="studioAction.end"
                @pointercancel="studioAction.end"
                @lostpointercapture="studioAction.end"
            >
                <path
                    v-if="grid && show"
                    :d="guides[grid]"
                    :transform="guideTransform"
                    fill="none"
                    stroke="#8eabb4"
                    stroke-dasharray="9 7"
                    stroke-linecap="round"
                    :stroke-width="grid === 'dots' ? 14 : 3"
                />
                <text
                    v-if="!grid && !draft && !record.lines?.length"
                    x="300"
                    :y="height / 2"
                    text-anchor="middle"
                    fill="#627f8a"
                    font-size="22"
                >
                    在这里画一画你的想法
                </text>
                <g stroke-linecap="round" stroke-linejoin="round" stroke-width="6" fill="none">
                    <path
                        v-for="(line, i) in record.lines"
                        :key="i"
                        :stroke="inks[line.color]"
                        :d="line.d"
                    />
                    <path v-if="draft" :stroke="inks[color]" :d="draft" />
                </g>
                <text v-if="record.lines?.length >= 60" x="10" y="26" fill="#8f4319">
                    画纸已满，可撤销上一笔
                </text>
            </svg></div
        >
    </div>
</template>
<script setup>
    import { ref, toRaw, watch, computed } from 'vue';

    import { inks } from '@/config/curriculum/studio';
    import { drawStrokes, downloadPicture } from '@/services/learning/picture';

    const props = defineProps({
        record: { type: Object, required: true },
        grid: String,
        title: String,
        startWriting: Boolean
    });
    const names = ['墨蓝', '红色', '金黄', '绿色', '蓝色', '紫色'];
    const guides = {
        dots: 'M100 92h1 M280 220h1 M500 86h1 M210 52h1 M400 270h1',
        wave: 'M40 160Q110 30 180 160T320 160T460 160T590 160',
        face: 'M400 160A100 100 0 1 1 200 160A100 100 0 1 1 400 160 M240 135h30M330 135h30M245 190Q300 235 355 190',
        flower: 'M300 295V130 M340 100a40 40 0 1 1 -80 0a40 40 0 1 1 80 0M300 230Q180 224 165 168Q260 158 300 230',
        tree: 'M300 290V62M300 186L206 112M300 142L386 74M300 216L424 154M206 112L197 66',
        fish: 'M88 158Q235 0 415 160L505 76V236L415 160Q235 320 88 158Z M160 148h4',
        mirror: 'M300 10V310 M300 153Q100 0 115 115Q125 170 230 163Q72 290 225 265Q278 250 300 153',
        circle: 'M400 160A100 100 0 1 1 200 160A100 100 0 1 1 400 160 M50 40l95 50m-9 -20l9 20h-25',
        pose: 'M326 65a26 26 0 1 1 -52 0a26 26 0 1 1 52 0M300 92L270 181L158 240 M270 181L397 270 M186 86L296 116L405 63',
        comic: 'M200 10V310 M400 10V310',
        grid: 'M200 0V320 M400 0V320 M0 107H600 M0 213H600',
        road: 'M0 90H600 M30 320L300 90L570 320 M0 20L300 90L600 20'
    };
    const frame = ref(null);
    const available = ref(320);
    const locked = ref(0);
    const failed = ref(false);
    const show = ref(true);
    const paper = ref(null);
    const color = ref(0);
    const write = ref(props.startWriting);
    const draft = ref('');
    const future = ref([]);
    let lastEdit;
    let pointer = null;
    const emit = defineEmits(['edit']);
    // 第一笔确定画纸比例，已有笔迹和旧版作品旋转后仍等比显示。
    const height = computed(() => {
        if (props.record.lines?.length) return props.record.height || 320;
        return locked.value || available.value;
    });
    const guideTransform = computed(() => {
        const ratio = height.value / 320;
        if (['grid', 'comic', 'road', 'mirror', 'dots'].includes(props.grid))
            return 'scale(1 ' + ratio + ')';
        const scale = Math.min(ratio, 1.35);
        return 'translate(300 ' + height.value / 2 + ') scale(' + scale + ') translate(-300 -160)';
    });

    // 同一课题也能在作品本编辑。另一块画板修改了笔迹时，旧的重做记录就失效。
    watch(
        () => props.record.lines,
        (lines) => {
            if (toRaw(lines) !== lastEdit) future.value = [];
        }
    );

    watch(frame, (element, previous, onCleanup) => {
        if (!element) return;
        const observer = new ResizeObserver(([entry]) => {
            const { width, height } = entry.contentRect;
            if (!width || !height) return;
            available.value = Math.max(240, Math.min(1000, Math.round((600 * height) / width)));
        });
        observer.observe(element);
        onCleanup(() => observer.disconnect());
    });

    const studioAction = {
        save() {
            try {
                const canvas = drawStrokes(props.record.lines, inks, height.value);
                downloadPicture(canvas, props.title);
                failed.value = false;
            } catch {
                failed.value = true;
            }
        },
        point(event) {
            const screen = paper.value.getScreenCTM();
            const point = new DOMPoint(event.clientX, event.clientY).matrixTransform(
                screen.inverse()
            );
            return (
                Math.max(0, Math.min(600, Math.round(point.x))) +
                ' ' +
                Math.max(0, Math.min(height.value, Math.round(point.y)))
            );
        },
        start(event) {
            if (pointer !== null || event.button !== 0 || props.record.lines?.length >= 60) return;
            paper.value.focus({ preventScroll: true });
            locked.value = height.value;
            pointer = event.pointerId;
            paper.value.setPointerCapture(pointer);
            const start = studioAction.point(event);
            draft.value = 'M' + start + ' L' + start;
        },
        draw(event) {
            if (pointer !== event.pointerId || draft.value.length > 3980) return;
            draft.value += ' L' + studioAction.point(event);
        },
        end(event) {
            if (pointer !== event.pointerId) return;
            pointer = null;
            emit('edit', {
                height: height.value,
                lines: [...(props.record.lines || []), { color: color.value, d: draft.value }]
            });
            draft.value = '';
            locked.value = 0;
        },
        undo() {
            const lines = props.record.lines;
            if (!lines?.length || draft.value) return;
            future.value.push(lines.at(-1));
            lastEdit = lines.slice(0, -1);
            emit('edit', { lines: lastEdit });
        },
        redo() {
            if (!future.value.length || draft.value) return;
            lastEdit = [...(props.record.lines || []), future.value.pop()];
            emit('edit', { lines: lastEdit });
        },
        shortcut(event) {
            if (write.value || event.altKey || !(event.ctrlKey || event.metaKey)) return;
            const key = event.key.toLowerCase();
            if (key !== 'z' && key !== 'y') return;
            event.preventDefault();
            if (key === 'y' || event.shiftKey) studioAction.redo();
            else studioAction.undo();
        }
    };
</script>
<style scoped lang="scss">
    .studio.studio {
        display: grid;
        grid-template: auto minmax(0, 1fr) / minmax(0, 1fr);
        min-height: 0;
        gap: 6px;
        container-type: inline-size;
        .actions {
            display: flex;
            justify-content: center;
            gap: clamp(2px, 0.8cqw, 10px);
            button {
                font: 700 clamp(12px, 3.4cqw, 16px)/1.12 sans-serif;
                white-space: nowrap;
                padding: 5px clamp(5px, 1.4cqw, 14px);
                min-height: 38px;
                &:has(span) {
                    padding: 4px;
                }
                border: 1px solid #cddfe5;
                background: #fff;
                color: #274457;
                border-radius: var(--control-radius);
                cursor: pointer;
                &[aria-pressed='true'] {
                    outline: 2px solid var(--color);
                    background: white;
                }
                span {
                    display: block;
                    border-radius: 100%;
                    width: clamp(12px, 5cqw, 32px);
                    aspect-ratio: 1;
                    background: var(--color);
                }
            }
        }
        // 竖屏把颜色与操作分成两排，避免手指点到相邻画笔。
        @media (min-height: 521px) {
            @container (max-width: 520px) {
                .actions {
                    display: grid;
                    grid-template-columns: repeat(6, minmax(0, 1fr));
                    gap: clamp(3px, 1.2cqw, 6px);
                    button {
                        min-height: clamp(32px, 5dvh, 42px);
                        font-size: clamp(13px, 4cqw, 16px);
                        padding: 4px;
                        span {
                            width: clamp(18px, 6cqw, 26px);
                            margin: auto;
                        }
                        &:last-child {
                            grid-column: span 2;
                        }
                    }
                    &.compact button:nth-child(7) {
                        grid-column: span 2;
                    }
                }
            }
        }
        @media (max-height: 520px) {
            @container (max-width: 520px) {
                .actions {
                    gap: 2px;
                    button {
                        min-width: 0;
                        padding: 3px;
                        min-height: 30px;
                    }
                }
            }
            @container (max-width: 325px) {
                .actions button {
                    font-size: 12px;
                    span {
                        width: 4.5cqw;
                    }
                }
            }
        }
        svg,
        textarea {
            height: 100%;
            width: 100%;
            display: block;
            background: #fffdf7;
            border: 2px solid #bcd5de;
            border-radius: 18px;
            min-width: 0;
            min-height: 0;
        }
        .paper-frame {
            container-type: size;
            display: grid;
            place-items: center;
            min-height: 0;
            min-width: 0;
            background: #e2eff2;
            border-radius: 16px;
            svg {
                border: none;
                box-shadow: 0 1px 4px #20516726;
                touch-action: none;
                cursor: crosshair;
                &:focus-visible {
                    outline: 2px solid #238571;
                    outline-offset: -2px;
                }
                user-select: none;
            }
        }
        textarea {
            resize: none;
            color: #234456;
            font: 500 17px/1.7 sans-serif;
            padding: 14px;
        }
    }
</style>
