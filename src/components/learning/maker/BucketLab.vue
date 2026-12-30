<template>
    <!-- 筒车从上方逐拍对齐，轮盘停下后仍可直接修改水斗 -->
    <div v-if="kind === 'noria'" class="mill">
        <div class="wheel" :style="{ '--spin': ((frame?.tick || 0) * 360) / v.length + 'deg' }">
            <svg viewBox="0 0 240 240" aria-hidden="true">
                <circle
                    cx="120"
                    cy="120"
                    r="94"
                    fill="#ffffff45"
                    stroke="#98502f"
                    stroke-width="15"
                />
                <path
                    v-for="(_, i) in v"
                    :key="i"
                    :transform="'rotate(' + (i * 360) / v.length + ' 120 120)'"
                    d="M120 120V20"
                    stroke="#b7753a"
                    stroke-width="10"
                />
                <circle cx="120" cy="120" r="25" stroke="#844726" stroke-width="4" fill="#ffc256" />
                <text x="120" y="131" text-anchor="middle" fill="#65391f" font-size="34">↻</text>
            </svg>
            <button
                v-for="(on, i) in v"
                :key="i"
                class="spot"
                :class="{ here: frame?.bucket === i }"
                :aria-label="i + 1 + '号水斗'"
                :aria-pressed="!!on"
                :style="{ '--turn': (i * 360) / v.length + 'deg' }"
                :data-action="i"
                :disabled="state.won"
                @click="emit('act', i)"
                >{{ i + 1 }}{{ on ? '✓' : '+' }}</button
            >
        </div>
        <div class="order">
            <b>送水单</b>
            <div class="beats"
                ><span
                    v-for="(item, i) in data.plan"
                    :key="i"
                    :class="{ here: frame?.tick === i, wrong: frame?.tick === i && frame.error }"
                    >{{ item === '1' ? '水' : '空' }}</span
                ></div
            >
            <small>第 1 拍看顶部<br />再看左侧</small>
            <strong>已送 {{ frame?.total || 0 }} 杯</strong>
        </div>
    </div>

    <!-- 把储水桶与逐日收支放在一起，明确先收水再浇花 -->
    <div v-else class="yard">
        <svg viewBox="0 0 430 150" aria-hidden="true">
            <g transform="translate(14 0)">
                <path
                    d="M14 12L23 136H121L130 12Z"
                    fill="#f9f7df"
                    stroke="#33617b"
                    stroke-width="5"
                />
                <rect
                    x="26"
                    :y="132 - (111 * stored) / data.cap"
                    width="92"
                    :height="(111 * stored) / data.cap"
                    fill="#52c6e9"
                />
                <path
                    v-for="i in data.cap"
                    :key="i"
                    :d="'M27 ' + (132 - (i * 111) / data.cap) + 'h14'"
                    stroke="#295976"
                    stroke-width="3"
                />
                <text x="74" y="93" text-anchor="middle" fill="#184467" font-size="30">
                    {{ stored }}/{{ data.cap }}
                </text>
            </g>
            <g
                v-for="i in 3"
                :key="i"
                :transform="'translate(' + (153 + i * 69) + ' ' + (i === 2 ? 47 : 66) + ')'"
            >
                <path
                    d="M0 0V58M0 52Q-26 48 -24 28Q-4 30 0 52M1 44Q28 39 24 21Q5 20 1 44"
                    fill="#51b875"
                    stroke="#367f50"
                    stroke-width="4"
                />
                <g :class="{ wilt: frame?.error }">
                    <circle
                        v-for="n in 6"
                        :key="n"
                        :transform="'rotate(' + n * 60 + ')'"
                        cy="-18"
                        r="13"
                        :fill="['', '#ff8b70', '#f179ad', '#ffb63a'][i]"
                    />
                    <circle r="16" fill="#fff1a8" />
                    <path
                        d="M-6 -3v3M6 -3v3M-5 6Q0 10 5 6"
                        stroke="#714523"
                        stroke-width="3"
                        stroke-linecap="round"
                        fill="none"
                    />
                </g>
            </g>
            <path d="M162 149Q208 94 260 116Q323 81 430 141V150" fill="#76ba60" />
        </svg>
        <div class="days">
            <div class="labels"
                ><span>天数</span><span>收雨</span><span>浇花</span><span>补水</span></div
            >
            <button
                v-for="(rain, i) in data.rain"
                :key="i"
                class="spot"
                :class="{ here: frame?.day === i }"
                :disabled="state.won"
                :aria-pressed="!!v[i]"
                :data-action="i"
                @click="emit('act', i)"
            >
                <b>{{ i + 1 }}</b
                ><span>+{{ rain }}</span
                ><span>−{{ data.need[i] }}</span
                ><strong>{{ v[i] ? '+2' : '＋' }}</strong>
            </button>
        </div>
    </div>
