<template>
    <!-- 两个旋转的模板、当前重合区域与目标 -->
    <div v-if="kind === 'stencil'" class="masks">
        <component
            :is="i < 2 ? 'button' : 'div'"
            v-for="(grid, i) in grids"
            :key="i"
            class="spot"
            :data-action="i < 2 ? i : null"
            :disabled="state.won"
            @click="i < 2 && emit('act', i)"
        >
            <svg viewBox="0 0 108 108" aria-hidden="true">
                <rect width="108" height="108" rx="10" fill="#192848" />
                <g
                    v-for="(cell, n) in grid"
                    :key="n"
                    :transform="
                        'translate(' + (5 + (n % 4) * 25) + ' ' + (5 + Math.floor(n / 4) * 25) + ')'
                    "
                >
                    <rect
                        width="23"
                        height="23"
                        rx="4"
                        :fill="cell === '0' ? '#374c70' : tiles[i]"
                    />
                    <circle v-if="i < 2 && cell === '1'" cx="11.5" cy="11.5" r="7" fill="#fff" />
                </g>
            </svg>
            <span>{{ ['A ↻', 'B ↻', '合起来', '目标'][i] }}</span>
        </component>
    </div>

    <!-- 亮起距当前塔指定步数的格子，最后显示交集 -->
    <div v-else-if="kind === 'locate'" class="map">
        <div class="land" :style="{ '--cols': data.width }">
            <button
                v-for="(cell, i) in land"
                :key="i"
                class="spot"
                :class="{ lit: cell.lit }"
                :aria-label="cell.name"
                :aria-pressed="v[0] === i"
                :disabled="state.won"
                :data-action="i"
                @click="emit('act', i)"
            >
                <svg v-if="cell.tower >= 0" viewBox="0 0 60 60" aria-hidden="true">
                    <path
                        d="M10 54L16 22H44L50 54Z"
                        fill="#fff0bb"
                        stroke="#845138"
                        stroke-width="3"
                    />
                    <path
                        d="M4 23L30 2L56 23Z"
                        :fill="roofs[cell.tower]"
                        stroke="#85442c"
                        stroke-width="2"
                    />
                    <text x="30" y="48" text-anchor="middle" font-size="25" fill="#463221">
                        {{ cell.tower + 1 }}
                    </text>
                </svg>
                <svg
                    v-else-if="state.won && v[0] === i"
                    viewBox="0 0 60 60"
                    stroke="#8c4e27"
                    stroke-width="3"
                    aria-hidden="true"
                >
                    <rect x="6" y="12" width="48" height="39" rx="9" fill="#ffbd37" />
                    <path d="M6 31H54" />
                    <rect x="23" y="23" width="14" height="16" fill="#fff3ab" />
                </svg>
                <span v-else-if="v[0] === i">?</span>
            </button>
        </div>
        <div class="clues">
            <b v-for="(post, i) in data.posts" :key="i" :class="{ active: frame?.post === post }"
                >{{ i + 1 }} 号塔 · {{ stepsAway(data.width, data.spot, post) }} 步</b
            >
        </div>
    </div>

    <!-- 规则只检查相对顺序，允许多种答案 -->
    <div v-else class="gallery">
        <div class="clues"
            ><b
                v-for="([a, b, near], i) in data.rules"
                :key="i"
                :class="{ active: frame?.at === i, failed: frame?.at === i && frame.error }"
                >{{ treasures[a] }}{{ near ? '紧贴' : '在' }}{{ treasures[b] }}左边</b
            ></div
        >
        <div class="exhibits">
            <button
                v-for="(item, i) in v"
                :key="i"
                class="spot"
                :aria-pressed="state.selected === i"
                :disabled="state.won"
                :data-action="i"
                @click="emit('act', i)"
            >
                <svg
                    viewBox="0 0 84 78"
                    aria-hidden="true"
                    stroke="#45416b"
                    stroke-width="3"
                    stroke-linejoin="round"
                >
                    <path
                        v-if="item === 0"
                        d="M42 4L53 26L79 29L60 48L65 73L42 60L20 73L24 48L5 29L31 26Z"
                        fill="#ffd45b"
                    />
                    <path
                        v-else-if="item === 1"
                        d="M47 6A33 33 0 1 0 76 48Q30 55 47 6Z"
                        fill="#baabfa"
                    />
                    <path
                        v-else-if="item === 2"
                        d="M21 61A16 16 0 1 1 20 29C23 3 59 4 62 32C83 29 89 62 63 61Z"
                        fill="#9fdff7"
                    />
                    <g v-else-if="item === 3">
                        <circle
                            v-for="n in 5"
                            :key="n"
                            :transform="'rotate(' + 72 * n + ' 42 39)'"
                            cx="42"
                            cy="19"
                            r="15"
                            fill="#ff959f"
                        />
                        <circle cx="42" cy="39" r="14" fill="#ffdd62" />
                    </g>
                    <path v-else d="M13 62Q2 18 71 7Q81 76 13 62L6 72L55 26" fill="#91d683" />
                </svg>
                <span>{{ treasures[item] }}</span>
            </button>
        </div>
    </div>
