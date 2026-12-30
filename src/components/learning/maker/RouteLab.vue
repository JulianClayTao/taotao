<template>
    <!-- 火星地貌与海面航线共享坐标。箭头只影响一列，轨迹逐步展开 -->
    <div class="map" :class="{ sea }" :style="{ '--cols': cols, '--rows': rows }">
        <div class="plot" role="img" :aria-label="description">
            <div v-for="(cell, i) in grid" :key="i" class="tile">
                <svg v-if="cell === '#'" viewBox="0 0 80 80" aria-hidden="true">
                    <path
                        v-if="sea"
                        d="M6 51L15 29L32 16L63 28L76 55L55 65L26 60Z"
                        fill="#ffde91"
                        stroke="#a0643f"
                        stroke-width="3"
                    />
                    <path
                        d="M12 56L24 32L38 24L57 28L70 54L55 60L34 59Z"
                        fill="#884a50"
                        stroke="#67364e"
                        stroke-width="3"
                    />
                    <path d="M24 32L38 24L57 28L39 43L34 59Z" fill="#c57760" />
                </svg>
                <svg v-else-if="cell === 'F'" viewBox="0 0 80 80" aria-hidden="true">
                    <ellipse cx="33" cy="63" rx="22" ry="6" fill="#25416756" />
                    <path d="M26 61V12" stroke="#2e3456" stroke-width="6" stroke-linecap="round" />
                    <path
                        d="M29 12L67 25L29 39Z"
                        fill="#fff8d8"
                        stroke="#bb3e47"
                        stroke-width="5"
                    />
                </svg>
                <svg
                    v-else-if="cell === '*'"
                    viewBox="0 0 80 80"
                    aria-hidden="true"
                    :class="{ picked: frame?.stars?.includes(i) }"
                >
                    <path
                        d="M40 10L50 29L71 32L55 48L58 69L40 59L21 68L25 48L9 32L30 29Z"
                        fill="#ffd337"
                        stroke="#fff7bc"
                        stroke-width="4"
                    />
                </svg>
                <span v-else-if="sea && i < cols && i > 0" class="flow">{{
                    rudders[data.flow[i - 1] + 1]
                }}</span>
                <span v-else-if="i === origin && position !== origin" class="home">起</span>
            </div>
            <svg
                class="trail"
                :viewBox="'0 0 ' + cols * 100 + ' ' + rows * 100"
                preserveAspectRatio="none"
                aria-hidden="true"
            >
                <polyline
                    :points="points"
                    fill="none"
                    stroke="#225989"
                    stroke-width="11"
                    stroke-linecap="round"
                    stroke-linejoin="round"
                />
                <polyline
                    :points="points"
                    fill="none"
                    stroke="white"
                    stroke-width="5"
                    stroke-dasharray="9 10"
                />
            </svg>
            <div
                class="vehicle"
                :style="{
                    left: ((position % cols) * 100) / cols + '%',
                    top: (Math.floor(position / cols) * 100) / rows + '%'
                }"
            >
                <ExpeditionIcon :kind="kind" />
            </div>
        </div>
        <div class="commands" v-if="sea">
            <span>水流<br />小舵</span>
            <div v-for="(f, i) in data.flow" :key="i">
                <b>{{ rudders[f + 1] }}</b>
                <button
                    class="spot"
                    :data-action="i"
                    :aria-label="'第' + (i + 1) + '段舵 ' + rudders[state.values[i] + 1]"
                    :class="{ live: cursor === i + 1 }"
                    :disabled="state.won"
                    @click="emit('act', i)"
                    >{{ rudders[state.values[i] + 1] }}</button
                >
            </div>
        </div>
    </div>
</template>

