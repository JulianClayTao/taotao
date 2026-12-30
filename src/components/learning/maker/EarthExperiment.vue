<template>
    <!-- 水滴数代表份数，各格都获得同量降雨；屋顶按四份入射光分配 -->
    <div v-if="town" class="town" :class="kind">
        <div class="lots">
            <button
                v-for="(item, i) in state.values"
                :key="i"
                class="spot"
                :data-action="i"
                :aria-label="'第' + (i + 1) + '格，' + earthAction.name(item)"
                :aria-pressed="!!item"
                :disabled="state.won"
                @click="emit('act', i)"
            >
                <svg viewBox="0 0 125 210" aria-hidden="true">
                    <g v-if="rain" fill="#fff" stroke="#799ead" stroke-width="3">
                        <path d="M27 65C-5 59 4 23 33 28C39 -2 87 -1 92 31C123 25 129 66 98 65Z" />
                    </g>
                    <g v-else transform="translate(63,34)">
                        <path
                            v-for="n in 8"
                            :key="n"
                            d="M0 24V31"
                            stroke="#f99626"
                            stroke-linecap="round"
                            stroke-width="5"
                            :transform="'rotate(' + n * 45 + ')'"
                        />
                        <circle r="19" fill="#ffc636" />
                    </g>
                    <g v-if="state.show" :key="state.runs">
                        <g
                            v-for="n in rain ? data.rain : 4"
                            :key="n"
                            :transform="
                                'translate(' +
                                (62.5 + (n - (rain ? data.rain + 1 : 5) / 2) * 25) +
                                ' 97)'
                            "
                        >
                            <path
                                v-if="rain"
                                class="drop"
                                d="M0 -16Q-19 10 0 11Q19 10 0 -16"
                                fill="#168ad9"
                                stroke="#086baf"
                                stroke-width="2"
                            />
                            <path
                                v-else
                                class="ray"
                                :class="{ bounce: n <= 1 + 2 * item }"
                                :d="
                                    n <= 1 + 2 * item
                                        ? 'M0 14V-14M-7 -5L0 -14L7 -5'
                                        : 'M0 -14V14M-7 5L0 14L7 5'
                                "
                                fill="none"
                                :stroke="n <= 1 + 2 * item ? '#aa5a08' : '#407596'"
                                stroke-linejoin="round"
                                stroke-linecap="round"
                                stroke-width="5"
                            />
                        </g>
                    </g>
                    <g v-if="rain">
                        <rect
                            x="6"
                            y="157"
                            width="113"
                            height="47"
                            rx="9"
                            :fill="item ? '#6bc67e' : '#909ba9'"
                            stroke="#526675"
                            stroke-width="3"
                        />
                        <g
                            v-if="item"
                            stroke-linecap="round"
                            stroke-width="5"
                            stroke="#256c4d"
                            fill="none"
                        >
                            <path
                                v-for="x in [29, 61, 93]"
                                :key="x"
                                :transform="'translate(' + x + ' 163)'"
                                d="M-12 -19Q1 -12 0 6Q6 -12 12 -17M0 0V-31"
                            />
                        </g>
                        <path
                            v-else
                            d="M13 178H112"
                            stroke="#fff"
                            stroke-width="6"
                            stroke-dasharray="22 16"
                        />
                        <!-- 蓝点停在地里，向下的箭头表示这份水流到池子 -->
                        <g v-if="state.show" :key="state.runs" class="route">
                            <g
                                v-for="n in data.rain"
                                :key="n"
                                :transform="
                                    'translate(' + (62.5 + (n - (data.rain + 1) / 2) * 25) + ' 181)'
                                "
                            >
                                <circle
                                    v-if="item && n <= 2"
                                    r="9"
                                    fill="#1675cb"
                                    stroke="white"
                                    stroke-width="3"
                                />
                                <path
                                    v-else
                                    d="M0 -13V12M-8 3L0 12L8 3"
                                    stroke="#084983"
                                    stroke-width="6"
                                    stroke-linecap="round"
                                    stroke-linejoin="round"
                                    fill="none"
                                />
                            </g>
                        </g>
                    </g>
                    <g v-else stroke="#805343" stroke-width="3">
                        <rect x="20" y="158" width="85" height="48" fill="#ffcb88" rx="5" />
                        <path
                            d="M6 166L62 121L119 166V175H6Z"
                            :fill="item ? '#fff' : '#374861'"
                            stroke-linejoin="round"
                        />
                        <rect x="32" y="182" width="17" height="17" fill="#9be5ff" />
                        <path d="M70 205V183H89V205" fill="#c57641" />
                    </g>
                </svg>
                <span>{{ earthAction.name(item) }}</span>
            </button>
        </div>
        <div class="meter">
            <b>{{ meter }}</b>
            <div :key="state.runs" class="units"
                ><i
                    v-for="n in total"
                    :key="n"
                    :class="{ on: state.show && n <= state.last.value }"
            /></div>
        </div>
    </div>

    <!-- 同量的水分布在宽窄不同的盘中 -->
    <svg
        v-else-if="kind === 'dry'"
        class="scene"
        viewBox="0 0 560 325"
        role="img"
        :aria-label="water + ' 份水'"
    >
        <circle cx="461" cy="55" r="41" fill="#ffc547" />
        <path d="M0 247Q85 138 215 202T560 147V325H0Z" fill="#72bda3" />
        <path d="M0 253Q160 164 320 247T560 228V325H0Z" fill="#badd87" />
        <path
            v-for="i in a * 2"
            :key="i"
            :d="'M' + ((i % 2) * 63 + 16) + ' ' + (22 + i * 22) + 'h186q36 -1 13 -19'"
            stroke="#3995ac"
            stroke-width="7"
            fill="none"
            stroke-linecap="round"
        />
        <text x="281" y="146" text-anchor="middle">剩 {{ water }} / 12</text>
        <g :transform="'translate(' + (280 - width / 2) + ' 263)'">
            <rect :width="width" y="-102" height="102" rx="14" fill="#ffffffc7" />
            <rect :width="width - 8" x="4" :y="-depth" :height="depth" fill="#38b2ec" rx="6" />
            <path
                :d="
                    'M0 -102V-12Q0 0 12 0H' +
                    (width - 12) +
                    'Q' +
                    width +
                    ' 0 ' +
                    width +
                    ' -12V-102'
                "
                stroke="#386086"
                stroke-width="8"
                stroke-linecap="round"
                fill="none"
            />
        </g>
        <g v-if="state.show" :key="state.runs">
            <circle
                v-for="i in 12 - water"
                :key="i"
                :cx="280 + ((i * 37) % 130) - 65"
                :cy="210 + i * 3"
                r="6"
                class="rise"
                :style="{ '--delay': i * 0.065 + 's' }"
                fill="#1485bd"
            />
        </g>
        <g transform="translate(117,297)">
            <circle
                v-for="n in 12"
                :key="n"
                :cx="(n - 1) * 30"
                r="11"
                :fill="n <= water ? '#219cdd' : '#ecf7ed'"
                stroke="#426a81"
                stroke-width="2"
            />
        </g>
    </svg>

    <!-- 剖面显示每一层的纹理与编号位置，翻面任务按原始方向重建 -->
    <svg
        v-else-if="kind === 'layer'"
        class="scene"
        viewBox="0 0 560 355"
        role="img"
        :aria-label="strata"
    >
        <path
            d="M0 158L101 42L163 127L184 103L279 222L441 29L560 188V355H0Z"
            fill="#d6b49b"
            opacity=".44"
        />
        <g
            v-for="(column, i) in [original, state.values]"
            :key="i"
            :transform="'translate(' + (18 + 273 * i) + ' 0)'"
        >
            <text x="124" y="32" text-anchor="middle">{{ i ? '我的山崖' : reference }}</text>
            <rect
                y="48"
                width="247"
                height="290"
                rx="14"
                fill="#fff9ef"
                stroke="#ac8967"
                stroke-width="3"
            />
            <g
                v-for="n in data.column.length"
                :key="n"
                :transform="'translate(7,' + (332 - n * unit) + ')'"
            >
                <rect
                    width="233"
                    :height="unit - 3"
                    rx="6"
                    :fill="paints[column[n - 1]] || '#f3e5d9'"
                />
                <g :transform="'translate(0,' + (unit / 2 - 2) + ')'">
                    <g v-if="column[n - 1] !== undefined">
                        <g
                            v-for="x in [120, 166, 210]"
                            :key="x"
                            :transform="'translate(' + x + ' 0)'"
                        >
                            <path
                                v-if="column[n - 1] === 2"
                                d="M-6 12Q-31 -8 -12 -12Q-4 -19 1 -12Q21 -15 14 0L6 12Z"
                                fill="#fff4db"
                                stroke="#914931"
                                stroke-width="2"
                            />
                            <path
                                v-else-if="column[n - 1] === 1"
                                d="M-19 -6Q-10 -10 0 -6T19 -6M-19 6Q-10 2 0 6T19 6"
                                fill="none"
                                stroke="#487184"
                                stroke-width="4"
                            />
                            <path
                                v-else
                                d="M-13 -6h1M11 -4h1M0 8h1"
                                stroke-linecap="round"
                                stroke-width="7"
                                stroke="#aa7030"
                            />
                        </g>
                        <text x="14" y="7">{{ stones[column[n - 1]] }}</text>
                    </g>
                    <text v-else x="116" y="7" text-anchor="middle" opacity=".65">
                        第 {{ n }} 层
                    </text>
                </g>
            </g>
        </g>
    </svg>

    <!-- 孔径在两种模型粒径间切换，保留筛上和筛下两组 -->
    <svg
        v-else
        class="scene"
        viewBox="0 0 560 332"
        role="img"
        :aria-label="'筛孔 ' + (a + 0.5) + '，石子直径 ' + data.sizes.join('、')"
    >
        <text x="280" y="33" text-anchor="middle">
            孔径 {{ a + 0.5 }} ·
            {{ state.show ? '通过 ' + state.last.value + ' 颗' : '哪颗能落下？' }}
        </text>
        <path
            d="M18 53L33 164H527L542 53"
            stroke-width="10"
            fill="#fff4d266"
            stroke="#916243"
            stroke-linejoin="round"
        />
        <path d="M21 164H539" stroke="#885738" stroke-width="13" />
        <path
            d="M31 205V293Q31 312 49 312H511Q529 312 529 293V205"
            fill="#ffecc2"
            stroke="#946249"
            stroke-width="7"
        />
        <g
            v-for="(size, i) in data.sizes"
            :key="i"
            :transform="'translate(' + (36 + (488 * (i + 0.5)) / data.sizes.length) + ' 0)'"
        >
            <path
                :d="'M-' + (a + 0.5) * 5 + ' 164h' + (a + 0.5) * 10"
                stroke="#ffedd1"
                stroke-width="16"
            />
            <g
                :key="state.runs"
                class="pebble"
                :class="{ passed: state.show && size <= a }"
                :style="{ '--radius': size * 5 + 'px' }"
            >
                <circle :r="size * 5" fill="#697c8f" stroke="#405262" stroke-width="2" />
                <text v-if="size > 2" y="7" text-anchor="middle" style="fill: white">
                    {{ size }}
                </text>
                <text v-else y="-18" text-anchor="middle">{{ size }}</text>
            </g>
        </g>
    </svg>
