<template>
    <!-- 天空、岸线和刻度共用一个坐标系，停靠点直接在小岛上操作 -->
    <div class="river" :class="{ pond }">
        <svg class="sky" viewBox="0 0 600 260" preserveAspectRatio="none" aria-hidden="true">
            <path
                v-for="(x, i) in [32, 288, 408]"
                :key="i"
                d="M0 26Q-3 7 20 11Q31 -12 54 11Q80 8 80 26Z"
                :transform="'translate(' + x + ' ' + (i % 2 ? 37 : 12) + ')'"
                fill="#fffc"
            />
            <path d="M0 175Q64 78 185 154Q270 67 392 143Q477 73 600 162V180H0" fill="#7fc3af" />
            <path d="M0 152Q65 98 211 173Q354 123 448 172Q536 114 600 149V180H0" fill="#69af79" />
            <path d="M0 175Q182 166 340 175T600 175V260H0Z" fill="#66cdd5" />
            <path
                v-for="n in 11"
                :key="n"
                :d="'M' + (n * 47 - 20) + ' ' + (221 + (n % 3) * 14) + 'h22'"
                stroke="#d4f5e8"
                stroke-width="4"
                stroke-linecap="round"
            />
        </svg>
        <div class="meter">
            <template v-if="pond"
                >已跳 {{ frame ? cursor : v.length - 1 }} 次 · 采花 {{ caught }} /
                {{ flowers }}</template
            >
            <template v-else
                >能量 {{ frame?.fuel ?? data.fuel }} / {{ data.fuel
                }}<i
                    v-for="n in data.fuel"
                    :key="n"
                    :class="{ full: n <= (frame?.fuel ?? data.fuel) }"
                ></i
            ></template>
        </div>
        <div class="line" :style="{ '--n': nodes.length }">
            <!-- 跳跃和飞行的位置由当前操作或回放帧给出 -->
            <div class="hero" :style="{ '--pos': pos }">
                <svg
                    :key="pos"
                    viewBox="0 0 108 90"
                    :preserveAspectRatio="pond ? 'xMidYMax meet' : 'xMidYMid meet'"
                    aria-hidden="true"
                    stroke="#245647"
                    stroke-width="3.5"
                    stroke-linejoin="round"
                >
                    <g v-if="pond">
                        <ellipse cx="55" cy="68" rx="39" ry="18" fill="#7fc846" />
                        <path d="M16 79Q4 59 22 59L38 75M91 79Q107 56 87 58L74 76" fill="#a3df5d" />
                        <ellipse cx="54" cy="69" rx="22" ry="14" fill="#ffe691" stroke="none" />
                        <rect x="13" y="18" width="82" height="45" rx="24" fill="#9edf59" />
                        <g v-for="x in [32, 76]" :key="x">
                            <circle :cx="x" cy="19" r="15" fill="#fffde7" />
                            <circle :cx="x + 3" cy="20" r="7" fill="#24403c" stroke="none" />
                            <circle :cx="x + 5" cy="17" r="2" fill="white" stroke="none" />
                            <ellipse :cx="x" cy="43" rx="8" ry="4" fill="#ff9f7d" stroke="none" />
                        </g>
                        <path d="M43 41Q54 54 66 41" stroke-linecap="round" fill="none" />
                    </g>
                    <g v-else stroke="#334862">
                        <path d="M79 46L104 54L76 62" fill="#fc9d41" />
                        <path
                            d="M32 49Q40 55 50 34C72 10 100 42 82 65Q68 90 33 68L5 72L19 58L6 39Z"
                            fill="#fffce8"
                        />
                        <path
                            :key="cursor"
                            class="wing"
                            d="M59 54Q34 62 20 8Q66 19 64 47Z"
                            fill="#7089be"
                        />
                        <circle cx="71" cy="40" r="4" />
                        <ellipse cx="71" cy="53" rx="6" ry="3" fill="#ffba9f" stroke="none" />
                    </g>
                </svg>
            </div>
            <div v-for="(item, i) in nodes" :key="i" class="station">
                <span v-if="!pond && i" class="cost">−{{ data.cost[i - 1] }}</span>
                <svg
                    v-if="pond"
                    viewBox="0 0 76 72"
                    :aria-label="i + '格，' + tiles[item]"
                    role="img"
                >
                    <path
                        v-if="item !== '~'"
                        d="M36 43L69 34C54 12 -2 20 4 43S71 67 72 42Z"
                        :fill="visited.includes(i) ? '#fff380' : '#80d277'"
                        stroke="#267659"
                        stroke-width="3"
                    />
                    <path
                        v-else
                        d="M9 47Q20 37 33 47T63 47"
                        fill="none"
                        stroke="white"
                        stroke-width="4"
                    />
                    <g
                        v-if="item === 'o' && !visited.includes(i)"
                        stroke="#b54c66"
                        stroke-width="2"
                    >
                        <circle
                            v-for="n in 5"
                            :key="n"
                            :transform="'rotate(' + n * 72 + ' 38 27)'"
                            cx="38"
                            cy="16"
                            r="10"
                            fill="#ff95af"
                        />
                        <circle cx="38" cy="27" r="9" fill="#ffdb55" />
                    </g>
                    <path
                        v-if="item === 'o' && visited.includes(i)"
                        d="M23 36l10 10 20-23"
                        stroke="#176452"
                        stroke-width="6"
                        fill="none"
                        stroke-linecap="round"
                    />
                    <path
                        v-if="item === 'F'"
                        d="M26 49V2L65 14L26 26"
                        stroke="#813c32"
                        stroke-width="4"
                        fill="#ff785c"
                    />
                </svg>
                <button
                    v-else-if="i && i < nodes.length - 1"
                    class="spot"
                    :aria-label="i + '号岛，补充' + item + '格'"
                    :aria-pressed="!!v[i - 1]"
                    :disabled="state.won"
                    :data-action="i - 1"
                    @click="emit('act', i - 1)"
                >
                    <svg viewBox="0 0 88 56" aria-hidden="true">
                        <ellipse
                            cx="44"
                            cy="38"
                            rx="41"
                            ry="14"
                            fill="#ffdb92"
                            stroke="#a97246"
                            stroke-width="2"
                        />
                        <ellipse cx="44" cy="31" rx="35" ry="11" fill="#8acf60" />
                        <path
                            d="M23 31V2M33 31V12M62 32V9"
                            stroke="#42824c"
                            stroke-width="5"
                            stroke-linecap="round"
                        />
                        <path
                            d="M24 14Q6 5 13 23Q25 30 24 14M62 23Q80 2 79 20Q78 31 62 23"
                            fill="#79bb4e"
                        />
                    </svg>
                    <span>{{ v[i - 1] ? '✓' : '' }}+{{ item }}</span>
                </button>
                <b v-else>{{ i ? '家' : '始' }}</b>
                <small v-if="pond">{{ i }}</small>
            </div>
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
    const tiles = { o: '花', S: '起点', F: '终点', '~': '水', '.': '荷叶' };
    const pond = props.kind === 'leap';
    const nodes = pond ? props.data.pond.split('') : [0, ...props.data.food, 0];
    const flowers = nodes.filter((n) => n === 'o').length;
    const emit = defineEmits(['act']);
    const v = computed(() => props.state.values);
    const pos = computed(() => props.frame?.pos ?? (pond ? v.value.at(-1) : 0));
    const visited = computed(() => (props.frame ? v.value.slice(0, props.cursor + 1) : v.value));
    const caught = computed(() => visited.value.filter((i) => nodes[i] === 'o').length);
