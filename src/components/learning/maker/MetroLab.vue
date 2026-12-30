<template>
    <!-- 站牌与连线使用相同的百分比坐标，点击旧站可截短路线 -->
    <div class="map">
        <div class="line">
            <svg viewBox="0 0 480 260" preserveAspectRatio="none" aria-hidden="true">
                <path
                    d="M78 0C32 109 240 96 244 258"
                    fill="none"
                    stroke="#75cfed"
                    opacity=".65"
                    stroke-width="45"
                />
                <g v-for="(edge, i) in links" :key="i">
                    <path :d="edge.line" stroke="#fffaf0" stroke-width="17" />
                    <path
                        :d="edge.line"
                        :stroke="edge.visited ? '#de6837' : '#528479'"
                        stroke-width="8"
                        stroke-linecap="round"
                        :stroke-dasharray="edge.visited ? null : '7 5'"
                    />
                </g>
            </svg>
            <span
                v-for="(edge, i) in links"
                :key="i"
                class="time"
                :style="mapPosition(edge.middle)"
                >{{ edge.cost }}</span
            >
            <button
                v-for="(point, i) in points"
                :key="'stop' + i"
                class="spot"
                :style="mapPosition(point)"
                :class="{ here: station === i, via: data.via === i }"
                :data-action="i"
                :aria-pressed="v.includes(i)"
                :aria-label="i + 1 + '号站'"
                :disabled="state.won"
                @click="emit('act', i)"
                >{{ i + 1 }}<b v-if="data.via === i">★</b></button
            >
        </div>
        <div class="route"
            ><span>终点 {{ points.length }}</span
            ><b>{{ trail.map((n) => n + 1).join(' → ') }}</b
            ><span>{{ minutes }} 分</span></div
        >
    </div>
</template>
<script setup>
    import { computed } from 'vue';

    import { metroMap, connection, mapPosition } from '@/utils/learning/maker/transit';

    const props = defineProps({
        kind: String,
        state: Object,
        data: Object,
        frame: Object,
        cursor: Number
    });
    const { points, links: lines } = metroMap(props.data);
    const emit = defineEmits(['act']);
    const v = computed(() => props.state.values);
    const trail = computed(() => (props.frame ? v.value.slice(0, props.frame.i + 1) : v.value));
    const station = computed(() => trail.value.at(-1));
    const links = computed(() =>
        lines.map((edge) => {
            const first = trail.value.indexOf(edge.a);
            const second = trail.value.indexOf(edge.b);
            return {
                ...edge,
                visited: first >= 0 && second >= 0 && Math.abs(first - second) === 1
            };
        })
    );
    const minutes = computed(() =>
        trail.value
            .slice(1)
            .reduce((sum, n, i) => sum + connection(props.data, trail.value[i], n)[2], 0)
    );
</script>
<style scoped lang="scss">
    .map {
        display: grid;
        width: 97%;
        height: 95%;
        grid-template-rows: minmax(0, 1fr) auto;
        gap: 2cqh;
        .line {
            position: relative;
            .spot,
            .time {
                position: absolute;
                transform: translate(-50%, -50%);
                display: grid;
                place-items: center;
                aspect-ratio: 1;
                padding: 0;
                min-height: 0;
                border-radius: 50%;
            }
            .time {
                font-size: clamp(12px, min(4cqw, 12cqh), 20px);
                background: #fffbe9;
                width: clamp(20px, min(7cqw, 15cqh), 34px);
                color: #814623;
            }
            .spot {
                border: 3px solid white;
                background: #3e6584;
                color: white;
                box-shadow: 0 3px 0 #23486257;
                font-size: clamp(16px, min(5cqw, 14cqh), 27px);
                width: clamp(31px, min(13cqw, 20cqh), 60px);
                &[aria-pressed='true'] {
                    background: #186653;
                }
                &.here {
                    background: #b75028;
                    outline: 3px solid #ffbd51;
                }
                b {
                    position: absolute;
                    left: -0.8em;
                    top: 0;
                    color: #ffbf29;
                    -webkit-text-stroke: 1px #9a5626;
                }
            }
        }
        .route {
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 5px;
            border-radius: 10px;
            padding: 5px 2cqw;
            background: #ffffffe3;
            font-size: clamp(12px, 3.4cqw, 19px);
            b {
                color: #ad4823;
            }
        }
    }
</style>