</template>
<script setup>
    import { computed } from 'vue';

    import { stones } from '@/utils/learning/maker/experiment';

    const props = defineProps({ kind: String, data: Object, state: Object });
    const paints = ['#ffd07a', '#9dc8d6', '#f7a589'];
    const { data, kind } = props;
    const rain = kind === 'runoff';
    const town = rain || kind === 'albedo';
    const total = rain ? data.rain * 4 : 16;
    const emit = defineEmits(['act']);
    const a = computed(() => props.state.values[0]);
    const width = computed(() => 194 + 110 * props.state.values[1]);
    const water = computed(() => (props.state.show ? props.state.last.value : 12));
    const depth = computed(() => (water.value * 1360) / width.value);
    const unit = computed(() => 278 / data.column.length);
    const original = computed(() => (data.flipped ? [...data.column].reverse() : data.column));
    const reference = computed(() => (data.flipped ? '样本 · 已翻面' : '样本 · 原位'));
    const strata = computed(
        () =>
            reference.value +
            '，从下往上' +
            original.value.map((v) => stones[v]).join('、') +
            '，已放' +
            props.state.values.length +
            '层'
    );
    const meter = computed(() => {
        if (!props.state.show) return rain ? '点地面换草地或硬地' : '点屋顶换颜色';
        const n = props.state.last.value;
        return rain
            ? '流出 ' + n + ' · 留下 ' + (total - n)
            : '反射 ' + n + ' · 吸收 ' + (total - n);
    });
    const earthAction = {
        name(item) {
            if (rain) return item ? '草地' : '硬地';
            return item ? '浅色' : '深色';
        }
    };