</script>
<style scoped lang="scss">
    .river {
        width: 100%;
        height: 100%;
        position: relative;
        &::before {
            content: '';
            position: absolute;
            right: 11%;
            top: 6%;
            width: min(13cqw, 26cqh);
            aspect-ratio: 1;
            border-radius: 50%;
            background: #fff4a8;
            box-shadow: 0 0 0 6px #fff3af44;
        }
        .sky {
            position: absolute;
            inset: 0;
        }
        .meter {
            position: absolute;
            top: 3%;
            left: 3%;
            padding: 3px 8px;
            border-radius: 10px;
            background: #fffe;
            display: flex;
            align-items: center;
            gap: 3px;
            font-size: clamp(12px, 3.2cqw, 17px);
            i {
                width: 0.65em;
                height: 1em;
                border-radius: 2px;
                background: #cad8da;
                &.full {
                    background: #269770;
                }
            }
        }
        .line {
            position: absolute;
            inset: 0 2%;
            display: grid;
            grid-template-columns: repeat(var(--n), minmax(0, 1fr));
            align-items: end;
        }
        .hero {
            width: calc(100% / var(--n));
            height: 33%;
            position: absolute;
            left: 0;
            bottom: 48%;
            transform: translateX(calc(100% * var(--pos)));
            z-index: 1;
            pointer-events: none;
            @media (prefers-reduced-motion: no-preference) {
                transition: transform 0.35s;
                .wing {
                    transform-origin: 59px 52px;
                    animation: flap 0.47s ease-in-out;
                }
            }
        }
        .station {
            position: relative;
            height: 44%;
            display: grid;
            justify-items: center;
            align-items: center;
            .cost {
                position: absolute;
                top: -17%;
                left: 0;
                transform: translateX(-50%);
                color: #944529;
                background: #fff9db;
                padding: 1px 4px;
                border-radius: 6px;
                z-index: 2;
            }
            b {
                display: grid;
                place-items: center;
                background: #ffefb5;
                color: #6e4220;
                border: 2px solid white;
                border-radius: 50%;
                width: 2.1em;
                height: 2.1em;
            }
            .spot {
                display: grid;
                place-items: center;
                grid-template-rows: minmax(0, 1fr) auto;
                height: 96%;
                width: 94%;
                min-height: 0;
                padding: 1px 0 2px;
                color: #205245;
                background: #f4fff3cc;
                border: 2px solid white;
                border-radius: 13px;
                font-size: clamp(12px, 3.3cqw, 19px);
                &[aria-pressed='true'] {
                    background: #ffea99;
                    border-color: #946227;
                    color: #6c441a;
                }
            }
        }
        &.pond {
            .hero {
                bottom: calc(19.5% + 0.55em);
                width: calc(100% / var(--n) + 4%);
                left: -2%;
                transform: translateX(calc((96cqw / var(--n)) * var(--pos)));
                @media (prefers-reduced-motion: no-preference) {
                    transition: transform 0.35s ease-in-out;
                    svg {
                        animation: hop 0.35s ease-out;
                    }
                }
            }
            .station {
                grid-template-rows: minmax(0, 1fr) auto;
                height: 39%;
                svg {
                    align-self: center;
                }
                padding-bottom: 2px;
                small {
                    font-size: clamp(12px, 3.1cqw, 16px);
                }
            }
        }
    }
    @keyframes hop {
        50% {
            transform: translateY(-55%) rotate(-7deg);
        }
    }
    @keyframes flap {
        50% {
            transform: rotate(-60deg);
        }
    }
</style>
