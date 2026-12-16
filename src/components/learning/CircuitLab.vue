<template>
    <!-- 图上拨开关，发亮的导线只标出已闭合的路径 -->
    <article class="circuit">
        <header
            ><h2>{{ kindName }} · {{ task.name }}</h2
            ><button v-if="canSpeak" @click="emit('speak', task.prompt + '。' + explanation)"
                >听讲解</button
            ></header
        >
        <div class="bench">
            <div class="board">
                <svg viewBox="0 0 400 260" aria-hidden="true">
                    <path
                        v-for="wire in wires"
                        :key="wire.path"
                        :d="wire.path"
                        class="wire"
                        :class="{ live: wire.on }"
                    />
                    <g transform="translate(200 223)">
                        <rect x="45" y="-9" width="12" height="18" rx="3" fill="#b5c4d1" />
                        <rect x="-49" y="-19" width="98" height="38" rx="9" fill="#37afac" />
                        <path d="M14 -19H41Q49 -19 49 -11V11Q49 19 41 19H14Z" fill="#f5b753" />
                        <path
                            d="M-40 -13H38"
                            fill="none"
                            stroke="#fffa"
                            stroke-width="3"
                            stroke-linecap="round"
                        />
                        <path d="M-39 2H-25 M25 2H39 M32 -5V9" stroke="white" stroke-width="3" />
                        <text
                            x="-5"
                            y="6"
                            fill="#123448"
                            text-anchor="middle"
                            font-weight="bold"
                            font-size="12"
                        >
                            电池
                        </text>
                    </g>
                    <g
                        v-for="(y, i) in lampY"
                        :key="y"
                        :class="{ shining: lit & (1 << i) }"
                        :transform="'translate(278 ' + y + ')'"
                    >
                        <g class="glow">
                            <circle r="48" fill="#ffe164" opacity=".16" />
                            <circle r="36" fill="#ffee9e" opacity=".23" />
                            <path
                                v-for="n in 7"
                                :key="n"
                                :transform="'rotate(' + (n - 4) * 36 + ')'"
                                d="M0 -36V-43"
                                stroke="#fff3a6"
                                stroke-width="4"
                                stroke-linecap="round"
                            />
                        </g>
                        <path
                            d="M-12 20Q-12 15-19 9A26 26 0 1 1 19 9Q12 15 12 20Z"
                            class="bulb"
                            stroke-width="2.5"
                        />
                        <path
                            d="M-17 -11Q-14 -18-8 -19"
                            fill="none"
                            stroke="white"
                            stroke-width="4"
                            stroke-linecap="round"
                        />
                        <g fill="#343346">
                            <circle cx="-9" cy="-3" r="2.4" />
                            <circle cx="9" cy="-3" r="2.4" />
                        </g>
                        <path
                            :d="lit & (1 << i) ? 'M-5 3Q0 11 5 3' : 'M-4 6H4'"
                            stroke="#343346"
                            fill="none"
                            stroke-width="2.2"
                            stroke-linecap="round"
                        />
                        <rect x="-14" y="17" width="28" height="19" rx="6" fill="#b4c7de" />
                        <path d="M-11 23H11M-11 29H11" stroke="#556387" stroke-width="3" />
                    </g>
                </svg>
                <button
                    v-for="lever in levers"
                    :key="lever.bit"
                    class="lever"
                    :style="{ left: lever.x / 4 + '%', top: lever.y / 2.6 + '%' }"
                    :aria-pressed="!!(state & lever.bit)"
                    :aria-label="lever.name"
                    @click="labAction.toggle(lever.bit)"
                >
                    <svg viewBox="0 0 66 40" aria-hidden="true">
                        <path
                            d="M11 20H55"
                            stroke="currentColor"
                            stroke-width="7"
                            stroke-linecap="round"
                            class="arm"
                        />
                        <circle
                            v-for="x in [11, 55]"
                            :key="x"
                            :cx="x"
                            cy="20"
                            r="6"
                            stroke="currentColor"
                            stroke-width="3"
                            fill="#fff"
                        />
                    </svg>
                    <span>{{ lever.name }}</span>
                </button>
            </div>
        </div>
        <p role="status">{{ explanation }}</p>
        <footer
            ><button @click="labAction.reset">复原</button
            ><button class="sunny" @click="labAction.check">{{
                passed ? '下一关 →' : '检查'
            }}</button></footer
        >
    </article>
