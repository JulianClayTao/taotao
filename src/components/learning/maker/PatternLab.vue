<template>
    <!-- 旋转印章，显示相邻花瓣的旋转角 -->
    <div v-if="kind === 'rosette'" class="flowers">
        <div v-for="(spec, i) in bouquets" :key="i">
            <b>{{ !state.free && i === 0 ? '样本' : '我的花窗' }}</b>
            <svg
                viewBox="-105 -105 210 210"
                role="img"
                :aria-label="spec[0] + '片' + petalShapes[spec[1]]"
            >
                <circle r="99" fill="#fffcf0" stroke="#b298d3" stroke-width="2" />
                <circle
                    r="91"
                    fill="none"
                    stroke="#e7b65c"
                    stroke-dasharray="3 6"
                    stroke-width="3"
                />
                <g
                    v-for="n in frame && (i || state.free) ? frame.petals : spec[0]"
                    :key="n"
                    :transform="'rotate(' + ((n - 1) * 360) / spec[0] + ')'"
                >
                    <path
                        :d="petals[spec[1]]"
                        :transform="
                            'translate(0 ' +
                            (spec[2] ? -25 : -4) +
                            ') scale(' +
                            Math.min(1, 7 / spec[0]) +
                            ' 1)'
                        "
                        :fill="n % 2 ? '#f58976' : '#ab7cc9'"
                        stroke="#573776"
                        stroke-width="2.3"
                    />
                    <path
                        d="M0 -17V-39"
                        stroke="#fff1b9"
                        stroke-width="3"
                        stroke-linecap="round"
                        :transform="'translate(0 ' + (spec[2] ? -21 : 0) + ')'"
                    />
                </g>
                <circle r="13" fill="#ffce58" stroke="#653b6f" stroke-width="3" />
            </svg>
            <span v-if="i || state.free">每次转 {{ 360 / spec[0] }}°</span>
            <span v-else>数一数花瓣</span>
        </div>
    </div>

    <!-- 拼花样本和可转动的砖面使用相同的弧线 -->
    <div
        v-else-if="kind === 'tiles'"
        class="mosaic"
        :class="{ solo: state.free }"
        :style="{ '--n': width, '--rows': height }"
    >
        <div v-if="!state.free" class="sample">
            <b>样本</b>
            <svg
                :viewBox="'0 0 ' + width * 60 + ' ' + height * 60"
                role="img"
                aria-label="目标花纹"
            >
                <g
                    v-for="(v, i) in data.target"
                    :key="i"
                    :transform="
                        'translate(' +
                        (i % width) * 60 +
                        ' ' +
                        Math.floor(i / width) * 60 +
                        ') rotate(' +
                        v * 90 +
                        ' 30 30)'
                    "
                >
                    <rect width="60" height="60" fill="#fffbeb" stroke="#ad95cb" />
                    <path :d="arc" fill="none" stroke="#188c92" stroke-width="10" />
                    <circle cx="8" cy="8" r="5" fill="#ffae31" />
                </g>
            </svg>
        </div>
        <div class="tiles">
            <button
                class="spot"
                v-for="(v, i) in values"
                :key="i"
                :disabled="state.won"
                :class="{ wrong: i === wrong }"
                :data-action="i"
                :aria-label="patternAction.position(i) + ' 金点' + corners[v]"
                @click="emit('act', i)"
            >
                <svg viewBox="0 0 60 60" aria-hidden="true">
                    <g :key="v" :transform="'rotate(' + v * 90 + ' 30 30)'">
                        <g class="corner">
                            <path :d="arc" fill="none" stroke="#188c92" stroke-width="10" />
                            <circle cx="8" cy="8" r="5" fill="#ffae31" stroke="#a3632b" />
                        </g>
                    </g>
                </svg>
            </button>
        </div>
    </div>

    <!-- 行号对应左侧游程，数字底色与画格一致 -->
    <div class="fax" v-else :style="{ '--n': width, '--rows': height }">
        <div class="code">
            <div v-for="(row, i) in clues" :key="i"
                ><i v-for="(n, j) in row" :key="j">{{ n }}</i></div
            >
        </div>
        <div class="tiles">
            <button
                v-for="(v, i) in values"
                :key="i"
                class="spot"
                :class="{ wrong: i === wrong, inked: v }"
                :disabled="state.won"
                :aria-label="patternAction.position(i)"
                :aria-pressed="!!v"
                :data-action="i"
                @click="emit('act', i)"
            />
        </div>
    </div>
