<template>
    <!-- 地图复用编程课的实际运行轨迹。草地、水面、冰桥分层绘制 -->
    <div v-if="task.kind === 'route'" class="trail">
        <div class="map">
            <div
                v-for="(tile, i) in cells"
                :key="i"
                :class="{ water: tile === '~', ice: tile === 'I', visited: visited.includes(i) }"
            >
                <WordPicture v-if="tile === 'C' && !visited.includes(i)" :index="29" />
                <WordPicture v-if="tile === 'H'" :index="38" />
                <span v-if="tile === '~'">﹏</span>
                <span v-if="tile === 'I'">❄</span>
            </div>
            <img
                class="bunny"
                :style="{
                    transform:
                        'translate(' + (at % 5) * 100 + '%,' + Math.floor(at / 5) * 100 + '%)'
                }"
                src="@/assets/learning/buddy.svg"
                alt="小兔"
            />
        </div>
        <div class="code">
            <b v-for="(item, i) in task.steps" :key="i" :class="{ filled: answers[i] }">{{
                answers[i] || '·'
            }}</b>
        </div>
    </div>

    <!-- 各种图案使用同一个小调色盘，完成后颜料铺到指定图案上 -->
    <div v-else-if="task.kind === 'ink'" class="paint">
        <svg
            viewBox="0 0 200 172"
            stroke="#344d5c"
            stroke-linejoin="round"
            stroke-linecap="round"
            stroke-width="4"
            aria-hidden="true"
        >
            <g :fill="paint" class="pigment">
                <g v-if="task.motif === 0">
                    <path
                        d="M100 90V161M100 143Q73 146 59 118Q92 113 100 143M100 152Q104 126 143 126Q133 153 100 152"
                        fill="#83c489"
                    />
                    <ellipse
                        v-for="n in 6"
                        :key="n"
                        cx="100"
                        cy="38"
                        rx="19"
                        ry="31"
                        :transform="'rotate(' + 60 * n + ' 100 67)'"
                    />
                    <circle cx="100" cy="67" r="24" fill="#ffdc78" />
                    <path d="M90 62v3m20 -3v3m-15 9q5 4 10 0" fill="none" />
                </g>
                <g v-else-if="task.motif === 1">
                    <path d="M92 108Q125 120 85 143T126 164" fill="none" />
                    <path d="M100 6L173 49L94 122L26 49Z" />
                    <path d="M100 6L94 122M26 49H173" fill="none" />
                    <path d="M74 122L106 139V119L74 140Z" fill="#ffcf60" />
                </g>
                <g v-else-if="task.motif === 2">
                    <path d="M100 8V141a15 15 0 0 0 30 0" fill="none" stroke-width="9" />
                    <path
                        d="M12 104A88 88 0 0 1 188 104Q166 81 144 104Q122 81 100 104Q78 81 56 104Q34 81 12 104Z"
                    />
                    <path d="M56 104Q60 39 100 16Q140 39 144 104" fill="none" />
                </g>
                <g v-else-if="task.motif === 3">
                    <path d="M80 113L85 135H115L120 113" fill="none" />
                    <path d="M79 117C22 65 40 7 100 7S178 65 121 117Z" />
                    <path d="M89 117Q57 30 100 7Q143 30 111 117" fill="none" />
                    <path d="M78 135H122L116 164H84Z" fill="#fdc885" />
                </g>
                <g v-else-if="task.motif === 4">
                    <path d="M65 85Q30 48 9 50Q25 85 9 123Q32 122 65 85Z" />
                    <path d="M50 85Q93 -7 169 57Q206 89 161 119Q96 168 50 85Z" />
                    <path d="M107 79Q77 84 92 106Q99 101 107 79" fill="#ffcf60" />
                    <circle cx="147" cy="70" r="7" fill="#344d5c" />
                    <path d="M146 93q7 9 14 0" fill="none" />
                </g>
                <g v-else>
                    <path d="M34 68H166V152H34Z" fill="#fff6df" />
                    <path d="M10 78L100 9L190 78Z" />
                    <path d="M58 152V104a15 15 0 0 1 30 0V152Z" />
                    <path d="M109 96H146V133H109Z" fill="#b3ece8" />
                    <path d="M127 96V133M109 114H146" fill="none" />
                </g>
            </g>
        </svg>
        <div class="palette">
            <b>{{ motifs[task.motif] }} · {{ task.level ? '调色盘' : '涂一涂' }}</b>
            <div class="pots">
                <template v-for="(step, i) in task.steps" :key="i">
                    <span v-if="i">+</span>
                    <i :style="{ background: gameAction.swatch(answers[i]) }">{{
                        answers[i] ? '' : '?'
                    }}</i>
                </template>
                <span>→</span>
                <i :style="{ background: task.fill }" />
            </div>
            <small>目标颜色</small>
        </div>
    </div>

    <!-- 记忆关可以自己决定观察多久；规律关用两排一一对应 -->
    <div v-else class="racks" :class="{ repeat: task.kind === 'pattern' }">
        <div class="rack" v-for="n in task.visible.length ? 2 : 0" :key="n">
            <div v-for="(name, i) in cycle" :key="i" class="tile"
                ><WordPicture :index="pictureIndex(task.set, name)"
            /></div>
        </div>
        <div class="rack">
            <div
                v-for="(name, i) in task.targets"
                :key="i"
                class="tile"
                :class="{ current: !watching && i === answers.length }"
                :style="{ '--wait': i * 0.28 + 's' }"
            >
                <WordPicture v-if="watching || answers[i]" :index="pictureIndex(task.set, name)" />
                <b v-else>{{ i + 1 }}</b>
            </div>
            <div
                v-for="i in Math.max(0, cycle.length - task.targets.length)"
                :key="'end' + i"
                class="tile after"
                >…</div
            >
        </div>
    </div>
