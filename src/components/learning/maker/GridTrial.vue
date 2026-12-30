<template>
    <!-- 镜像、管线与路线都按格子操作，支持触屏及键盘聚焦 -->
    <div class="board" :class="kind" :style="{ '--w': width, '--h': height }">
        <div class="grid">
            <template v-if="kind === 'leaf'">
                <div class="row" v-for="(line, y) in data" :key="y">
                    <span
                        v-for="x in width / 2"
                        :key="x"
                        :class="{ paint: line[width / 2 - x] === '1' }"
                    />
                    <button
                        v-for="x in width / 2"
                        :key="'r' + x"
                        class="spot"
                        :disabled="state.won"
                        :aria-label="'右边第' + (y + 1) + '行第' + x + '格'"
                        :aria-pressed="state.marks[(y * width) / 2 + x - 1]"
                        :class="{ paint: state.marks[(y * width) / 2 + x - 1] }"
                        @click="emit('act', (y * width) / 2 + x - 1)"
                    />
                </div>
            </template>
            <template v-else>
                <button
                    v-for="(label, i) in tiles"
                    :key="i"
                    class="spot"
                    :aria-label="label"
                    :class="{ preview: preview.includes(i) }"
                    @pointerenter="kind === 'pack' && (hover = i)"
                    @pointerleave="hover = -1"
                    @focus="kind === 'pack' && (hover = i)"
                    @blur="hover = -1"
                    :disabled="state.won"
                    @click="emit('act', i)"
                >
                    <svg v-if="kind === 'pipe'" viewBox="0 0 100 100" aria-hidden="true">
                        <g :style="{ transform: 'rotate(' + state.pipes[i].angle * 90 + 'deg)' }">
                            <path
                                v-for="(color, n) in [
                                    '#416982',
                                    '#a9c9cc',
                                    wet.includes(i) ? '#25bef4' : '#fcfaf2'
                                ]"
                                :key="n"
                                :d="
                                    state.pipes[i].straight
                                        ? 'M50 0V100'
                                        : 'M50 0V28Q50 50 72 50H100'
                                "
                                fill="none"
                                :stroke-width="[50, 42, 27][n]"
                                :stroke="color"
                            />
                            <path d="M21 4H79" stroke="#345f75" stroke-width="8" />
                        </g>
                    </svg>
                    <div
                        v-else-if="kind === 'pack' && state.blocks[i] >= 0"
                        class="block"
                        :style="{ background: colors[state.blocks[i]] }"
                        >{{ state.blocks[i] + 1 }}</div
                    >
                    <template v-else-if="kind === 'route'">
                        <svg v-if="data[3].includes(i)" viewBox="0 0 80 80" aria-hidden="true">
                            <path d="M40 45V70" stroke="#ab6940" stroke-width="12" />
                            <path
                                d="M40 4L15 38H25L8 58Q40 65 72 58L55 38H65Z"
                                fill="#41a76a"
                                stroke="#267758"
                                stroke-width="4"
                                stroke-linejoin="round"
                            />
                        </svg>
                        <svg v-else-if="i === width - 1" viewBox="0 0 80 80" aria-hidden="true">
                            <rect
                                x="14"
                                y="28"
                                width="52"
                                height="43"
                                rx="6"
                                fill="#ffd56a"
                                stroke="#bf7336"
                                stroke-width="4"
                            />
                            <path
                                d="M4 34L40 5L76 34"
                                stroke="#ed674d"
                                stroke-width="11"
                                fill="none"
                                stroke-linejoin="round"
                            />
                            <path d="M30 71V56A10 10 0 0 1 50 56V71" fill="#94512b" />
                        </svg>
                        <TrialBadge
                            v-else-if="data[2].includes(i) && !state.path.includes(i)"
                            kind="pack"
                        />
                        <i v-else-if="state.path.includes(i) || i === (height - 1) * width" />
                    </template>
                </button>
                <img
                    v-if="kind === 'route'"
                    class="rabbit"
                    src="@/assets/learning/buddy.svg"
                    :style="rabbit"
                    alt="小兔"
                />
            </template>
            <template v-if="kind === 'pipe'">
                <svg class="inlet" viewBox="0 0 80 90" aria-hidden="true">
                    <path
                        d="M40 3Q-11 74 40 77Q91 74 40 3"
                        fill="#2fb9eb"
                        stroke="#317da7"
                        stroke-width="4"
                    />
                    <path
                        d="M40 47H80M60 31L77 47L60 62"
                        fill="none"
                        stroke="#124c85"
                        stroke-width="6"
                    />
                </svg>
                <svg class="outlet" viewBox="0 0 80 95" aria-hidden="true">
                    <path
                        d="M41 63V31M41 60Q11 56 11 36Q28 34 41 60M40 55Q45 29 72 35Q64 59 40 55"
                        stroke="#3e8654"
                        fill="#69b942"
                        stroke-width="4"
                    />
                    <g v-if="state.won" transform="translate(40 21)">
                        <circle
                            v-for="n in 6"
                            :key="n"
                            :transform="'rotate(' + n * 60 + ')'"
                            cy="14"
                            r="11"
                            fill="#fe835b"
                        />
                        <circle r="11" fill="#ffdb5a" />
                    </g>
                    <path
                        d="M14 62H66L60 89H20Z"
                        fill="#db7445"
                        stroke="#a35730"
                        stroke-width="4"
                    />
                </svg>
            </template>
        </div>
        <button v-if="kind === 'pack'" class="rotate" :disabled="state.won" @click="emit('act', -1)"
            >↻ 旋转纸块</button
        >
    </div>
</template>