</template>
<script setup>
    import { computed } from 'vue';

    import { runLengths, petalShapes } from '@/utils/learning/maker/studio';

    const props = defineProps({
        kind: String,
        data: Object,
        state: Object,
        frame: Object,
        cursor: Number
    });
    const petals = [
        'M0 -4C-6 -15 -27 -42 -12 -57Q0 -68 12 -57C27 -42 6 -15 0 -4Z',
        'M0 -4Q-30 -33 0 -63Q30 -33 0 -4Z',
        'M0 -4C-13 -26 -26 -56 -12 -60Q-5 -61 0 -52Q5 -61 12 -60C26 -56 13 -26 0 -4Z'
    ];
    const arc = 'M30 0A30 30 0 0 1 0 30';
    const corners = ['左上', '右上', '右下', '左下'];
    const emit = defineEmits(['act']);
    const values = computed(() => props.state.values);
    const bouquets = computed(() =>
        props.state.free ? [values.value] : [props.data.target, values.value]
    );
    const wrong = computed(() => (props.state.show ? props.state.last.wrong : -1));
    const width = computed(() => {
        if (props.kind === 'fax') return props.data.rows[0].length;
        return values.value.length === 4 ? 2 : 3;
    });
    const height = computed(() => values.value.length / width.value);
    const clues = computed(() =>
        props.data.rows.map((row, i) => {
            const start = i * width.value;
            return runLengths(
                props.state.free && !props.state.blueprint
                    ? values.value.slice(start, start + width.value)
                    : row
            );
        })
    );
    const patternAction = {
        position(i) {
            return (
                '第 ' + (Math.floor(i / width.value) + 1) + ' 行 ' + ((i % width.value) + 1) + ' 列'
            );
        }
    };
</script>
<style lang="scss" scoped>
    .flowers,
    .mosaic,
    .fax {
        width: 96%;
        height: 94%;
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 3cqw;
        text-align: center;
    }
    .flowers {
        div {
            height: 100%;
            flex: 1;
            display: grid;
            grid-template-rows: auto minmax(0, 1fr) auto;
            gap: 2cqh;
            align-items: center;
            span {
                font-size: 0.9em;
                font-weight: bold;
            }
        }
    }
    .sample {
        width: 30%;
        height: 90%;
        display: grid;
        grid-template-rows: auto minmax(0, 1fr);
        gap: 2cqh;
    }
    .tiles {
        display: grid;
        grid-template-columns: repeat(var(--n), minmax(0, 1fr));
        grid-template-rows: repeat(var(--rows), minmax(0, 1fr));
        button.spot {
            display: block;
            min-height: 0;
            min-width: 0;
            overflow: clip;
            padding: 0;
            background: #fffbeb;
            border: 1px solid #9c8ab2;
            box-shadow: none;
            border-radius: 3px;
            &.wrong {
                outline: 3px solid #e54a39;
                outline-offset: -4px;
            }
            &:enabled:is(:hover, :focus-visible) {
                z-index: 1;
            }
        }
    }
    .mosaic {
        .tiles {
            width: min(60cqw, 90cqh * var(--n) / var(--rows));
            aspect-ratio: var(--n) / var(--rows);
        }
        &.solo .tiles {
            width: min(92cqw, 90cqh * var(--n) / var(--rows));
        }
        @media (prefers-reduced-motion: no-preference) {
            button:focus .corner {
                transform-origin: 30px 30px;
                animation: quarter 0.19s ease-out;
            }
        }
    }
    .fax {
        --unit: min(10cqw, 92cqh / var(--rows));
        --cell: var(--unit);
        @container (max-height:220px) and (min-width:440px) {
            --cell: min(9.6cqw, 45cqh);
        }
        gap: 1.5cqw;
        .code,
        .tiles {
            height: calc(var(--unit) * var(--rows));
        }
        .code {
            display: grid;
            grid-template-rows: repeat(var(--rows), 1fr);
            gap: 2px;
            div {
                display: flex;
                align-items: center;
                justify-content: flex-end;
                gap: 1px;
            }
            i {
                background: white;
                color: #3d396a;
                font-style: normal;
                line-height: 1.3;
                font-size: clamp(11px, min(3.7cqw, 10cqh), 18px);
                font-weight: 750;
                width: min(4.6cqw, 25px);
                border-radius: 3px;
                &:nth-child(even) {
                    background: #443c79;
                    color: white;
                }
            }
        }
        .tiles {
            width: calc(var(--cell) * var(--n));
            gap: 2px;
            button.spot.inked {
                background: #443c79;
                border-color: #28224d;
            }
        }
    }
    @keyframes quarter {
        from {
            transform: rotate(-90deg);
        }
        to {
            transform: rotate(0deg);
        }
    }
</style>
