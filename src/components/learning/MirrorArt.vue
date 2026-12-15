<template>
    <div class="game mirror">
        <!-- 上色区与样图隔着虚线，指向时标出成对的格子 -->
        <div class="scene">
            <strong>{{ puzzle.name }} · {{ horizontal ? '补下面' : '补右边' }}</strong>
            <div
                class="paper"
                :class="{ horizontal }"
                :style="{ '--w': width, '--h': puzzle.rows.length }"
            >
                <div class="tiles sample" role="img" :aria-label="sampleLabel">
                    <div
                        v-for="(ink, i) in sample"
                        :key="i"
                        :data-ink="ink"
                        :class="{ partner: partner === i || hintPartner === i }"
                    ></div>
                </div>
                <div
                    class="tiles drawing"
                    @pointerdown="paintAction.begin"
                    @pointermove="paintAction.move"
                    @pointerup="paintAction.end"
                    @pointercancel="paintAction.end"
                    @lostpointercapture="paintAction.end"
                    @pointerleave="partner = -1"
                >
                    <button
                        v-for="(ink, i) in drawing"
                        :key="i"
                        :data-index="i"
                        :data-ink="ink"
                        :class="{ hinted: hint === i }"
                        :aria-label="paintAction.label(i, ink)"
                        @focus="paintAction.pair(i)"
                        @blur="partner = -1"
                        @click="paintAction.click($event, i)"
                    ></button>
                </div>
            </div>
        </div>

        <!-- 画错时可擦除，提示只指出一对需要比较的格子 -->
        <div class="controls">
            <button
                v-for="n in tier + 1"
                :key="n"
                class="paint"
                :data-ink="n"
                :aria-label="names[n]"
                :aria-pressed="color === n"
                @click="color = n"
                >{{ color === n ? '✓' : '' }}</button
            >
            <button :aria-pressed="color === 0" @click="color = 0">橡皮</button>
            <button @click="paintAction.help">提示</button>
        </div>
    </div>
</template>
<script setup>
    import { ref, computed } from 'vue';

    import { mirrorIndex } from '@/utils/learning/playground';

    const props = defineProps({
        puzzle: { type: Object, required: true },
        tier: { type: Number, required: true }
    });
    const names = ['空白', '红色', '蓝色', '黄色'];
    const horizontal = props.tier === 2;
    const sample = props.puzzle.rows.join('');
    const answer = [...sample].map((_, i) =>
        Number(sample[mirrorIndex(props.puzzle.rows, horizontal, i)])
    );
    const width = props.puzzle.rows[0].length;
    const sampleLabel = props.puzzle.rows
        .map((row, i) => '第' + (i + 1) + '行，' + [...row].map((ink) => names[ink]).join('，'))
        .join('。');
    const drawing = ref(answer.map(() => 0));
    const color = ref(1);
    const hint = ref(-1);
    const partner = ref(-1);
    let pointer = null;
    const emit = defineEmits(['notice', 'finish']);
    const hintPartner = computed(() =>
        hint.value < 0 ? -1 : mirrorIndex(props.puzzle.rows, horizontal, hint.value)
    );

    const paintAction = {
        label(i, ink) {
            return (
                '第' +
                (Math.floor(i / width) + 1) +
                '行，第' +
                ((i % width) + 1) +
                '列，' +
                names[ink]
            );
        },

        pair(i) {
            partner.value = mirrorIndex(props.puzzle.rows, horizontal, i);
        },

        begin(event) {
            if (event.button !== 0 || !event.isPrimary) return;
            event.currentTarget.setPointerCapture(event.pointerId);
            pointer = event.pointerId;
            paintAction.move(event);
        },

        move(event) {
            const button = document.elementFromPoint(event.clientX, event.clientY);
            if (!button?.hasAttribute('data-index') || !event.currentTarget.contains(button))
                return;
            const i = Number(button.dataset.index);
            paintAction.pair(i);
            if (pointer === event.pointerId) paintAction.fill(i);
        },

        end(event) {
            if (pointer === event.pointerId) pointer = null;
        },

        click(event, i) {
            // 触控和鼠标按下时已经上色，保留键盘与辅助技术的点击。
            if (event.detail === 0) paintAction.fill(i);
        },

        fill(i) {
            if (drawing.value[i] === color.value) return;
            drawing.value[i] = color.value;
            hint.value = -1;
            if (drawing.value.every((ink, index) => ink === answer[index])) emit('finish');
            else emit('notice', '');
        },

        help() {
            const i = drawing.value.findIndex((ink, index) => ink !== answer[index]);
            if (i < 0) return;
            hint.value = i;
            const text = answer[i] ? '涂成' + names[answer[i]] : '用橡皮擦干净';
            emit('notice', '看看圈起来的格子，和它的伙伴比一比。这里要' + text + '。');
        }
    };
