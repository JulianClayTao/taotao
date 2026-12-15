<template>
    <!-- 草场复用于关卡、地图编辑和试玩，预览不改变运行进度 -->
    <div class="meadow" :class="[theme, { editing, won, teleport }]">
        <div
            class="field"
            :style="{ '--cols': width, '--rows': puzzle.length }"
            :role="editing || predicting ? 'group' : 'img'"
            :aria-label="description"
        >
            <div
                v-for="(cell, i) in cells"
                :key="i"
                class="square"
                :class="{
                    water: cell === '~',
                    visited: route.includes(i),
                    'ice-tile': cell === 'I',
                    star: cell === '*',
                    shining: board?.lights.has(i),
                    miss: miss === i
                }"
            >
                <button
                    v-if="editing || predicting"
                    :aria-label="boardAction.label(i, cell)"
                    @click="emit(predicting ? 'guess' : 'paint', i)"
                ></button>
                <BoardTile
                    v-if="board && (board.box === i || features[cell])"
                    :tile="cell"
                    :box="board.box === i"
                    :lit="board.lights.has(i)"
                    :unlocked="board.key"
                />
                <svg v-else-if="cell === '~'" viewBox="0 0 80 80">
                    <path
                        d="M8 32q8 8 16 0t16 0t16 0t16 0M26 48q8 8 16 0t16 0"
                        stroke="#d6fafe"
                        stroke-width="4"
                        stroke-linecap="round"
                        fill="none"
                    />
                </svg>
                <svg v-else-if="cell === 'C' && !collected.has(i)" viewBox="0 0 80 80">
                    <path
                        d="M49 30Q30 4 46 8L52 21Q65 -1 69 10L59 24Q82 17 74 29L55 34"
                        fill="#269258"
                        stroke="#257452"
                        stroke-width="2"
                    />
                    <path
                        d="M9 69Q14 41 33 24C48 12 69 34 57 48Q36 65 9 69Z"
                        fill="#ff9a2c"
                        stroke="#af5025"
                        stroke-width="3"
                    />
                    <path
                        d="m26 35 9 7m4 15-6-7"
                        stroke="#ca5d20"
                        stroke-width="4"
                        stroke-linecap="round"
                    />
                    <path
                        d="m39 27 5 -1"
                        stroke="#ffeb9e"
                        stroke-width="5"
                        stroke-linecap="round"
                    />
                </svg>
                <svg
                    v-else-if="cell === 'H'"
                    viewBox="0 0 80 80"
                    stroke="#88462b"
                    stroke-width="3"
                    stroke-linejoin="round"
                >
                    <path d="M51 28V11H61V28M12 34H68V69H12Z" fill="#ffe5a3" />
                    <path d="M4 35 39 7 76 35 70 43 39 20 10 43Z" fill="#ef6d53" />
                    <path d="M29 69V52a11 11 0 0 1 22 0V69" fill="#689cca" />
                    <circle cx="44" cy="57" r="3" fill="#fff198" stroke="none" />
                </svg>
                <svg v-else-if="cell === 'F'" viewBox="0 0 80 80">
                    <path
                        d="M39 63Q11 61 12 46Q31 43 39 57Q54 40 67 45Q63 60 39 63"
                        fill="#249963"
                    />
                    <g fill="#ff88ac" stroke="#bf3e75" stroke-width="2">
                        <path
                            d="M40 18C42 -2 68 9 57 26C81 23 74 52 56 44C69 62 40 72 40 53C32 73 9 56 24 44C2 49 2 21 23 26C9 10 35 -1 40 18Z"
                        />
                        <circle cx="40" cy="35" r="11" fill="#ffe374" />
                    </g>
                </svg>
                <i v-else-if="route.includes(i)"></i>
                <svg v-else-if="i % 3 !== 1" class="sprig" viewBox="0 0 48 48">
                    <path d="M24 38Q20 13 7 15Q9 28 24 38Q38 31 40 17Q26 19 24 38" fill="#7ebc6e" />
                    <circle v-if="i % 2 === 1" cx="23" cy="12" r="8" fill="#fff9cc" />
                </svg>
            </div>
            <!-- 预览只画孩子排好的路线，不提前采摘或计星 -->
            <svg
                v-if="preview"
                class="plan"
                :viewBox="'0 0 ' + width + ' ' + puzzle.length"
                fill="none"
                aria-hidden="true"
            >
                <path
                    :d="preview.path"
                    stroke="#fff8d6"
                    stroke-width=".13"
                    stroke-linejoin="round"
                />
                <path
                    :d="preview.path"
                    stroke="#246a60"
                    stroke-width=".075"
                    stroke-linejoin="round"
                    stroke-dasharray=".12 .075"
                />
                <circle
                    :cx="preview.x"
                    :cy="preview.y"
                    r=".35"
                    stroke="#fff8d6"
                    stroke-width=".12"
                />
                <circle
                    :cx="preview.x"
                    :cy="preview.y"
                    r=".35"
                    :stroke="preview.blocked ? '#c32d3b' : '#246a60'"
                    stroke-width=".07"
                />
            </svg>
            <img
                class="bunny"
                src="@/assets/learning/buddy.svg"
                alt=""
                :style="{
                    transform:
                        'translate(' +
                        (at % width) * 100 +
                        '%,' +
                        Math.floor(at / width) * 100 +
                        '%)'
                }"
            />
        </div>
    </div>