</script>
<style scoped lang="scss">
    .town {
        width: 100%;
        height: 100%;
        display: grid;
        grid-template-rows: minmax(0, 1fr) auto;
        .lots {
            display: flex;
            min-height: 0;
            gap: 1.3%;
            padding: 2%;
            button.spot {
                color: #24455b;
                flex: 1;
                min-height: 0;
                padding: 3px;
                display: grid;
                grid-template-rows: minmax(0, 1fr) auto;
                opacity: 1;
                background: #ffffff75;
                border: 2px solid #fff;
                font-weight: bold;
                font-size: clamp(12px, 3.4cqw, 17px);
                touch-action: manipulation;
                &[aria-pressed='true'] {
                    background: #efffe8;
                    border-color: #50a078;
                }
                &:enabled:hover,
                &:focus-visible {
                    border-color: var(--accent);
                }
                svg {
                    height: 100%;
                    width: 100%;
                }
            }
        }
        .meter {
            display: flex;
            flex-wrap: wrap;
            align-items: center;
            justify-content: center;
            gap: 6px;
            font-size: clamp(12px, 3.6cqw, 17px);
            padding-bottom: 3px;
        }
        .units {
            display: flex;
            gap: 2px;
            i {
                border-radius: 5px;
                width: clamp(8px, 2.5cqw, 17px);
                height: clamp(10px, 3cqw, 19px);
                background: #ffffffbd;
                border: 1px solid #86bfc7;
                &.on {
                    background: #1489bf;
                }
            }
        }
        &.albedo .units i.on {
            background: #ffaf25;
            border-color: #cd6329;
        }
    }
    .pebble {
        transform: translateY(calc(147px - var(--radius)));
        &.passed {
            transform: translateY(calc(306px - var(--radius)));
        }
    }
    .rise {
        opacity: 0;
    }
    @media (prefers-reduced-motion: no-preference) {
        .pebble.passed {
            animation: fall 0.65s ease-in;
        }
        .rise {
            animation: vapor 1.2s var(--delay) ease-out;
        }
        .drop {
            animation: rain 0.75s ease-in;
        }
        .route {
            animation: land 0.25s 0.65s both;
        }
        .ray {
            animation: shine 0.8s ease-in 2;
            &.bounce {
                animation-direction: reverse;
            }
        }
    }
    @keyframes fall {
        from {
            transform: translateY(calc(147px - var(--radius)));
        }
    }
    @keyframes vapor {
        0% {
            opacity: 0;
        }
        25% {
            opacity: 0.86;
        }
        100% {
            opacity: 0;
            transform: translate(68px, -153px);
        }
    }
    @keyframes land {
        from {
            opacity: 0;
            transform: translateY(-15px);
        }
        to {
            opacity: 1;
            transform: translateY(0);
        }
    }
    @keyframes rain {
        0% {
            opacity: 0;
            transform: translateY(-52px);
        }
        55% {
            opacity: 1;
        }
        100% {
            opacity: 0;
            transform: translateY(49px);
        }
    }
    @keyframes shine {
        from {
            transform: translateY(-25px);
        }
        to {
            transform: translateY(21px);
        }
    }
</style>
