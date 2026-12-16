<template>
    <!-- 先猜再验证，第一次猜错也能看现象、改答案 -->
    <article class="experiment">
        <header>
            <h2>{{ group.name }} · {{ samples[item.icon] }}</h2>
            <button v-if="canSpeak" @click="emit('speak', narration)">听讲解</button>
        </header>
        <div class="bench" :class="[group.kind, { tested, positive }]">
            <!-- 导体填进缺口，复用电路课的电池、导线和灯泡 -->
            <CircuitDiagram
                v-if="group.kind === 'wire'"
                :lamp-y="[99]"
                :lit="Number(positive)"
                :wires="wires"
                class="meter"
            >
                <rect
                    x="94"
                    y="55"
                    width="92"
                    height="88"
                    rx="15"
                    fill="#d6ebff"
                    stroke="#8ba9ce"
                    stroke-width="3"
                    stroke-dasharray="6 3"
                />
                <g class="probe">
                    <LabSample :index="item.icon" x="98" y="57" width="84" height="84" />
                </g>
                <circle
                    v-for="x in [94, 186]"
                    :key="x"
                    :cx="x"
                    cy="99"
                    r="7"
                    stroke="#c77528"
                    stroke-width="3"
                    fill="#ffdd95"
                />
            </CircuitDiagram>

            <!-- 磁铁下降到样品旁，再抬起看物品能否跟上 -->
            <svg
                v-else-if="group.kind === 'magnet'"
                viewBox="0 0 400 260"
                class="meter"
                aria-hidden="true"
            >
                <ellipse cx="200" cy="222" rx="145" ry="23" fill="#bbc5ec" />
                <ellipse cx="200" cy="216" rx="145" ry="23" fill="#fff9ef" />
                <g class="magnet-body">
                    <path
                        d="M158 88V65a42 42 0 0 1 84 0v23"
                        fill="none"
                        stroke="#c34248"
                        stroke-width="29"
                    />
                    <path
                        d="M158 88V65a42 42 0 0 1 84 0v23"
                        fill="none"
                        stroke="#ff6e55"
                        stroke-width="20"
                    />
                    <path d="M158 88v20M242 88v20" stroke="#657cb1" stroke-width="29" />
                    <path d="M158 88v17M242 88v17" stroke="#d0dffa" stroke-width="21" />
                </g>
                <g class="target">
                    <LabSample :index="item.icon" x="148" y="128" width="104" height="104" />
                </g>
                <g
                    v-if="positive"
                    stroke="#e88b23"
                    fill="none"
                    stroke-width="4"
                    stroke-linecap="round"
                >
                    <path d="M134 119l-13-6m16 22-17 5M266 119l13-6m-16 22 17 5" />
                </g>
            </svg>

            <!-- 浮沉比较最终位置，溶解用小点表示水中的粒子 -->
            <svg v-else class="meter" viewBox="0 0 400 260" aria-hidden="true">
                <defs>
                    <linearGradient :id="tint" x2="0" y2="1">
                        <stop stop-color="#85ebf8" />
                        <stop offset="1" stop-color="#3baadf" />
                    </linearGradient>
                </defs>
                <ellipse cx="200" cy="242" rx="171" ry="13" fill="#659ccb" opacity=".28" />
                <path
                    d="M46 58v156q0 25 25 25h258q25 0 25-25V58"
                    fill="#ffffff73"
                    stroke="white"
                    stroke-width="7"
                    stroke-linecap="round"
                />
                <path
                    d="M50 106q25-8 50 0t50 0t50 0t50 0t50 0t50 0v105q0 24-24 24H74q-24 0-24-24Z"
                    :fill="'url(#' + tint + ')'"
                />
                <g v-for="x in [86, 299]" :key="x" stroke="#fff9" fill="none" stroke-width="2">
                    <circle :cx="x" cy="169" r="8" />
                    <circle :cx="x + 14" cy="144" r="4" />
                    <circle :cx="x - 8" cy="129" r="3" />
                </g>
                <g
                    class="target"
                    :class="{ buoyant: item.icon === 5 }"
                    :style="{ '--drop': drop + 'px' }"
                >
                    <LabSample :index="item.icon" x="148" y="0" width="104" height="104" />
                </g>
                <g
                    v-if="tested && group.kind === 'mix' && item.yes"
                    class="particles"
                    fill="#fff7bb"
                >
                    <circle
                        v-for="i in 45"
                        :key="i"
                        :cx="61 + ((i * 71) % 279)"
                        :cy="119 + ((i * i * 17 + i * 43) % 103)"
                        r="2.6"
                    />
                </g>
                <path
                    d="M50 106q25-8 50 0t50 0t50 0t50 0t50 0t50 0v104q0 25-25 25H75q-25 0-25-25Z"
                    fill="#27a7d730"
                />
                <path
                    d="M50 106q25-8 50 0t50 0t50 0t50 0t50 0t50 0"
                    fill="none"
                    stroke="white"
                    stroke-width="3"
                />
                <path
                    d="M61 76v121m278-121v91"
                    stroke="#fffa"
                    stroke-width="6"
                    stroke-linecap="round"
                />
            </svg>
            <small v-if="tested && group.kind === 'mix' && item.yes"
                >小点是放大的粒子示意</small
            ></div
        >

        <!-- 结果由材料决定，猜错时保留观察画面供孩子对照 -->
        <p role="status">{{ message }}</p>
        <footer>
            <button
                v-for="(option, i) in group.options"
                v-show="!passed"
                :key="option"
                :class="{ miss: guess === i }"
                @click="labAction.test(i)"
                >{{ option }}</button
            >
            <button v-if="tested" @click="labAction.reset">重试</button>
            <button v-if="passed" class="sunny" @click="emit('next')">下一个 →</button>
        </footer>
    </article>
