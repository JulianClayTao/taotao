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
                <CircuitDiagram :wires="wires" :lit="lit" :lamp-y="lampY" />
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

    import CircuitDiagram from './CircuitDiagram.vue';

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