<script setup>
    import { computed } from 'vue';

    import ExpeditionIcon from './ExpeditionIcon.vue';

    import { rudders } from '@/utils/learning/maker/mission';

    const props = defineProps({
        data: Object,
        kind: String,
        state: Object,
        frame: Object,
        cursor: Number
    });
    const { data } = props;
    const sea = props.kind === 'drift';
    const cols = sea ? data.flow.length + 1 : data.map[0].length;
    const rows = sea ? 5 : data.map.length;
    const grid = sea ? Array(cols * rows).fill('.') : data.map.join('').split('');
    if (sea) {
        for (const [x, y] of data.rocks) grid[y * cols + x] = '#';
        grid[cols * data.end + cols - 1] = 'F';
        grid[data.row * cols] = 'S';
    }
    const origin = grid.indexOf('S');
    const emit = defineEmits(['act']);
    const position = computed(() => {
        if (!props.frame) return origin;
        return sea ? props.frame.row * cols + props.cursor : props.frame.pos;
    });
    const points = computed(() => {
        if (!props.frame) return '';
        return props.state.last.frames
            .slice(0, props.cursor + 1)
            .map((entry, i) => {
                const pos = sea ? entry.row * cols + i : entry.pos;
                return [(pos % cols) * 100 + 50, Math.floor(pos / cols) * 100 + 50].join(',');
            })
            .join(' ');
    });
    const description = computed(() =>
        grid
            .map((cell, i) => {
                const mark = { S: '起点', F: '旗子', '#': '障碍', '*': '样本' }[cell];
                return mark
                    ? mark + '在第' + (1 + Math.floor(i / cols)) + '行第' + ((i % cols) + 1) + '列'
                    : '';
            })
            .filter(Boolean)
            .join('，')
    );
</script>

<style lang="scss" scoped>
    .map {
        --extra: 0px;
        height: 100%;
        width: 100%;
        display: flex;
        align-items: center;
        justify-content: center;
        flex-direction: column;
        &.sea {
            --extra: clamp(58px, 19cqh, 79px);
            background: linear-gradient(#84d5ea, #52c5d2);
            .plot {
                background: #99e4f1;
                border-color: #f6ffff;
            }
            .tile {
                background: #c6f5ff80;
                color: #176380;
            }
        }
        .plot {
            --unit: min(90cqw / var(--cols), (94cqh - var(--extra)) / var(--rows));
            position: relative;
            display: grid;
            width: calc(var(--unit) * var(--cols));
            height: calc(var(--unit) * var(--rows));
            grid-template-columns: repeat(var(--cols), minmax(0, 1fr));
            grid-template-rows: repeat(var(--rows), minmax(0, 1fr));
            border-radius: 12px;
            background: #e39471;
            box-shadow: 0 5px 0 #24204635;
            outline: 3px solid #fff7db7a;
            overflow: hidden;
            .tile {
                display: grid;
                place-items: center;
                position: relative;
                min-width: 0;
                min-height: 0;
                border: 1px solid #fff9e877;
                background: #fff6c333;
                &:nth-child(3n + 2) {
                    background: #fffcdf42;
                }
                svg {
                    position: absolute;
                    inset: 0;
                }
                .picked {
                    opacity: 0.32;
                }
                .home,
                .flow {
                    font-size: clamp(10px, calc(var(--unit) * 0.48), 25px);
                }
            }
            .vehicle,
            .trail {
                position: absolute;
                inset: 0;
                pointer-events: none;
            }
            .vehicle {
                width: calc(100% / var(--cols));
                height: calc(100% / var(--rows));
                filter: drop-shadow(0 2px 1px #15335b55);
            }
            @media (prefers-reduced-motion: no-preference) {
                .vehicle {
                    transition:
                        left 0.25s ease,
                        top 0.25s ease;
                }
            }
        }
        .commands {
            height: var(--extra);
            width: min(98%, 460px);
            display: flex;
            align-items: center;
            gap: 4px;
            justify-content: center;
            font-size: clamp(13px, 3.5cqw, 18px);
            span {
                line-height: 1.85;
            }
            div {
                display: grid;
                justify-items: center;
                flex: 1;
                gap: 2px;
            }
            button.spot {
                padding: 2px 6px;
                width: 100%;
                min-height: 30px;
                font-size: 16px;
                background: white;
                color: #155073;
                opacity: 1;
                &.live {
                    background: #ffdc74;
                }
            }
        }
        @container (max-height:180px) and (min-width:390px) {
            &.sea {
                flex-direction: row;
                --extra: 0px;
                gap: 4%;
                .plot {
                    --unit: min(43cqw / var(--cols), 18cqh);
                }
            }
            .commands {
                width: 49%;
                height: auto;
            }
        }
    }
</style>
