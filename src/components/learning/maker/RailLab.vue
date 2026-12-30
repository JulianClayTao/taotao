<template>
    <!-- 指针可直接拨动，回放时只显示这一辆车实际遇到的箭头 -->
    <div class="railway">
        <div class="order"
            ><b v-if="state.free"
                >{{ auto ? '经过后翻转' : '固定道岔' }} · 连发 {{ data.order.length }} 辆</b
            >
            <b v-else>{{ auto ? '经过后翻转' : '固定道岔' }}</b>
            <template v-if="!state.free">
                <span v-for="(stop, i) in data.order" :key="i" :class="{ here: frame?.i === i }"
                    >{{ stop }} 站</span
                >
            </template>
        </div>
        <div class="network">
            <svg viewBox="0 0 480 260" preserveAspectRatio="none" aria-hidden="true">
                <path d="M0 37Q82 -8 130 20T215 9L221 48Q126 21 98 59T0 78Z" fill="#99d8ea" />
                <g v-for="(line, i) in tracks" :key="i" fill="none">
                    <path :d="line" stroke="#825941" stroke-width="18" stroke-dasharray="4 7" />
                    <path :d="line" stroke="#475570" stroke-width="13" />
                    <path
                        :d="line"
                        :stroke="active.includes(i) ? '#ffcc57' : '#f5e4bc'"
                        stroke-width="6"
                    />
                </g>
            </svg>
            <button
                v-for="(p, i) in points.slice(0, 3)"
                :key="i"
                class="spot"
                :aria-label="['总岔', '上岔', '下岔'][i] + (arrows[i] ? '向下' : '向上')"
                :data-action="i"
                :style="mapPosition(p)"
                :disabled="state.won"
                @click="emit('act', frame && auto ? 'edit' : i)"
                >{{ arrows[i] ? '↘' : '↗' }}</button
            >
            <div
                v-for="n in 4"
                :key="n"
                class="stop"
                :class="{ arrived: frame?.step === 2 && frame.stop === n }"
                :style="mapPosition(points[n + 2])"
                >{{ n }}</div
            >
            <svg
                class="train"
                viewBox="0 0 76 54"
                width="76"
                :style="mapPosition(train)"
                aria-label="小火车"
            >
                <g stroke="#5a3942" stroke-width="3">
                    <path d="M5 9H38V26H48V15H59V24Q70 24 70 43H5Z" fill="#ed6242" />
                    <rect x="2" y="4" width="39" height="7" rx="3" fill="#ffd16c" />
                    <rect x="12" y="15" width="16" height="14" fill="#b7effe" />
                    <circle
                        v-for="x in [17, 38, 59]"
                        :key="x"
                        :cx="x"
                        cy="44"
                        r="8"
                        fill="#405278"
                        stroke="#f2bc60"
                    />
                </g>
            </svg>
        </div>
    </div>
</template>
<script setup>
    import { computed } from 'vue';

    import { forks as points, tracks, mapPosition } from '@/utils/learning/maker/transit';

    const props = defineProps({
        kind: String,
        data: Object,
        state: Object,
        frame: Object,
        cursor: Number
    });
    const emit = defineEmits(['act']);
    const auto = computed(() => props.data.auto !== !!props.state.invert);
    const arrows = computed(() => props.frame?.switches || props.state.values);
    const active = computed(() => {
        const branch = 1 + arrows.value[0];
        return [0, branch, 2 * branch + 1 + arrows.value[branch]];
    });
    const train = computed(() => {
        const f = props.frame;
        if (!f || !f.step) return [36, 130];
        const from = points[active.value[f.step - 1]];
        const to = points[active.value[f.step]];
        return from.map((a, i) => a + (to[i] - a) * 0.6);
    });
</script>
<style scoped lang="scss">
    .railway {
        width: 96%;
        height: 95%;
        display: grid;
        grid-template-rows: auto minmax(0, 1fr);
        .order {
            display: flex;
            align-items: center;
            justify-content: center;
            gap: 1.4cqw;
            font-size: clamp(12px, 3.4cqw, 18px);
            span,
            b {
                border-radius: 7px;
                background: #fffdf5;
                padding: 3px 1.5cqw;
            }
            .here {
                background: #ffcd5c;
            }
        }
        .network {
            position: relative;
            .spot,
            .stop,
            .train {
                position: absolute;
                transform: translate(-50%, -50%);
            }
            .stop,
            .spot {
                display: grid;
                place-items: center;
                width: clamp(28px, min(11cqw, 18cqh), 58px);
                aspect-ratio: 1;
                min-height: 0;
                border-radius: 50%;
                border: 3px solid white;
                background: #215f87;
                color: #fff;
                box-shadow: 0 2px 0 #18365c70;
                padding: 0;
                font-size: clamp(17px, min(6cqw, 11cqh), 35px);
            }
            .stop {
                width: clamp(22px, min(9cqw, 16cqh), 49px);
                font-size: clamp(13px, min(4cqw, 9cqh), 21px);
                background: #845133;
                &.arrived {
                    background: #1d7857;
                    outline: 3px solid #ffbf4e;
                }
            }
            .train {
                width: clamp(32px, min(14cqw, 23cqh), 76px);
                height: auto;
                @media (prefers-reduced-motion: no-preference) {
                    transition:
                        left 0.4s,
                        top 0.4s;
                }
            }
        }
    }
</style>