</script>
<style scoped lang="scss">
    .game.mirror {
        [data-ink='1'] {
            --paint: #ed536a;
        }
        [data-ink='2'] {
            --paint: #3889da;
        }
        [data-ink='3'] {
            --paint: #ffbd2d;
        }
        .scene {
            background:
                radial-gradient(#c4b6da 1px, transparent 1px) 0 0 / 16px 16px,
                #f2edfe;
            strong {
                position: absolute;
                top: 2%;
                font-size: clamp(13px, 4.7cqh, 22px);
                color: var(--accent);
            }
        }
        .paper {
            --tile: min(44cqw / var(--w), 76cqh / var(--h));
            --seam: 2px dashed #8052ae;
            position: relative;
            top: 4%;
            display: flex;
            background: #fffefa;
            box-shadow:
                0 5px 0 #d7c9ed,
                0 8px 18px #6a589435;
            border-radius: 14px;
            padding: min(2cqw, 2cqh);
            .tiles {
                display: grid;
                grid-template-columns: repeat(var(--w), var(--tile));
                grid-auto-rows: var(--tile);
                padding: 3px;
                > * {
                    min-height: 0;
                    min-width: 0;
                    margin: 2%;
                    border-radius: 15%;
                    padding: 0;
                    box-shadow: inset 0 -3px #471d640f;
                    background: var(--paint, #ede9f4);
                    border: 1px solid #57348216;
                    &.partner,
                    &.hinted {
                        outline: 3px solid #3b235f;
                        outline-offset: -3px;
                        box-shadow: inset 0 0 0 5px #fff;
                    }
                }
                &.drawing {
                    touch-action: none;
                    border-left: var(--seam);
                    cursor: crosshair;
                    button {
                        cursor: crosshair;
                        &[data-ink='0'] {
                            background: radial-gradient(circle, #beacce 11%, #fffefa 12%);
                            border-color: #d2c4e1;
                        }
                        &:is(:hover, :focus-visible) {
                            &:not([data-ink='0']) {
                                background: var(--paint);
                            }
                            outline: 2px solid var(--accent);
                            outline-offset: -2px;
                        }
                        &:active {
                            transform: none;
                        }
                    }
                }
            }
            &.horizontal {
                flex-direction: column;
                --tile: min(89cqw / var(--w), 37cqh / var(--h));
                .tiles.drawing {
                    border-left: 0;
                    border-top: var(--seam);
                }
            }
        }
        .controls button.paint[data-ink] {
            border-radius: 50%;
            background: var(--paint);
            width: var(--tap);
            height: var(--tap);
            &:is(:hover, :focus-visible, [aria-pressed='true']) {
                background: var(--paint);
                color: white;
            }
            font: bold 22px/1 system-ui;
            color: white;
            text-shadow: 0 1px 3px #5c313f;
            &[aria-pressed='true'] {
                box-shadow:
                    0 0 0 3px var(--ink),
                    inset 0 0 0 3px white;
            }
        }
    }
</style>