</template>
<script setup>
    import { computed } from 'vue';

    const props = defineProps({
        kind: String,
        data: Object,
        state: Object,
        frame: Object,
        cursor: Number
    });
    const emit = defineEmits(['act']);
    const v = computed(() => props.state.values);
    const stored = computed(() => props.frame?.stored ?? props.data.water);
</script>
<style scoped lang="scss">
    .mill {
        width: 100%;
        height: 100%;
        display: flex;
        gap: 4cqw;
        align-items: center;
        justify-content: center;
        .wheel {
            width: min(55cqw, 87cqh);
            aspect-ratio: 1;
            position: relative;
            transform: rotate(var(--spin));
            .spot {
                position: absolute;
                display: grid;
                place-items: center;
                left: 38%;
                top: 38%;
                width: 24%;
                height: 24%;
                padding: 0;
                font-size: clamp(11px, min(4cqw, 9cqh), 21px);
                border-radius: 40%;
                border: 2px dashed #94532b;
                background: #fff4cc;
                color: #65351a;
                transform: rotate(var(--turn)) translateY(-162%)
                    rotate(calc(0deg - var(--turn) - var(--spin)));
                &[aria-pressed='true'] {
                    background: #197db5;
                    color: white;
                    border: 2px solid #d4fcff;
                }
                &.here {
                    outline: 3px solid #e86722;
                }
            }
            @media (prefers-reduced-motion: no-preference) {
                &,
                .spot {
                    transition: transform 0.33s;
                }
            }
        }
        .order {
            width: 34%;
            display: grid;
            gap: 3cqh;
            text-align: center;
            background: #ffffffe0;
            padding: 3cqh 1.5cqw;
            border-radius: 12px;
            .beats {
                display: grid;
                grid-template-columns: repeat(4, minmax(0, 1fr));
                gap: 2px;
                span {
                    font-size: clamp(12px, 3cqw, 17px);
                    background: #d7f3fa;
                    border-radius: 5px;
                    padding: 3px 0;
                    &.here {
                        background: #ffe57d;
                    }
                    &.wrong {
                        background: #ffc6a0;
                    }
                }
            }
            @container (max-height:200px) {
                small {
                    display: none;
                }
                gap: 3px;
                padding: 3px;
            }
        }
    }
    .yard {
        width: 94%;
        height: 96%;
        display: grid;
        grid-template: minmax(0, 1fr) minmax(86px, 43%) / minmax(0, 1fr);
        gap: 3px;
        .wilt {
            transform: rotate(32deg) translate(9px, 8px);
        }
        .days {
            display: flex;
            width: 100%;
            gap: 1cqw;
            justify-content: center;
            .labels,
            .spot {
                display: grid;
                grid-template-rows: repeat(4, minmax(0, 1fr));
                align-items: center;
                text-align: center;
                line-height: 1;
                font-size: clamp(12px, min(3.3cqw, 6cqh), 19px);
            }
            .spot {
                flex: 1;
                max-width: 20cqw;
                padding: 2px;
                border: 2px solid transparent;
                border-radius: 10px;
                background: #fffdf2;
                color: #134968;
                strong {
                    background: #ddf2f6;
                    border-radius: 6px;
                    color: #166a86;
                    padding: 2px;
                }
                &[aria-pressed='true'] {
                    background: #fff4ba;
                    color: #543212;
                    strong {
                        background: #227663;
                        color: #fff;
                    }
                }
                &.here {
                    border-color: #ea792c;
                }
            }
        }
        @container (max-height:205px) and (min-width:400px) {
            grid-template: minmax(0, 1fr) / 32% minmax(0, 1fr);
            align-items: center;
            .days {
                height: 98%;
            }
        }
    }
</style>