</template>
<script setup>
    import { ref, useId, computed } from 'vue';

    import LabSample from './LabSample.vue';
    import CircuitDiagram from './CircuitDiagram.vue';

    import { samples } from '@/config/materialLabs';

    const props = defineProps({
        group: { type: Object, required: true },
        item: { type: Object, required: true },
        canSpeak: Boolean
    });
    const tint = useId();
    const guess = ref(null);
    const emit = defineEmits(['earn', 'retry', 'next', 'stop', 'speak']);
    const tested = computed(() => guess.value !== null);
    const answer = computed(() => (props.item.yes ? 0 : 1));
    const passed = computed(() => guess.value === answer.value);
    const positive = computed(() => tested.value && props.item.yes);

    const wires = computed(() => [
        { path: 'M151 223H39V99H94 M186 99H361V223H250', on: positive.value }
    ]);
    const drop = computed(() => {
        // 冰块只露出一小部分，软木和空心玩具露得更多。
        if (props.item.icon === 6) return 86;
        if (props.item.icon === 5 || props.item.icon === 3) return 40;
        return 55;
    });
    const message = computed(() => {
        if (!tested.value) return '猜一猜，' + props.group.prompt;
        const result = props.group.options[answer.value];
        if (!passed.value) return '观察结果是“' + result + '”。看一看，再选一次吧。';
        return result + '！' + props.item.fact;
    });
    const narration = computed(() => samples[props.item.icon] + '。' + message.value);
    const labAction = {
        test(i) {
            if (passed.value) return;
            guess.value = i;
            emit(passed.value ? 'earn' : 'retry');
            emit('speak', message.value);
        },

        reset() {
            emit('stop');
            guess.value = null;
        }
    };
</script>
<style scoped lang="scss">
    .experiment {
        display: grid;
        height: 100%;
        gap: var(--gap);
        grid-template-rows: auto minmax(0, 1fr) auto auto;
        header,
        footer {
            display: flex;
            justify-content: space-between;
            align-items: center;
            gap: 6px;
        }
        h2 {
            font-size: clamp(17px, 2.3vw, 30px);
        }
        p {
            font-weight: 700;
            font-size: clamp(15px, 1.6vw, 22px);
            line-height: 1.45;
        }
        footer button {
            flex: 1;
            padding-inline: 4px;
            font-size: clamp(16px, 1.6vw, 22px);
            &.miss {
                background: #ffecdf;
                border: 2px dashed #d07241;
            }
        }
        .bench {
            position: relative;
            container-type: size;
            display: grid;
            place-items: center;
            border-radius: var(--curve);
            background: radial-gradient(ellipse at 30% 26%, #ffffed, #b4efff 71%, #9bdef9);
            overflow: hidden;
            small {
                position: absolute;
                top: 5px;
                color: #245365;
                background: #fffc;
                padding: 4px 10px;
                border-radius: 14px;
            }
            .meter {
                width: min(100cqw, 153cqh);
            }
            &.wire {
                background: radial-gradient(circle at 72% 35%, #415180, #192942);
                .probe {
                    transform: translateY(-56px);
                }
                &.tested .probe {
                    transform: none;
                }
            }
            &.magnet {
                background: radial-gradient(ellipse at 52% 82%, #fff3cc, #e0ddff 70%);
            }
            &.tested {
                &:is(.float, .mix) .target {
                    transform: translateY(139px);
                }
                &.float.positive .target,
                &.mix .target.buoyant {
                    transform: translateY(var(--drop));
                }
                &.mix.positive .target {
                    opacity: 0;
                }
                &.magnet.positive .target {
                    transform: translateY(-38px);
                }
            }
            @media (prefers-reduced-motion: no-preference) {
                &.tested {
                    .probe {
                        transition: transform 0.42s ease-out;
                    }
                    .target {
                        transition:
                            transform 0.85s ease-in-out,
                            opacity 0.56s 0.44s;
                    }
                    .particles {
                        animation: disperse 1s ease-out;
                    }
                    &.magnet {
                        .magnet-body {
                            animation: lower 0.85s;
                        }
                        .target {
                            transition-delay: 0.36s;
                            transition-duration: 0.44s;
                        }
                    }
                    &.float.positive .target {
                        transition-timing-function: cubic-bezier(0.25, 0.85, 0.5, 1.5);
                    }
                }
            }
        }
        @media (max-height: 520px) {
            p {
                font-size: 13px;
                line-height: 1.25;
            }
            footer button {
                font-size: 14px;
            }
        }
    }
    @keyframes lower {
        45% {
            transform: translateY(35px);
        }
    }
    @keyframes disperse {
        0%,
        45% {
            opacity: 0;
            transform: translate(110px, 70px) scale(0.48);
        }
        100% {
            opacity: 1;
        }
    }
</style>