</template>
<script setup>
    import { computed } from 'vue';

    import WordPicture from '../WordPicture.vue';

    import { motifs, paints } from '@/config/challengePaths';
    import { pictureIndex } from '@/utils/learning/challenges/games';

    const props = defineProps({
        task: { type: Object, required: true },
        answers: { type: Array, required: true },
        watching: Boolean
    });
    const { task } = props;
    const cells = task.map?.join('');
    const cycle = task.visible?.slice(0, task.visible.length / 2);
    const visited = computed(() => task.trail.slice(0, props.answers.length + 1));
    const at = computed(() => visited.value.at(-1));
    const paint = computed(() =>
        props.answers.length === task.steps.length ? task.fill : '#fffef8'
    );

    const gameAction = {
        swatch(name) {
            return paints.find(([label]) => label === name)?.[1] ?? 'white';
        }
    };
</script>
<style scoped lang="scss">
    .trail,
    .paint,
    .racks {
        width: 97%;
        height: 97%;
        display: grid;
        place-items: center;
        gap: 1.5cqh;
    }
    .trail {
        grid-template: minmax(0, 1fr) auto/minmax(0, 1fr);
        .map {
            display: grid;
            grid-template: repeat(5, 1fr) / repeat(5, 1fr);
            position: relative;
            width: min(91cqw, 80cqh);
            aspect-ratio: 1;
            border-radius: 7%;
            overflow: hidden;
            box-shadow: 0 4px #3665524a;
            div {
                background: #b3e285;
                display: grid;
                place-items: center;
                min-height: 0;
                min-width: 0;
                border: 1px solid #ffffff80;
                position: relative;
                border-radius: 8%;
                &:nth-child(odd) {
                    background: #c8ee9d;
                }
                &.water {
                    background: #5ab9dd;
                    color: #bcf4f6;
                }
                &.ice {
                    background: #b7f0fb;
                    color: #4687af;
                }
                &.visited::after {
                    content: '';
                    width: 25%;
                    aspect-ratio: 1;
                    border-radius: 50%;
                    background: #3a965b;
                    position: absolute;
                }
                span {
                    position: absolute;
                    font-size: min(7cqw, 6cqh);
                }
                svg {
                    position: absolute;
                    width: 90%;
                    height: 90%;
                    overflow: hidden;
                    z-index: 1;
                }
            }
            .bunny {
                width: 20%;
                height: 20%;
                position: absolute;
                top: 0;
                left: 0;
                z-index: 2;
                filter: drop-shadow(0 2px 2px #27443655);
            }
        }
        .code {
            display: flex;
            gap: 1cqw;
            b {
                background: white;
                box-shadow: 0 2px #d8e7eb;
                font-size: min(7cqw, 10cqh);
                border-radius: 22%;
                width: min(11cqw, 14cqh);
                &.filled {
                    background: #ffe194;
                }
            }
        }
    }
    .paint {
        display: flex;
        justify-content: space-evenly;
        align-items: center;
        > svg {
            width: min(50%, 98cqh);
            max-height: 95%;
        }
        .palette {
            display: grid;
            gap: 2cqh;
            text-align: right;
            b {
                font-size: min(5cqw, 8cqh);
            }
            small {
                font-size: clamp(12px, 4cqh, 20px);
            }
            .pots {
                display: flex;
                align-items: center;
                gap: 1cqw;
                font-size: min(5cqw, 8cqh);
                i {
                    width: min(10cqw, 16cqh);
                    aspect-ratio: 1;
                    display: grid;
                    place-items: center;
                    box-shadow: 0 3px #2145543b;
                    border-radius: 50%;
                    border: 3px solid white;
                }
            }
        }
    }
    .racks {
        align-content: center;
        .rack {
            display: flex;
            gap: 1.4cqw;
            .tile {
                width: min(22cqw, 54cqh);
                aspect-ratio: 1;
                display: grid;
                place-items: center;
                border-radius: 22%;
                background: #fffdf6;
                box-shadow: 0 3px #b5cbbf;
                font-size: min(9cqw, 12cqh);
                color: #7e978c;
                svg {
                    width: 92%;
                    height: 92%;
                    overflow: hidden;
                }
                &.current {
                    background: #ffe4a3;
                    outline: 3px dashed #db872e;
                }
                &.after {
                    opacity: 0.5;
                }
            }
        }
        &.repeat .tile {
            width: min(20cqw, 28cqh);
        }
    }
    @container (aspect-ratio < 1) {
        .paint {
            flex-direction: column;
            > svg {
                width: 70%;
                max-height: 62%;
            }
            .palette {
                gap: 1cqh;
                b {
                    font-size: 6cqw;
                }
                .pots i {
                    width: 14cqw;
                }
            }
        }
    }
    @media (prefers-reduced-motion: no-preference) {
        .map .bunny {
            transition: transform 0.28s ease-in-out;
        }
        .pigment {
            transition: fill 0.5s ease;
        }
        .tile svg,
        .pots i {
            animation: appear 0.34s var(--wait, 0s) both;
        }
        @keyframes appear {
            from {
                opacity: 0.1;
                transform: translateY(-10%) scale(0.8);
            }
        }
    }
</style>