</template>
<script setup>
    import { computed } from 'vue';

    import { stepsAway, treasures, windowMask } from '@/utils/learning/maker/field';

    const props = defineProps({
        kind: String,
        data: Object,
        state: Object,
        frame: Object,
        cursor: Number
    });
    const tiles = ['#85dfcd', '#b0a2ff', '#ffd566', '#ffd566'];
    const roofs = ['#fe8066', '#75c9dd', '#e5a4d6'];
    const target = props.kind === 'stencil' ? windowMask(props.data, props.data.turns)[2] : null;
    const emit = defineEmits(['act']);
    const v = computed(() => props.state.values);
    const grids = computed(() => {
        const [a, b, lit] = windowMask(props.data, v.value);
        return [a, b, props.frame?.lit || lit, target];
    });
    const land = computed(() => {
        const { width, posts } = props.data;
        const frame = props.frame;
        return Array.from({ length: width ** 2 }, (_, i) => {
            const tower = posts.indexOf(i);
            const name =
                tower >= 0
                    ? tower + 1 + '号塔'
                    : Math.floor(i / width) + 1 + '行' + ((i % width) + 1) + '列';
            let lit = false;
            if (frame?.all)
                lit = posts.every(
                    (post) => stepsAway(width, i, post) === stepsAway(width, props.data.spot, post)
                );
            else if (frame) lit = stepsAway(width, i, frame.post) === frame.need;
            return { tower, name, lit };
        });
    });
</script>
<style scoped lang="scss">
    .masks,
    .gallery .exhibits {
        display: flex;
        align-items: stretch;
        justify-content: center;
        width: 96%;
        gap: 1.5cqw;
        .spot {
            flex: 1;
            min-height: 0;
            min-width: 0;
            display: grid;
            grid-template: minmax(0, 1fr) auto/minmax(0, 1fr);
            gap: 3px;
            padding: 4px;
            background: #fffaf0;
            color: #304667;
            border: 0;
            border-radius: 10px;
            box-shadow: 0 3px 0 #2b395d55;
            text-align: center;
            span {
                font-size: clamp(12px, 3.6cqw, 18px);
            }
            &[aria-pressed='true'] {
                background: #ffe394;
                color: #553106;
                box-shadow: 0 0 0 2px #9f691b;
            }
        }
    }
    .masks {
        height: min(90%, 33cqw);
        .spot {
            background: #a3efdf;
            &:nth-child(2) {
                background: #cfc1ff;
            }
            &:nth-child(n + 3) {
                background: #455981;
                color: #fff;
            }
            &:last-child {
                background: #ffda84;
                color: #573710;
            }
        }
    }
    .map,
    .gallery {
        display: flex;
        align-items: center;
        justify-content: center;
        gap: min(3cqw, 4cqh);
        width: 98%;
        height: 96%;
        .clues {
            display: flex;
            gap: clamp(3px, 1.2cqw, 10px);
            font-size: clamp(12px, 3.6cqw, 18px);
            b {
                background: #fffc;
                border-radius: 8px;
                padding: 4px 7px;
                &.active {
                    background: #ffdd76;
                    color: #58361d;
                }
                &.failed {
                    background: #ffd3c1;
                    color: #903919;
                }
            }
        }
    }
    .map {
        .clues {
            flex-direction: column;
        }
        .land {
            display: grid;
            grid-template: repeat(var(--cols), minmax(0, 1fr)) / repeat(
                    var(--cols),
                    minmax(0, 1fr)
                );
            width: min(61cqw, 95cqh);
            aspect-ratio: 1;
            gap: 3px;
            .spot {
                display: grid;
                place-items: center;
                min-width: 0;
                min-height: 0;
                grid-template: minmax(0, 1fr) / minmax(0, 1fr);
                padding: 0;
                background: #fffbec;
                color: #69481c;
                border: 1px solid #bdac92;
                border-radius: 14%;
                box-shadow: none;
                &.lit {
                    background: #98dfb2;
                }
                &[aria-pressed='true'] {
                    box-shadow: inset 0 0 0 3px #ed8c1c;
                    background: #ffe17a;
                    color: #553106;
                }
            }
        }
    }
    .gallery {
        flex-direction: column;
        .clues {
            flex-wrap: wrap;
            justify-content: center;
        }
        .exhibits {
            height: min(60%, 38cqw);
            min-height: 0;
            .spot {
                max-width: 28cqw;
            }
        }
    }
    @container (max-height:170px) {
        .gallery {
            gap: 4px;
            .clues {
                font-size: 12px;
                gap: 3px;
                b {
                    padding: 2px 4px;
                }
            }
        }
    }
</style>