<script setup>
    import { ref, computed } from 'vue';

    import TrialBadge from './TrialBadge.vue';

    import { blockFit, flowPath } from '@/utils/learning/maker/trial';

    const props = defineProps({ kind: String, data: Array, state: Object });
    const colors = ['#ffbd66', '#81b9e8', '#d0a2d9', '#97d690', '#ed8f85'];
    const width = props.kind === 'leaf' ? props.data[0].length * 2 : props.data[0];
    const height = props.kind === 'leaf' ? props.data.length : props.data[1];

    const hover = ref(-1);
    const emit = defineEmits(['act']);

    const preview = computed(() => {
        if (props.kind !== 'pack' || props.state.won || hover.value < 0) return [];
        if (props.state.blocks[hover.value] !== -1) return [];
        return blockFit(props.data, props.state, hover.value).line || [];
    });
    const wet = computed(() => flowPath(props.state.pipes, width).wet);
    const rabbit = computed(() => ({
        left: ((props.state.position % width) / width) * 100 + '%',
        top: (Math.floor(props.state.position / width) / height) * 100 + '%'
    }));
    const tiles = computed(() =>
        Array.from({ length: width * height }, (_, i) => {
            const pos = '第' + (Math.floor(i / width) + 1) + '行第' + ((i % width) + 1) + '格';
            const state = props.state;
            if (props.kind === 'pipe') {
                const pipe = state.pipes[i];
                const ends = ['上', '右', '下', '左'];
                return (
                    pos +
                    '管口朝' +
                    ends[pipe.angle % 4] +
                    ends[(pipe.angle + (pipe.straight ? 2 : 1)) % 4] +
                    (wet.value.includes(i) ? '已通水' : '')
                );
            }
            if (props.kind === 'pack')
                return pos + (state.blocks[i] === -1 ? '空位' : '取走纸块' + (state.blocks[i] + 1));
            if (i === state.position) return pos + '小兔';
            if (i === width - 1) return pos + '家';
            if (props.data[3].includes(i)) return pos + '树';
            if (props.data[2].includes(i) && !state.path.includes(i)) return pos + '包裹';
            return pos;
        })
    );
</script>
<style scoped lang="scss">
    .board {
        --space: 92cqh;
        --available: 93cqw;
        --cell: min(calc(var(--available)/var(--w)), calc(var(--space)/var(--h)), 143px);
        display: grid;
        place-items: center;
        gap: 6px;
        .grid {
            position: relative;
            display: grid;
            grid-template-columns: repeat(var(--w), var(--cell));
            grid-auto-rows: var(--cell);
            background: #f8ffef;
            border-radius: 10px;
            box-shadow:
                0 3px 0 #24536440,
                0 0 0 4px #ffffffc4;
            .row {
                display: contents;
            }
            .spot,
            span {
                display: grid;
                place-items: center;
                border: 1px solid #68999844;
                border-radius: 7px;
                background: #ffffff9e;
                padding: 0;
                min-width: 0;
                min-height: 0;
                svg {
                    width: 100%;
                    height: 100%;
                    display: block;
                    pointer-events: none;
                }
            }
            .spot {
                touch-action: manipulation;
                cursor: pointer;
                &:not(:disabled):hover {
                    background: #ffedb0;
                }
                &:focus-visible {
                    outline: 3px solid #da631b;
                    outline-offset: -3px;
                }
            }
        }
        &.pipe {
            --available: 70cqw;
            .grid {
                .spot {
                    background: #eaf4f6;
                    g {
                        transform-origin: 50px 50px;
                        transition: transform 0.22s ease-out;
                    }
                }
                .inlet,
                .outlet {
                    width: min(14cqw, var(--cell) * 0.82);
                    position: absolute;
                }
                .inlet {
                    right: 100%;
                    top: calc(var(--cell) * 0.5);
                    transform: translateY(-50%);
                }
                .outlet {
                    left: 100%;
                    bottom: calc(var(--cell) * 0.5);
                    transform: translateY(50%);
                }
            }
        }
        &.pack {
            --space: calc(94cqh - 42px);
            .grid {
                background: #eeb674;
                .spot {
                    border-color: #ba7243;
                    &.preview {
                        background: #a9e4cc;
                        box-shadow: inset 0 0 0 3px #3f966e;
                    }
                    .block {
                        border-radius: 8px;
                        color: #3d3d4d;
                        width: 100%;
                        height: 100%;
                        display: grid;
                        place-items: center;
                        font-weight: bold;
                        box-shadow:
                            inset 0 -5px 0 #573e2121,
                            inset 0 4px 0 #fff5;
                        font-size: clamp(13px, calc(var(--cell) * 0.4), 30px);
                    }
                }
            }
            button.rotate {
                min-height: 30px;
                padding: 5px 12px;
                font-size: 14px;
            }
        }
        &.route {
            .grid {
                background: #c5ecc6;
                i {
                    height: 22%;
                    aspect-ratio: 1;
                    background: #4a9687;
                    border-radius: 50%;
                }
                .rabbit {
                    position: absolute;
                    pointer-events: none;
                    width: var(--cell);
                    height: var(--cell);
                    object-fit: contain;
                    transition:
                        top 0.22s,
                        left 0.22s;
                }
            }
        }
        &.leaf .grid {
            &::after {
                content: '';
                position: absolute;
                top: 0;
                bottom: 0;
                left: 50%;
                border-left: 3px dashed #37633a;
                pointer-events: none;
            }
            span {
                background: #e3eedc;
            }
            span.paint {
                background: #69b764;
            }
            .spot.paint {
                background: #a0d967;
                box-shadow: inset 0 -4px 0 #538b5444;
            }
        }
        @media (prefers-reduced-motion: reduce) {
            &.route .grid .rabbit,
            &.pipe .grid .spot g {
                transition: none;
            }
        }
    }
</style>