</template>
<script setup>
    import { ref, computed } from 'vue';

    import { litBulbs } from '@/utils/learning/circuit';

    const props = defineProps({ task: { type: Object, required: true }, canSpeak: Boolean });
    const state = ref(props.task.start);
    const checked = ref(false);
    const passed = ref(false);
    const emit = defineEmits(['earn', 'retry', 'next', 'speak', 'stop']);
    const fork = computed(() => ['parallel', 'master'].includes(props.task.kind));
    const lit = computed(() => litBulbs(props.task.kind, state.value));
    const lampY = computed(() => (fork.value ? [52, 149] : [99]));
    const kindName = computed(() => {
        if (fork.value) return '并联';
        return props.task.kind === 'series' ? '串联' : '小电路';
    });
    const levers = computed(() => {
        if (!fork.value) {
            if (props.task.kind === 'single') return [{ bit: 1, x: 130, y: 99, name: '开关' }];
            return [
                { bit: 1, x: 90, y: 99, name: '左开关' },
                { bit: 2, x: 183, y: 99, name: '右开关' }
            ];
        }
        const list = [
            { bit: 2, x: 157, y: 52, name: '上开关' },
            { bit: 4, x: 157, y: 149, name: '下开关' }
        ];
        if (props.task.kind === 'master') list.push({ bit: 1, x: 96, y: 223, name: '总开关' });
        return list;
    });
    const wires = computed(() => {
        if (!fork.value) return [{ path: 'M151 223H39V99H361V223H250', on: !!lit.value }];
        return [
            { path: 'M151 223H39V149M361 149V223H250', on: !!lit.value },
            { path: 'M39 149V52H361V149', on: !!(lit.value & 1) },
            { path: 'M39 149H361', on: !!(lit.value & 2) }
        ];
    });
    const explanation = computed(() => {
        if (passed.value) return '成功啦！' + props.task.fact;
        if (checked.value) {
            if (props.task.kind === 'master' && props.task.goal === 0)
                return '把两个支路保持接通，只断开总开关。';
            if (props.task.kind === 'master' && !(state.value & 1))
                return '先看看总开关，两条路都要经过它。';
            if (props.task.kind === 'series' && props.task.goal === 0)
                return '只断开一处就够了，另一个开关要合上。';
            if (props.task.kind === 'series') return '沿着线绕一圈，两个开关都合上才会亮。';
            return '拨一下开关，看看哪一盏灯发生了变化。';
        }
        return props.task.prompt;
    });
    const labAction = {
        toggle(bit) {
            emit('stop');
            state.value ^= bit;
            checked.value = false;
            passed.value = false;
        },

        reset() {
            emit('stop');
            state.value = props.task.start;
            checked.value = false;
            passed.value = false;
        },

        check() {
            if (passed.value) return emit('next');
            checked.value = true;
            passed.value = lit.value === props.task.goal;
            if (props.task.states) passed.value = props.task.states.includes(state.value);
            emit(passed.value ? 'earn' : 'retry');
            emit('speak', explanation.value);
        }
    };
</script>
<style scoped lang="scss">
    .circuit {
        display: grid;
        height: 100%;
        grid-template-rows: auto minmax(0, 1fr) auto auto;
        gap: var(--gap);
        header,
        footer {
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 4px;
        }
        h2 {
            font-size: clamp(16px, 2.3vw, 30px);
        }
        p {
            font-weight: 700;
            font-size: clamp(14px, 1.5vw, 21px);
        }
        .bench {
            display: grid;
            place-items: center;
            container-type: size;
            border-radius: var(--curve);
            background: radial-gradient(circle at 72% 35%, #415180, #192942);
        }
        .board {
            width: min(100cqw, 142cqh);
            container-type: inline-size;
            position: relative;
            > svg {
                display: block;
                width: 100%;
            }
            .wire {
                stroke: #a3b6d5;
                stroke-linejoin: round;
                stroke-width: 5;
                fill: none;
                &.live {
                    stroke: #ffd666;
                }
            }
            .bulb {
                fill: #a1b4d3;
                stroke: #cedcee;
            }
            .glow {
                opacity: 0;
            }
            .shining {
                .bulb {
                    fill: #ffe066;
                    stroke: #fff3b2;
                }
                .glow {
                    opacity: 1;
                }
            }
            .lever {
                position: absolute;
                display: grid;
                place-items: center;
                translate: -50% -50%;
                padding: 0;
                width: 18%;
                min-height: 0;
                border-radius: 16px;
                background: #fff3de;
                border: 0;
                color: #aa4927;
                box-shadow: 0 3px #c2774f;
                svg {
                    width: 100%;
                    display: block;
                }
                span {
                    position: absolute;
                    top: calc(100% + 5px);
                    color: white;
                    font-size: clamp(11px, 2.8cqw, 21px);
                    line-height: 1;
                    white-space: nowrap;
                }
                .arm {
                    transform-origin: 11px 20px;
                    transform: rotate(-22deg);
                    @media (prefers-reduced-motion: no-preference) {
                        transition: transform 0.24s;
                    }
                }
                &[aria-pressed='true'] {
                    background: #ddffee;
                    box-shadow: 0 3px #56b28b;
                    color: #14705c;
                    .arm {
                        transform: rotate(0deg);
                    }
                }
            }
        }
    }
</style>
