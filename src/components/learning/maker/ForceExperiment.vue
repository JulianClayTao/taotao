<template>
    <!-- 轨道的上一次停点留在下一轮，起速和阻力决定本轮位移 -->
    <svg
        v-if="kind === 'glide'"
        viewBox="0 0 560 325"
        class="scene"
        role="img"
        :aria-label="roadNames[b] + '，速度 ' + a + ' 档'"
    >
        <circle cx="468" cy="59" r="36" fill="#ffe386" />
        <path d="M0 181L119 51L180 132L256 33L392 176L440 100L560 177V228H0Z" fill="#98b7dd" />
        <path
            d="M69 105L119 51L157 102L117 84L100 108ZM193 115L256 33L324 105L273 82L246 105L237 83Z"
            fill="#fff"
        />
        <path d="M0 141Q158 212 324 147T560 157V238H0Z" fill="#f9ffff" />
        <g v-for="x in [30, 146, 404, 535]" :key="x" :transform="'translate(' + x + ',170)'">
            <path d="M0 0V-40" stroke="#975948" stroke-width="8" />
            <path d="M0 -74L-20 -34H-10L-27 -10H27L10 -34H20Z" fill="#338483" />
            <path d="M0 -74L-13 -48L1 -54L14 -47Z" fill="#f7ffff" />
        </g>
        <rect
            y="229"
            width="560"
            height="93"
            rx="14"
            :fill="['#96daf9', '#e8b885', '#b0c59d'][b]"
        />
        <g v-for="i in 17" :key="i" :transform="'translate(' + (40 + 30 * (i - 1)) + ' 230)'">
            <path d="M0 0V18" stroke="#416377" stroke-width="3" />
            <text y="47" text-anchor="middle" font-size="17">{{ i - 1 }}</text>
        </g>
        <text x="280" y="308" text-anchor="middle">{{ roadNames[b] }} · {{ a }} 档</text>
        <g v-if="!state.free" :transform="'translate(' + (40 + 30 * target) + ' 228)'">
            <path d="M0 0V-123" stroke="#523966" stroke-width="5" />
            <path
                d="M0 -128H-56L-43 -110L-56 -92H0Z"
                fill="#ffca31"
                stroke="#b96d2a"
                stroke-width="3"
            />
        </g>
        <!-- 进阶关的旗子指向下一个目标，命中点保留到再次调节为止 -->
        <g
            v-if="state.show && state.hit && !state.free && !state.won"
            :transform="'translate(' + (40 + 30 * distance) + ' 158)'"
        >
            <circle r="18" fill="#168876" stroke="white" stroke-width="3" />
            <path d="M-9 0L-3 6L9 -6" stroke="white" stroke-width="5" fill="none" />
        </g>
        <circle
            v-if="previous"
            :cx="40 + 30 * previous.value"
            cy="224"
            r="10"
            fill="#9b6bcf"
            stroke="#fff"
            stroke-width="3"
        />
        <g :key="state.runs" transform="translate(40 226)">
            <g
                :class="{ sliding: state.show }"
                :style="{ '--finish': 30 * distance + 'px', '--travel': (0.75 * a) / 2 ** b + 's' }"
            >
                <ellipse cy="2" rx="34" ry="6" fill="#38487544" />
                <rect
                    x="-32"
                    y="-26"
                    width="64"
                    height="27"
                    rx="11"
                    fill="#43537e"
                    stroke="#333f5e"
                    stroke-width="3"
                />
                <rect x="-29" y="-31" width="58" height="17" rx="8" fill="#f67758" />
                <path
                    d="M-8 -32V-44H14"
                    fill="none"
                    stroke="#a74642"
                    stroke-width="9"
                    stroke-linecap="round"
                />
                <path d="M0 -20V0" stroke="white" stroke-width="4" />
            </g>
        </g>
    </svg>

    <!-- 摆长由支点量至球心，两摆同步启动，观察相同时间内的快慢 -->
    <div v-else-if="kind === 'swing'" class="clocks">
        <div class="beam"></div>
        <div v-for="(swing, i) in swings" :key="i" class="pendulum">
            <svg viewBox="0 0 220 266" preserveAspectRatio="xMidYMin meet" aria-hidden="true">
                <g transform="translate(110 20)">
                    <path d="M0 0V214" stroke="#6d9cab" stroke-dasharray="6 5" stroke-width="2" />
                    <g
                        :key="state.runs"
                        class="arm"
                        :class="{ moving: state.show }"
                        :style="{ '--period': swing.seconds + 's', '--cycles': swing.cycles }"
                    >
                        <path :d="'M0 0V' + 3 * swing.length" stroke="#364675" stroke-width="5" />
                        <circle
                            :cy="swing.length * 3"
                            r="21"
                            :fill="i ? '#ff9641' : '#348dda'"
                            :stroke="i ? '#b04816' : '#175b94'"
                            stroke-width="4"
                        />
                        <ellipse
                            :cy="swing.length * 3 - 9"
                            cx="-6"
                            rx="7"
                            ry="4"
                            fill="#ffffffaf"
                        />
                    </g>
                    <circle r="9" fill="#ffda78" stroke="#5b453b" stroke-width="3" />
                </g>
            </svg>
            <div class="readout">
                <strong>{{ i ? '橙摆' : '蓝摆' }} {{ swing.length }} 厘米</strong>
                <span>{{ state.show ? swing.seconds.toFixed(2) + ' 秒 / 次' : '等你放摆' }}</span>
                <div
                    v-if="state.show"
                    :key="state.runs"
                    class="dots"
                    role="img"
                    :aria-label="'完整往返' + swing.count + '次'"
                >
                    <i
                        v-for="n in swing.count"
                        :key="n"
                        :style="{ '--wait': n * swing.seconds + 's' }"
                    />
                </div>
            </div>
        </div>
    </div>

    <!-- 每个槽位都可以用触屏或键盘操作 -->
    <div v-else class="domino">
        <strong>可放 {{ data.stock + 2 - state.values.length }} 块 · 两端固定</strong>
        <div class="track" :style="{ '--slots': data.end + 1 }">
            <button
                v-for="(_, i) in data.end + 1"
                :key="i"
                class="spot"
                :aria-pressed="state.values.includes(i)"
                :data-action="i"
                :aria-label="'第' + (i + 1) + '格'"
                :disabled="state.won || i === 0 || i === data.end"
                @click="emit('act', i)"
            >
                <i
                    v-if="state.values.includes(i)"
                    :key="state.runs"
                    :class="{ fall: forceAction.fallen(i) }"
                    :style="{
                        '--delay': state.values.indexOf(i) * 0.16 + 's',
                        '--color': paint[i % 4]
                    }"
                    ><b /><b
                /></i>
                <span>{{ i + 1 }}</span>
            </button>
        </div>
    </div>
