<template>
    <!-- 平行光从左上方照向竖窗，虚线标目标阴影下沿 -->
    <svg
        v-if="kind === 'awning'"
        class="shade"
        viewBox="0 0 450 318"
        role="img"
        :aria-label="'伸出' + v[0] + '，抬高' + v[1]"
    >
        <g
            :transform="'translate(45 ' + (sun ? 45 : 154) + ')'"
            stroke="#ed962d"
            stroke-linecap="round"
        >
            <path
                v-for="n in 10"
                :key="n"
                :transform="'rotate(' + 36 * n + ')'"
                d="M0 34v8"
                stroke-width="5"
            />
            <circle r="27" fill="#ffe15b" stroke-width="3" />
            <path
                d="M-10 -4v4M10 -4v4M-5 8Q0 13 5 8"
                stroke="#854019"
                stroke-width="3"
                fill="none"
            />
        </g>
        <rect
            x="243"
            y="24"
            width="166"
            height="254"
            rx="6"
            fill="#fae1be"
            stroke="#89543e"
            stroke-width="4"
        />
        <path d="M232 28L288 4H378L427 28Z" fill="#e78252" stroke="#89543e" stroke-width="4" />
        <rect
            x="263"
            y="103"
            width="120"
            height="168"
            fill="#ffea82"
            stroke="#81523a"
            stroke-width="5"
        />
        <rect x="264" y="103" width="118" :height="blocked * 21" fill="#6185ae" />
        <path
            v-for="i in 7"
            :key="i"
            :d="'M264 ' + (103 + i * 21) + 'h118'"
            stroke="#fffbdd"
            stroke-width="2"
        />
        <path d="M323 102V272" stroke="#fff6df" stroke-width="4" />
        <path
            :d="'M250 ' + (103 + target * 21) + 'H399'"
            stroke="#c53448"
            stroke-dasharray="10 4"
            stroke-width="4"
        />
        <path
            :d="'M' + edge + ' ' + top + 'L263 ' + (top + v[0] * slope * 21) + 'V' + top + 'Z'"
            fill="#547a9a77"
        />
        <path
            :d="
                'M' +
                (edge - lead) +
                ' ' +
                (top - lead * slope * 0.7) +
                'L263 ' +
                (top + v[0] * slope * 21)
            "
            stroke="#e48818"
            stroke-width="3"
            fill="none"
        />
        <path
            :d="'M' + edge + ' ' + top + 'H263'"
            stroke="#874d39"
            stroke-width="10"
            stroke-linecap="round"
        />
        <path
            v-for="i in v[0]"
            :key="i"
            :d="'M' + (263 - i * 30) + ' ' + top + 'h15'"
            stroke="#ffe4ae"
            stroke-width="8"
        />
        <g font-size="19" fill="#55351f" text-anchor="middle">
            <rect x="9" y="210" width="214" height="75" rx="12" fill="#fff9e9" />
            <text x="116" y="239">伸出 {{ v[0] }} · 抬高 {{ v[1] }}</text>
            <text x="116" y="268">{{ sun ? '高' : '低' }}太阳 · 遮 {{ blocked }} 格</text>
            <text x="324" y="69">目标 {{ target }} 格</text>
        </g>
    </svg>

    <!-- 从左右两个街口查看，遮住的楼会变淡 -->
    <div v-else class="street">
        <div class="legend"
            ><span>左 → {{ sight(data.plan, false).length }} 栋</span><b>{{ direction }}</b
            ><span>{{ sight(data.plan, true).length }} 栋 ← 右</span></div
        >
        <div class="town">
            <button
                v-for="(height, i) in v"
                :key="i"
                class="spot"
                :class="{ hidden: frame && !frame.seen.includes(i) }"
                :aria-pressed="state.selected === i"
                :data-action="i"
                :disabled="state.won || (!state.free && data.fixed.includes(i))"
                :aria-label="'第' + (i + 1) + '栋，' + height + '层'"
                @click="emit('act', i)"
            >
                <b
                    >{{ frame?.seen.includes(i) ? '★' : '' }}{{ height }}层{{
                        !frame && !state.free && data.fixed.includes(i) ? '·定' : ''
                    }}</b
                >
                <div
                    class="tower"
                    :style="{ height: (height * 82) / v.length + '%', background: paint[height] }"
                >
                    <i v-for="n in height" :key="n"></i>
                </div>
            </button>
        </div>
    </div>
</template>
<script setup>
    import { computed } from 'vue';

    import { shade, sight } from '@/utils/learning/maker/structures';

    const props = defineProps({
        kind: String,
        data: Object,
        state: Object,
        frame: Object,
        cursor: Number
    });
    const paint = ['', '#e68650', '#32a796', '#efb54d', '#9180cb', '#4f93ce'];
    const emit = defineEmits(['act']);
    const v = computed(() => props.state.values);
    const direction = computed(() => {
        if (!props.frame) return '交换楼房';
        return props.frame.reverse ? '← 从右看' : '从左看 →';
    });
    const sun = computed(() => props.frame?.sun || 0);
    const slope = computed(() => sun.value + 1);
    const top = computed(() => 103 - 21 * v.value[1]);
    const lead = computed(() => Math.min(32, (top.value - 3) / (slope.value * 0.7)));
    const edge = computed(() => 263 - 30 * v.value[0]);
    const target = computed(() => shade(props.data.reach, props.data.gap)[sun.value]);
    const blocked = computed(() => shade(...v.value)[sun.value]);
</script>
<style scoped lang="scss">
    .street {
        width: 94%;
        height: 95%;
        display: grid;
        grid-template-rows: auto minmax(0, 1fr);
        gap: 3px;
        .legend,
        .town {
            display: flex;
            justify-content: space-around;
            align-items: center;
        }
        .legend {
            font-size: clamp(12px, 3cqw, 18px);
            span,
            b {
                padding: 3px 6px;
                background: #fffbec;
                border-radius: 8px;
            }
        }
        .town {
            border-bottom: 5px solid #795c43;
            gap: 2cqw;
        }
        .spot {
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: flex-end;
            flex: 1;
            height: 100%;
            min-height: 0;
            border: 0;
            background: none;
            color: #5f3b2a;
            box-shadow: none;
            padding: 0;
            opacity: 1;
            b {
                background: #fffc;
                padding: 1px 4px;
                border-radius: 5px;
                font-size: clamp(11px, min(3cqw, 10cqh), 17px);
            }
            .tower {
                width: 94%;
                display: flex;
                flex-direction: column;
                border: 2px solid #694530;
                border-bottom: 0;
                border-radius: 8px 8px 0 0;
                overflow: hidden;
                box-shadow: inset -8px 0 #2024421a;
                i {
                    display: flex;
                    align-items: center;
                    justify-content: space-evenly;
                    flex: 1;
                    border-top: 1px solid #fff7;
                    &::after,
                    &::before {
                        content: '';
                        width: 21%;
                        height: 55%;
                        border-radius: 2px;
                        background: #fff8c7;
                        box-shadow: inset 0 2px #67473e52;
                    }
                }
                @media (prefers-reduced-motion: no-preference) {
                    transition: height 0.22s;
                }
            }
            &[aria-pressed='true'] {
                color: #643618;
                background: #fff4b577;
                .tower {
                    outline: 3px solid #713725;
                }
            }
            &.hidden {
                .tower {
                    opacity: 0.32;
                }
                b {
                    background: transparent;
                }
            }
        }
    }
</style>