</template>
<script setup>
    import { computed } from 'vue';

    import BoardTile from './coding/BoardTile.vue';

    import { terrain, features } from '@/config/coding';

    const props = defineProps({
        puzzle: { type: Array, required: true },
        route: { type: Array, required: true },
        collected: { type: Set, required: true },
        board: Object,
        theme: String,
        teleport: Boolean,
        preview: Object,
        editing: Boolean,
        predicting: Boolean,
        miss: Number,
        won: Boolean
    });
    const emit = defineEmits(['paint', 'guess']);
    const width = computed(() => props.puzzle[0].length);
    const cells = computed(() => props.puzzle.join(''));
    const at = computed(() => props.route.at(-1));
    const description = computed(() =>
        props.puzzle
            .map(
                (row, i) =>
                    '第' +
                    (i + 1) +
                    '行，' +
                    [...row].map((cell) => terrain[cell] ?? features[cell]).join('，')
            )
            .join('。')
    );

    const boardAction = {
        label(i, cell) {
            let name = terrain[cell] ?? features[cell];
            if (props.predicting) {
                if (cell === 'S' || cell === 'B' || props.collected.has(i)) name = terrain['.'];
                if (props.board?.box === i) name = features.B;
                if (i === at.value) name = '小兔，留在原地';
            }
            return (
                '第' +
                (Math.floor(i / width.value) + 1) +
                '行，第' +
                ((i % width.value) + 1) +
                '列，' +
                name
            );
        }
    };