</template>
<script setup>
    import { computed } from 'vue';

    import { lengths, swingRun, roadNames } from '@/utils/learning/maker/experiment';

    const props = defineProps({ kind: String, data: Object, state: Object });
    const paint = ['#fe925b', '#45b7ae', '#fcbd40', '#9c8cdc'];
    const emit = defineEmits(['act']);
    const a = computed(() => props.state.values[0]);
    const b = computed(() => props.state.values[1]);
    const swings = computed(() => [
        swingRun(props.data.blue, props.data.blue),
        swingRun(lengths[a.value], props.data.blue)
    ]);
    const target = computed(
        () => props.data.goals[Math.min(props.state.index, props.data.goals.length - 1)]
    );
    const previous = computed(() => (props.state.show ? props.state.before : props.state.last));
    const distance = computed(() => (props.state.show ? props.state.last.value : 0));
    const forceAction = {
        fallen(i) {
            return props.state.show && props.state.values.indexOf(i) < props.state.last.value;
        }
    };
</script>
<style scoped lang="scss">
    .sliding {
        transform: translateX(var(--finish));
    }
    .clocks {
        width: 100%;
        height: 100%;
        position: relative;
        display: grid;
        grid-template: minmax(0, 1fr) / repeat(2, minmax(0, 1fr));
        padding: min(4cqh, 12px) 2%;
        .beam {
            position: absolute;
            background: #634c65;
            border-radius: 20px;
            width: 79%;
            left: 10.5%;
            top: min(4cqh, 12px);
            height: min(12cqh, 7cqw, 30px);
        }
        .pendulum {
            display: grid;
            grid-template-rows: minmax(0, 1fr) auto;
            justify-items: center;
            .arm {
                transform: rotate(-15deg);
            }
            svg {
                position: relative;
                width: 100%;
                height: 100%;
            }
            .readout {
                display: grid;
                justify-items: center;
                width: 92%;
                background: #ffffffcf;
                padding: min(2cqh, 10px) 2px;
                font-size: clamp(13px, 3.6cqw, 20px);
                line-height: 1.4;
                border-radius: 12px;
                .dots {
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    margin-top: 4px;
                    gap: min(0.8cqw, 6px);
                    i {
                        width: clamp(8px, 3.1cqw, 15px);
                        aspect-ratio: 1;
                        border-radius: 50%;
                        background: #287fd6;
                    }
                }
            }
            &:last-child .dots i {
                background: #df6c20;
            }
        }
        @container (max-height:220px) {
            .pendulum .readout {
                display: flex;
                justify-content: center;
                flex-wrap: wrap;
                gap: 2px 8px;
                font-size: 12px;
                .dots {
                    width: 100%;
                    margin-top: 0;
                    i {
                        width: 9px;
                    }
                }
            }
        }
    }
    .domino {
        width: 100%;
        height: 100%;
        display: flex;
        flex-direction: column;
        justify-content: space-evenly;
        font-size: clamp(12px, 4cqw, 18px);
        text-align: center;
        background: linear-gradient(#d5f7f5, #fff6e5);
        .track {
            display: flex;
            --pitch: min(calc(82cqw / var(--slots)), 12cqw, 26cqh);
            width: calc(var(--slots) * var(--pitch));
            height: calc(2.35 * var(--pitch));
            margin-inline: auto;
            transform: translateX(calc(-0.6 * var(--pitch)));
            border-bottom: 6px solid #956448;
            padding-bottom: 0;
            margin-bottom: 30px;
            button.spot {
                position: relative;
                flex: 1;
                min-width: 0;
                min-height: 0;
                padding: 0;
                color: #67453f;
                background: #ffffff5e;
                border-radius: 7px 7px 0 0;
                border: 1px dashed #89aeb4;
                opacity: 1;
                touch-action: manipulation;
                &[aria-pressed='true']:enabled {
                    background: #f9f1d8;
                }
                &:enabled:hover,
                &:focus-visible {
                    background: #ffebb3;
                }
                &:disabled {
                    cursor: default;
                }
                i {
                    position: absolute;
                    width: 45%;
                    left: 26%;
                    bottom: 0;
                    height: calc(var(--pitch) * 1.95);
                    border: 2px solid #3a5870;
                    border-radius: 6px;
                    display: flex;
                    flex-direction: column;
                    justify-content: space-evenly;
                    align-items: center;
                    transform-origin: bottom right;
                    background: var(--color);
                    box-shadow: inset -3px 0 #0002;
                    pointer-events: none;
                    b {
                        width: 50%;
                        max-width: 10px;
                        aspect-ratio: 1;
                        border-radius: 50%;
                        background: #fff;
                    }
                    &.fall {
                        transform: rotate(76deg);
                    }
                }
                span {
                    position: absolute;
                    top: calc(100% + 7px);
                    left: 0;
                    right: 0;
                    color: #684438;
                    font-weight: bold;
                }
            }
        }
    }
    @media (prefers-reduced-motion: no-preference) {
        .sliding {
            animation: slide var(--travel) cubic-bezier(0.333, 0.666, 0.667, 1);
        }
        .clocks .pendulum .dots i {
            animation: count-step 0.01s var(--wait) both;
        }
        .clocks .pendulum .arm.moving {
            animation: sway var(--period) ease-in-out var(--cycles) both;
        }
        .domino .track button.spot i.fall {
            animation: tip 0.34s var(--delay) ease-in both;
        }
    }
    @keyframes count-step {
        from {
            opacity: 0;
        }
        to {
            opacity: 1;
        }
    }
    @keyframes slide {
        from {
            transform: translateX(0);
        }
    }
    @keyframes sway {
        0%,
        100% {
            transform: rotate(-15deg);
        }
        50% {
            transform: rotate(15deg);
        }
    }
    @keyframes tip {
        from {
            transform: rotate(0);
        }
    }
</style>
