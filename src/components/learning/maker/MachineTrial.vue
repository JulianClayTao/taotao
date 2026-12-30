<template>
    <!-- 沿节圆计算两轮中心距，齿形只做示意 -->
    <div v-if="kind === 'gear'" class="machine gears">
        <svg
            viewBox="0 0 500 270"
            role="img"
            :aria-label="'红轮' + data[0] + '齿，蓝轮' + state.teeth + '齿'"
        >
            <g
                v-for="(wheel, i) in wheels"
                :key="wheel.teeth + '-' + i"
                :transform="'translate(' + wheel.x + ' 129)'"
            >
                <g
                    :key="state.spins"
                    :style="{ '--turn': wheel.turn + 'turn' }"
                    :class="{ spin: state.spins > 0 }"
                >
                    <g :transform="'rotate(' + wheel.offset + ')'">
                        <path
                            v-for="n in wheel.teeth"
                            :key="n"
                            :transform="'rotate(' + (n * 360) / wheel.teeth + ')'"
                            :d="'M-12 ' + (6 - wheel.r) + 'l4-17h16l4 17Z'"
                            :fill="wheel.rim"
                        />
                        <circle :r="wheel.r - 7" :fill="wheel.rim" />
                        <circle
                            :r="wheel.r - 14"
                            :fill="wheel.color"
                            stroke="#fff9"
                            stroke-width="3"
                        />
                        <g v-if="wheel.r > 60">
                            <circle
                                v-for="n in 6"
                                :key="n"
                                :transform="'rotate(' + n * 60 + ')'"
                                :cy="-wheel.r * 0.58"
                                r="13"
                                :fill="wheel.rim"
                            />
                        </g>
                    </g>
                    <path
                        :d="'M0 0V' + (19 - wheel.r)"
                        stroke="#fff"
                        stroke-width="9"
                        stroke-linecap="round"
                    />
                    <circle r="17" fill="#ffde88" stroke="#ffeecd" stroke-width="4" />
                </g>
                <text text-anchor="middle" y="130" font-size="22" font-weight="bold" fill="white">
                    {{ wheel.teeth }} 齿
                </text>
            </g>
        </svg>
        <div class="controls">
            <button :disabled="state.won" @click="emit('act', 1)"
                >红轮{{ state.reverse ? '逆转' : '顺转' }} ⇄</button
            >
            <button :disabled="state.won" @click="emit('act', 2)">换蓝轮</button>
            <button class="sunny" :disabled="state.won" @click="emit('act', 0)"
                >转 {{ data[1] }} 圈</button
            >
        </div>
    </div>

    <!-- 量筒和量杯共用十二格刻度，但每格的单位不同 -->
    <div v-else class="machine gauge">
        <svg viewBox="0 0 520 330" :aria-label="rain ? '雨量筒' : '果汁量杯'" role="img">
            <g v-if="rain">
                <path d="M0 242Q105 150 240 241T520 217V330H0Z" fill="#6bc48d" />
                <path d="M0 301Q177 229 352 292T520 285V330H0Z" fill="#a8dc8b" />
                <g
                    v-for="n in 16"
                    :key="n"
                    :transform="
                        'translate(' + (20 + ((n * 59) % 489)) + ' ' + (27 + ((n * 83) % 192)) + ')'
                    "
                >
                    <path d="M0 0Q-14 18 0 18Q14 18 0 0" fill="#339dd0" opacity=".6" />
                </g>
            </g>
            <g v-else>
                <ellipse cx="287" cy="305" rx="199" ry="16" fill="#388ea324" />
                <path
                    d="M363 93Q476 78 441 185Q433 232 363 249"
                    stroke="#5ea6be"
                    stroke-width="24"
                    fill="none"
                />
                <circle cx="93" cy="251" r="52" fill="#ffac39" stroke="#e87b2e" stroke-width="4" />
                <path d="M93 199Q64 150 30 181Q64 211 93 199" fill="#489e6d" />
            </g>
            <path
                d="M163 30V301H357V30"
                stroke="#387f96"
                stroke-width="8"
                fill="#ffffffc7"
                stroke-linejoin="round"
            />
            <rect
                x="168"
                y="57"
                width="184"
                height="240"
                :fill="rain ? '#37bde2' : '#ffae4c'"
                :style="{ transform: 'scaleY(' + state.value / 12 + ')' }"
                class="liquid"
            />
            <path d="M170 31h180" stroke="#458dad" stroke-width="6" stroke-linecap="round" />
            <g v-for="n in 13" :key="n" :transform="'translate(165 ' + (297 - (n - 1) * 20) + ')'">
                <path :d="n % 2 ? 'M0 0H37' : 'M0 0H20'" stroke="#1d6985" stroke-width="4" />
                <text v-if="n % 2" x="47" y="6" fill="#1d465c" font-size="20" font-weight="700">
                    {{ (n - 1) * (rain ? 1 : 10) }}
                </text>
            </g>
            <text
                x="310"
                y="87"
                text-anchor="middle"
                fill="#1f556e"
                font-size="18"
                font-weight="700"
            >
                {{ rain ? '毫米' : '毫升' }}
            </text>
            <g :transform="'translate(260 ' + (297 - data[1] * 20) + ')'">
                <path d="M-114 0H121" stroke-dasharray="8 7" stroke="#bf4243" stroke-width="4" />
                <path d="M105 0l26-12v24Z" fill="#ce4343" />
                <text
                    x="137"
                    y="6"
                    font-size="20"
                    font-weight="bold"
                    fill="#a02d2d"
                    stroke="white"
                    stroke-width="4"
                    paint-order="stroke"
                >
                    目标
                </text>
            </g>
        </svg>
        <div class="controls">
            <button
                v-for="v in amounts"
                :key="v"
                :disabled="state.won"
                :class="{ sunny: v > 0 }"
                @click="emit('act', v)"
            >
                {{ v < 0 ? '舀出' : addLabel }} {{ Math.abs(v) * (rain ? 1 : 10) }}
            </button>
        </div>
    </div>
