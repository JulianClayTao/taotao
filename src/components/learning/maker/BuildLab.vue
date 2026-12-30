<template>
    <!-- 移动整排砖，边缘显示错开后留下的短砖，回放定位错开的接缝 -->
    <div v-if="kind === 'mason'" class="wall">
        <button
            v-for="(offset, i) in v"
            :key="i"
            :data-action="i"
            class="spot"
            :disabled="state.won || (!state.free && data.fixed.includes(i))"
            :class="{
                checking: frame?.row === i || frame?.row === i + 1,
                wrong: frame?.error && (frame.row === i || frame.row === i + 1)
            }"
            @click="emit('act', i)"
        >
            <b>{{ i + 1 }}层</b>
            <span class="bricks">
                <i
                    v-for="j in 6"
                    :key="j"
                    :style="{ left: (j - 2) * 20 + (offset * 20) / 3 + '%' }"
                ></i>
            </span>
            <span>{{ !state.free && data.fixed.includes(i) ? '定' : '→' }}</span>
        </button>
    </div>

    <!-- 用同一套节点坐标画横杆、竖杆和斜撑 -->
    <div v-else class="scaffold" :style="{ '--x': data.cols, '--y': data.rows }">
        <svg :viewBox="'0 0 ' + data.cols * 80 + ' ' + data.rows * 80" aria-hidden="true">
            <g v-for="(cell, i) in corners" :key="i" stroke-linejoin="round">
                <polygon
                    :points="cell.join(' ')"
                    :fill="data.blocked.includes(i) ? '#9cdcec' : '#fffcf0'"
                    stroke="#546489"
                    stroke-width="7"
                />
                <path
                    v-if="v[i]"
                    :d="'M' + cell[0] + 'L' + cell[2]"
                    stroke-width="10"
                    :stroke="frameAction.fixed(i) ? '#465574' : '#ea7934'"
                />
                <circle
                    v-for="(p, j) in cell"
                    :key="j"
                    :cx="p[0]"
                    :cy="p[1]"
                    r="5"
                    fill="#ffc765"
                    stroke="#5f5261"
                    stroke-width="2"
                />
            </g>
        </svg>
        <button
            v-for="(on, i) in v"
            :key="i"
            class="spot"
            :aria-pressed="!!on"
            :aria-label="'框格' + (i + 1)"
            :data-action="i"
            :disabled="state.won || frameAction.fixed(i) || data.blocked.includes(i)"
            @click="emit('act', i)"
            ><span v-if="!on">{{ data.blocked.includes(i) ? '窗' : '＋' }}</span></button
        >
    </div>
</template>
<script setup>
    import { computed } from 'vue';

    import { braceGroups } from '@/utils/learning/maker/structures';

    const props = defineProps({
        kind: String,
        data: Object,
        state: Object,
        frame: Object,
        cursor: Number
    });
    const emit = defineEmits(['act']);
    const v = computed(() => props.state.values);
    const groups = computed(() => braceGroups(props.data, v.value));
    const corners = computed(() => {
        const { cols, rows } = props.data;
        const points = Array.from({ length: rows + 1 }, () => []);
        for (let y = 0; y <= rows; y++) {
            for (let x = 0; x <= cols; x++) {
                let left = 0,
                    top = 0;
                for (let i = 0; i < x; i++) {
                    const a = frameAction.tilt(i);
                    left += 80 * Math.cos(a);
                    top += 80 * Math.sin(a);
                }
                for (let i = 0; i < y; i++) {
                    const a = frameAction.tilt(cols + i);
                    left -= 80 * Math.sin(a);
                    top += 80 * Math.cos(a);
                }
                points[y].push([left, top]);
            }
        }
        return v.value.map((_, i) => {
            const x = i % cols,
                y = Math.floor(i / cols);
            return [points[y][x], points[y][x + 1], points[y + 1][x + 1], points[y + 1][x]];
        });
    });

    const frameAction = {
        fixed(i) {
            return !props.state.free && props.data.locked.includes(i);
        },
        tilt(index) {
            return groups.value[index] === groups.value[0] ? 0 : (props.frame?.bend || 0) * 0.085;
        }
    };
</script>
<style scoped lang="scss">
    .wall {
        display: flex;
        flex-direction: column-reverse;
        gap: clamp(1px, 1cqh, 5px);
        justify-content: center;
        height: 97%;
        width: 96%;
        .spot {
            display: grid;
            grid-template-columns: 3em minmax(0, 1fr) 2em;
            flex: 1;
            min-height: 0;
            max-height: 15cqw;
            align-items: center;
            background: #fff7e7;
            color: #733b27;
            border: 0;
            border-radius: 8px;
            padding: 1px 0;
            opacity: 1;
            .bricks {
                display: block;
                position: relative;
                height: 100%;
                overflow: hidden;
                i {
                    position: absolute;
                    top: 0;
                    bottom: 0;
                    width: 20%;
                    box-sizing: border-box;
                    border: 2px solid #fff4d5;
                    border-radius: 6px;
                    background: #d9754b;
                    box-shadow: inset 0 -4px #60271025;
                    &:nth-child(2n) {
                        background: #eb9869;
                    }
                    @media (prefers-reduced-motion: no-preference) {
                        transition: left 0.18s;
                    }
                }
            }
            &:disabled {
                opacity: 1;
            }
            &.checking {
                background: #fff084;
                .bricks i {
                    border-color: #ffed91;
                }
            }
            &.wrong {
                background: #ffc6ae;
                .bricks i {
                    border-color: #8e3125;
                }
            }
        }
    }
    .scaffold {
        position: relative;
        display: grid;
        grid-template: repeat(var(--y), minmax(0, 1fr)) / repeat(var(--x), minmax(0, 1fr));
        width: min(82cqw, calc(80cqh * var(--x) / var(--y)));
        aspect-ratio: var(--x) / var(--y);
        svg {
            position: absolute;
            inset: 0;
        }
        .spot {
            display: grid;
            place-items: center;
            position: relative;
            min-height: 0;
            padding: 0;
            border: 0;
            // 按钮只提供点击区域，已选状态仍需露出下层随框架变形的斜撑。
            &[aria-pressed] {
                background: transparent;
                box-shadow: none;
            }
            color: #486992;
            &:disabled {
                opacity: 1;
            }
            font-size: clamp(13px, min(6cqw, 12cqh), 32px);
            opacity: 1;
        }
    }
</style>
