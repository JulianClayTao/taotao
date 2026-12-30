<template>
    <!-- 两个方向将目标画成虚线，实心方块随底座变化 -->
    <div class="builder">
        <div class="views">
            <div v-for="(bars, face) in profile" :key="face" class="face">
                <b>{{ face === 'front' ? '正面 · 左到右' : '右面 · 前到后' }}</b>
                <div class="columns">
                    <div v-for="(h, i) in bars" :key="i">
                        <span
                            v-for="k in [3, 2, 1]"
                            :key="k"
                            :class="{
                                filled: h >= k,
                                goal: showGoal && data[face][i] >= k,
                                extra: showGoal && h >= k && data[face][i] < k
                            }"
                        />
                        <small
                            >{{ h
                            }}<template v-if="showGoal"> / {{ data[face][i] }}</template></small
                        >
                    </div>
                </div>
            </div>
        </div>

        <!-- 等角图与平面按钮按行列一一对应，背面矮柱被挡时仍可编辑 -->
        <div class="model">
            <svg viewBox="0 0 288 265" role="img" :aria-label="'共用了' + count + '块积木'">
                <g :transform="n === 2 ? 'translate(0 20)' : ''">
                    <g v-for="(h, i) in state.values" :key="i" :transform="buildAction.place(i)">
                        <path
                            d="M-45 0L0 -22L45 0L0 22Z"
                            fill="#fafaff"
                            stroke="#b9afd4"
                            stroke-width="2"
                        />
                        <g
                            v-for="k in h"
                            :key="k"
                            :transform="'translate(0 ' + -36 * k + ')'"
                            stroke="#493b72"
                            stroke-width="2"
                            stroke-linejoin="round"
                        >
                            <path d="M-45 0V36L0 58V22Z" :fill="colors[k - 1][0]" />
                            <path d="M45 0V36L0 58V22Z" :fill="colors[k - 1][1]" />
                            <path d="M-45 0L0 -22L45 0L0 22Z" :fill="colors[k - 1][2]" />
                            <path
                                d="M-33 0L0 -16L17 -8"
                                fill="none"
                                stroke="white"
                                stroke-width="3"
                            />
                        </g>
                    </g>
                </g>
                <text x="74" y="236" transform="rotate(26 74 236)">正面</text>
                <text x="192" y="254" transform="rotate(-26 192 254)">右面</text>
            </svg>
        </div>
        <div class="editor">
            <b>后排</b>
            <div class="foundation" :style="{ '--n': n }">
                <button
                    v-for="(h, i) in state.values"
                    :key="i"
                    class="spot"
                    :data-action="i"
                    :aria-label="
                        '前起第 ' +
                        (n - Math.floor(i / n)) +
                        ' 排第 ' +
                        ((i % n) + 1) +
                        ' 列 ' +
                        h +
                        ' 层'
                    "
                    :disabled="state.won"
                    :style="{ background: h ? colors[h - 1][2] : '#fff' }"
                    @click="emit('act', i)"
                    >{{ h || '+' }}</button
                >
            </div>
            <b>前排 · 共 {{ count }} 块</b>
        </div>
    </div>
</template>
<script setup>
    import { computed } from 'vue';

    import { elevations } from '@/utils/learning/maker/studio';

    const props = defineProps({
        state: Object,
        data: Object,
        kind: String,
        frame: Object,
        cursor: Number
    });
    const colors = [
        ['#68b6c9', '#367ca9', '#9ae7e5'],
        ['#f09848', '#d85e43', '#ffde8d'],
        ['#a787ef', '#7958c1', '#dfc3ff']
    ];
    const n = props.data.front.length;
    const emit = defineEmits(['act']);
    const showGoal = computed(() => !props.state.free || !!props.state.blueprint);
    const profile = computed(() => elevations(props.state.values, n));
    const count = computed(() => props.state.values.reduce((sum, h) => sum + h, 0));
    const buildAction = {
        place(i) {
            const row = Math.floor(i / n);
            const col = i % n;
            return 'translate(' + (144 + (col - row) * 45) + ' ' + (134 + (col + row) * 22) + ')';
        }
    };
</script>
<style lang="scss" scoped>
    .builder {
        display: grid;
        width: 100%;
        height: 100%;
        grid-template: minmax(0, 39fr) minmax(0, 61fr) / 54% 46%;
        font-size: clamp(12px, 3cqw, 16px);
        text-align: center;
        .views {
            grid-column: 1/-1;
            display: flex;
            gap: 2cqw;
            padding: 1cqh 3cqw;
            .face {
                background: #fff9;
                border-radius: 10px;
                flex: 1;
                display: flex;
                flex-direction: column;
                line-height: 1.35;
                .columns {
                    flex: 1;
                    display: flex;
                    justify-content: center;
                    min-height: 0;
                    gap: 3px;
                    div {
                        width: 27%;
                        display: grid;
                        grid-template-rows: repeat(3, 1fr) auto;
                        gap: 2px;
                        span {
                            border-radius: 3px;
                            background: #e5e1f5;
                            &.goal {
                                border: 1.5px dashed #554483;
                            }
                            &.filled {
                                background: #41b3b0;
                                border: 1px solid #227a80;
                            }
                            &.extra {
                                background: #f79359;
                                border: 1px solid #994413;
                            }
                        }
                        small {
                            font-size: 12px;
                            font-weight: 700;
                            white-space: nowrap;
                        }
                    }
                }
            }
        }
        .model {
            min-height: 0;
            padding: 1cqh;
            text {
                fill: #51477b;
                font-size: 18px;
                font-weight: 700;
            }
        }
        .editor {
            min-height: 0;
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: center;
            line-height: 1.35;
            gap: 1cqh;
            .foundation {
                width: min(93%, 48cqh);
                display: grid;
                grid-template-columns: repeat(var(--n), 1fr);
                grid-template-rows: repeat(var(--n), minmax(0, 1fr));
                min-height: 0;
                aspect-ratio: 1;
                gap: 3px;
                button.spot {
                    min-height: 0;
                    padding: 0;
                    font-size: clamp(15px, 4cqw, 22px);
                    border: 1px solid #8b78b0;
                    color: #402957;
                    box-shadow: 0 2px #76619a66;
                    line-height: 1;
                }
            }
        }
        @container (max-height:235px) {
            grid-template: minmax(0, 1fr) / 30% 36% 34%;
            font-size: 12px;
            .views {
                grid-column: auto;
                flex-direction: column;
                gap: 1cqh;
                padding: 1cqh 1cqw;
                .face {
                    min-height: 0;
                    line-height: 1.05;
                    .columns div {
                        width: 30%;
                        small {
                            font-size: 10px;
                        }
                    }
                }
            }
            .editor .foundation {
                width: min(94%, 76cqh);
            }
        }
    }
</style>