</template>
<script setup>
    import { computed } from 'vue';

    import { gearTurns } from '@/utils/learning/maker/trial';

    const props = defineProps({ kind: String, data: Array, state: Object });
    const rain = props.kind === 'rain';
    const addLabel = rain ? '下雨' : '加水';
    const amounts = props.data[2] === 1 ? [-1, 1] : [-1, 1, props.data[2]];
    const emit = defineEmits(['act']);
    const wheels = computed(() => {
        const [red, turns] = props.data;
        const blue = props.state.teeth;
        const step = 92 / Math.max(red, blue);
        return [
            {
                x: 250 - blue * step,
                teeth: red,
                r: red * step,
                rim: '#db563d',
                color: '#fc8b5d',
                offset: 0,
                turn: props.state.reverse ? -turns : turns
            },
            {
                x: 250 + red * step,
                teeth: blue,
                r: blue * step,
                rim: '#2686b6',
                color: '#5bcae5',
                offset: 180 / blue,
                turn: gearTurns(props.data, props.state)
            }
        ];
    });
</script>
<style scoped lang="scss">
    .machine {
        width: 100%;
        height: 100%;
        display: grid;
        grid-template-rows: minmax(0, 1fr) auto;
        svg {
            height: 100%;
            width: 100%;
        }
        .liquid {
            transform-origin: 168px 297px;
            transition: transform 0.32s;
        }
        .spin {
            animation: turn 2.2s ease-in-out both;
        }
        .controls {
            display: flex;
            justify-content: center;
            gap: 5px;
            padding: 6px;
            button {
                padding: 6px clamp(5px, 1.6cqw, 15px);
                font-size: clamp(12px, 3.8cqw, 18px);
                min-height: 33px;
            }
        }
        @container (max-height:160px) {
            .controls {
                padding: 2px;
            }
        }
        @media (prefers-reduced-motion: reduce) {
            .liquid {
                transition: none;
            }
            .spin {
                animation: none;
                transform: rotate(var(--turn));
            }
        }
    }
    @keyframes turn {
        from {
            transform: rotate(0);
        }
        to {
            transform: rotate(var(--turn));
        }
    }
</style>
