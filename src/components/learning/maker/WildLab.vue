<template>
    <!-- 触碰花丛做标记，不在检查前揭晓答案 -->
    <div
        v-if="kind === 'meadow'"
        class="garden"
        :style="{ '--cols': plot.length === 9 ? 3 : 4, '--rows': Math.ceil(plot.length / 4) }"
    >
        <button
            v-for="(item, i) in plot"
            :key="i"
            class="spot"
            :class="{ focus: frame?.at === i, wrong: frame?.at === i && frame.error }"
            :aria-pressed="!!v[i]"
            :aria-label="'花丛' + (i + 1) + '，' + (item === '.' ? '两片叶子' : marks[item] + '蝶')"
            :data-action="i"
            :disabled="state.won"
            @click="emit('act', i)"
        >
            <svg viewBox="0 0 120 100" aria-hidden="true">
                <path
                    d="M2 57Q9 12 53 17Q104 1 119 60Q81 96 34 90Z"
                    :fill="i % 2 ? '#77ba70' : '#87c768'"
                />
                <g :transform="'translate(10) rotate(' + angles[i % angles.length] + ' 50 50)'">
                    <WildMark
                        :kind="kind"
                        :type="item === '.' ? -1 : Number(item)"
                        :bright="data.mark === '*' || frame?.at === i"
                    />
                </g>
                <g :transform="i % 2 ? 'translate(14 19)' : 'translate(104 74)'">
                    <circle
                        v-for="n in 5"
                        :key="n"
                        :transform="'rotate(' + n * 72 + ')'"
                        cy="-8"
                        r="6"
                        :fill="i % 3 ? '#fffad8' : '#ffbc92'"
                    />
                    <circle r="5" fill="#f59a24" />
                </g>
            </svg>
        </button>
    </div>

    <!-- 保持原有顺序，标号让跨行节奏也能读出来 -->
    <div
        v-else-if="kind === 'prints'"
        class="trail"
        :style="{
            '--cols': data.trail.length === 8 ? 4 : 6,
            '--rows': data.trail.length === 6 ? 1 : 2
        }"
    >
        <component
            :is="item.hole < 0 ? 'span' : 'button'"
            v-for="(item, i) in trail"
            :key="i"
            class="spot"
            :class="{
                focus: item.hole >= 0 && frame?.at === item.hole,
                wrong: frame?.at === item.hole && frame.error
            }"
            :aria-label="i + 1 + '号，' + (paws[item.type] || '待补')"
            :data-action="item.hole < 0 ? null : item.hole"
            :disabled="state.won"
            @click="item.hole >= 0 && emit('act', item.hole)"
        >
            <small>{{ i + 1 }}</small>
            <svg viewBox="0 0 100 100" aria-hidden="true">
                <WildMark v-if="item.type >= 0" :kind="kind" :type="item.type" />
                <text v-else x="50" y="76" text-anchor="middle" font-size="76" fill="#13675c">
                    ?
                </text>
            </svg>
        </component>
    </div>

    <!-- 每个餐位可以分别换喙 -->
    <div
        v-else
        class="diner"
        :style="{
            '--cols': v.length === 4 ? 2 : Math.min(3, v.length),
            '--rows': Math.ceil(v.length / 3)
        }"
    >
        <button
            v-for="(item, i) in v"
            :key="i"
            class="spot"
            :class="{ focus: frame?.at === i, wrong: frame?.at === i && frame.error }"
            :disabled="state.won"
            :data-action="i"
            @click="emit('act', i)"
        >
            <svg viewBox="0 0 150 90" aria-hidden="true">
                <g stroke="#79471e" stroke-width="3">
                    <g v-if="data.food[i] === '0'" fill="#f2ad50">
                        <path d="M111 79Q87 57 123 44Q149 77 111 79Z" />
                        <path d="M108 74L122 52" />
                    </g>
                    <g v-else-if="data.food[i] === '1'">
                        <path d="M127 78L138 91" stroke="#268667" stroke-width="6" />
                        <path
                            d="M130 80Q112 69 109 53Q85 60 99 38Q103 17 117 39Q143 47 130 80Z"
                            fill="#f2849b"
                        />
                        <circle cx="125" cy="68" r="5" fill="#ffc843" />
                    </g>
                    <g v-else>
                        <path
                            d="M91 69Q104 75 114 69T140 69L137 84H92Z"
                            fill="#76dcef"
                            stroke="#1a808f"
                        />
                        <circle
                            v-for="n in 3"
                            :key="n"
                            :cx="85 + n * 16"
                            :cy="64 - (n % 2) * 8"
                            r="6"
                            fill="#a5d36d"
                        />
                    </g>
                </g>
                <g :class="{ peck: frame?.at === i && !frame?.error }">
                    <WildMark :kind="kind" :type="item" />
                </g>
            </svg>
            <span
                >{{ foods[data.food[i]] }}<b>{{ bills[item] || '选鸟喙' }}</b></span
            >
        </button>
    </div>