</script>
<style scoped lang="scss">
    .meadow {
        container-type: size;
        position: relative;
        display: grid;
        place-items: center;
        isolation: isolate;
        background:
            linear-gradient(#fff7c619, #387c4012),
            url('@/assets/learning/hills.webp') center/cover;
        overflow: hidden;
        border-radius: calc(var(--curve) * 0.8);
        &.ice,
        &.portal,
        &.light,
        &.box,
        &.key,
        &.mix {
            background: var(--sky);
            &::before,
            &::after {
                content: '';
                position: absolute;
                inset: 0;
                z-index: -1;
                pointer-events: none;
            }
            &::before {
                background:
                    radial-gradient(circle at 15% 12%, #fffacc 0 5%, transparent 5.4%),
                    radial-gradient(#fff9 1.5px, transparent 2px) 0 0/49px 47px,
                    radial-gradient(#fff9 1px, transparent 1.5px) 0 0/31px 34px;
            }
            &::after {
                background: linear-gradient(#ffffff90, #ffffff38);
                clip-path: polygon(
                    0 51%,
                    9% 38%,
                    23% 68%,
                    38% 61%,
                    54% 74%,
                    70% 60%,
                    83% 71%,
                    94% 40%,
                    100% 55%,
                    100% 100%,
                    0 100%
                );
            }
            .field {
                background: var(--seam);
                box-shadow:
                    0 0 0 5px #fffcdd,
                    0 10px 0 3px var(--seam),
                    0 16px 26px #28214259;
            }
            .field .square {
                background: var(--tile);
                &.water {
                    background: #319fc3;
                }
                &.miss::after {
                    content: '×';
                    position: absolute;
                    inset: 0;
                    border-radius: 18%;
                    display: grid;
                    place-items: center;
                    background: #ffe3c6ce;
                    color: #a83816;
                    font: bold calc(var(--unit) * 0.6)/1 system-ui;
                    pointer-events: none;
                    z-index: 3;
                }
                &.visited {
                    background: #f8d589;
                }
                &.ice-tile {
                    background: linear-gradient(135deg, #68caf7, #2d92cb);
                }
                &.star {
                    background: #364267;
                }
                &.shining {
                    background: #ca8628;
                }
            }
        }
        &.ice {
            --sky: linear-gradient(160deg, #5696d6, #cbecf6);
            --tile: linear-gradient(#fff, #afdae9);
            --seam: #6097bd;
        }
        &.portal,
        &.light {
            --sky: radial-gradient(ellipse at bottom, #7662b4, #1c2147);
            --tile: linear-gradient(#c4bbf7, #9891d6);
            --seam: #544584;
        }
        &.light {
            --sky: linear-gradient(135deg, #12364c, #217676);
            --tile: linear-gradient(#96e8d3, #56bda4);
            --seam: #264d62;
        }
        &.box,
        &.key {
            --sky: linear-gradient(150deg, #e0a66c, #fff2ac);
            --tile: linear-gradient(#ffebb6, #f3c88f);
            --seam: #ba844c;
        }
        &.key {
            --sky: linear-gradient(#85d5be, #ffe680);
            --tile: linear-gradient(#e6f2a2, #cadf84);
            --seam: #729858;
        }
        &.mix {
            --sky: linear-gradient(125deg, #948acb, #e7a4b6, #ffcf87);
            --tile: linear-gradient(#fff5ec, #f6c3c7);
            --seam: #a05e84;
        }
        &.teleport .field .bunny {
            transition: none;
        }
        &.won .field {
            box-shadow:
                0 0 0 6px #ffdc58,
                0 0 0 10px #fffad6,
                0 12px 18px #67471555;
        }
        &.editing .field .bunny {
            transition: none;
        }
        .field {
            --unit: min(92cqw / var(--cols), 87cqh / var(--rows));
            position: relative;
            top: -0.6%;
            display: grid;
            grid-template-columns: repeat(var(--cols), var(--unit));
            grid-auto-rows: var(--unit);
            border-radius: calc(var(--unit) * 0.2);
            background: #70a864;
            box-shadow:
                0 0 0 4px #fcf6c3,
                0 7px 0 3px #b67c48,
                0 15px 20px #293e2961;
            .square {
                display: grid;
                place-items: center;
                position: relative;
                margin: 1.7%;
                button {
                    position: absolute;
                    inset: 0;
                    padding: 0;
                    min-height: 0;
                    background: transparent;
                    z-index: 2;
                    cursor: crosshair;
                    border: 0;
                    box-shadow: none;
                    &:hover,
                    &:focus-visible {
                        background: #fff8;
                        outline: 2px solid var(--accent);
                        outline-offset: -2px;
                    }
                }
                border-radius: 18%;
                background: linear-gradient(#dcf7a4, #abdb75);
                box-shadow: inset 0 2px #ffffff99;
                &.water {
                    background: linear-gradient(#54b8da, #81e4e3);
                }
                &.visited {
                    background: #ffe0a1;
                }
                svg {
                    width: 88%;
                    height: 88%;
                    filter: drop-shadow(0 3px 2px #463a2922);
                }
                .sprig {
                    width: 35%;
                    opacity: 0.85;
                }
                i {
                    width: 25%;
                    height: 25%;
                    background: #e8a255;
                    border-radius: 50%;
                }
            }
            .plan {
                position: absolute;
                inset: 0;
                width: 100%;
                height: 100%;
                pointer-events: none;
            }
            .bunny {
                position: absolute;
                pointer-events: none;
                top: 0;
                left: 0;
                width: var(--unit);
                height: var(--unit);
                filter: drop-shadow(0 4px 2px #39322240);
                @media (prefers-reduced-motion: no-preference) {
                    transition: transform 0.24s ease-in-out;
                }
            }
        }
    }
</style>