</template>
<script setup>
    import { computed } from 'vue';

    import WildMark from './WildMark.vue';

    import { bills, foods, marks, meadowPlot } from '@/utils/learning/maker/field';

    const props = defineProps({
        kind: String,
        data: Object,
        state: Object,
        frame: Object,
        cursor: Number
    });
    const angles = [-12, 24, 5, -27, 16, -15, 29, 0];
    const paws = ['掌印', '鸟爪', '蹄印'];
    const emit = defineEmits(['act']);
    const v = computed(() => props.state.values);
    const plot = computed(() => meadowPlot(props.data, props.state.shift));
    const trail = computed(() =>
        Array.from(props.data.trail, (shape, i) => {
            const hole = props.data.holes.indexOf(i);
            return { hole, type: hole < 0 ? Number(shape) : v.value[hole] };
        })
    );
</script>
<style scoped lang="scss">
    .garden,
    .trail,
    .diner {
        display: grid;
        grid-template: repeat(var(--rows), minmax(0, 1fr)) / repeat(var(--cols), minmax(0, 1fr));
        gap: clamp(3px, 1.2cqw, 11px);
        width: min(96%, calc(148cqh * var(--cols) / var(--rows)));
        height: min(94%, calc(126cqw * var(--rows) / var(--cols)));
        .spot {
            position: relative;
            display: grid;
            grid-template: minmax(0, 1fr) / minmax(0, 1fr);
            padding: 1px;
            box-shadow: none;
            border: 0;
            background: none;
            min-width: 0;
            min-height: 0;
            &.focus {
                background: #fff6a3;
                box-shadow: inset 0 0 0 3px #45966e;
            }
            &.wrong {
                background: #ffe2d2;
                box-shadow: inset 0 0 0 3px #cc654d;
            }
        }
    }
    .garden {
        .spot {
            border-radius: 50%;
            &[aria-pressed='true'] {
                box-shadow: inset 0 0 0 3px #2a7462;
                background: #fffbb684;
                &::after {
                    content: '✓';
                    position: absolute;
                    right: 8%;
                    top: 1%;
                    color: white;
                    background: #196956;
                    border-radius: 50%;
                    width: 1.35em;
                    line-height: 1.35;
                }
            }
            &.focus {
                background: #fff4ab;
            }
            &.wrong {
                box-shadow: inset 0 0 0 3px #ad4738;
                background: #ffd4a2;
            }
        }
    }
    .trail {
        width: min(96%, calc(96cqh * var(--cols) / var(--rows)));
        .spot {
            padding: 12px 0 0;
            small {
                position: absolute;
                left: 5%;
                top: 0;
                font-size: clamp(11px, 3cqw, 16px);
                color: #7c5435;
            }
        }
        button.spot {
            background: #fff9e9;
            border: 2px dashed #38836c;
            border-radius: 12px;
        }
    }
    .diner {
        width: min(96%, calc(240cqh * var(--cols) / var(--rows)));
        .spot {
            background: #fffcee;
            border-radius: 12px;
            padding: 2px;
            grid-template-rows: minmax(0, 1fr) auto;
            color: #385041;
            span {
                font-size: clamp(12px, min(3cqw, 8cqh), 17px);
                line-height: 1.3;
                b {
                    margin-left: 0.4em;
                    color: #176064;
                    background: #dcf2e8;
                    border-radius: 5px;
                    padding-inline: 3px;
                }
            }
        }
        @container (max-height:190px) and (min-width:415px) {
            .spot {
                grid-template: minmax(0, 1fr) / minmax(0, 1fr) auto;
                align-items: center;
                span b {
                    display: block;
                    margin-left: 0;
                }
            }
        }
        @container (max-width:365px) and (min-height:170px) {
            .spot span b {
                display: block;
            }
        }
    }
    @media (prefers-reduced-motion: no-preference) {
        .peck {
            transform-origin: 34px 70px;
            transform: rotate(15deg) translateX(7px);
            transition: transform 0.27s;
        }
    }
</style>
