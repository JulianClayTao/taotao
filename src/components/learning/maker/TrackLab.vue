<template>
    <!-- 轨道只画已选择的方向。每一层的按钮与分叉从上往下对应 -->
    <div v-if="kind === 'marble'" class="runway">
        <div class="hill">
            <svg
                :viewBox="'0 0 360 ' + (values.length * 48 + 118)"
                aria-label="滚珠轨道"
                role="img"
            >
                <path
                    :d="'M0 70Q90 15 180 70T360 70V' + (values.length * 48 + 94) + 'H0Z'"
                    fill="#85d2b0"
                    opacity=".45"
                />
                <path
                    v-for="col in 5"
                    :key="col"
                    :d="'M' + (col * 68 - 24) + ' 44v' + values.length * 48"
                    stroke="#53acac"
                    stroke-dasharray="4 5"
                    stroke-width="2"
                />
                <g v-for="(segment, i) in path" :key="i" fill="none" stroke-linecap="round">
                    <path :d="segment.line" stroke="#5e4052" stroke-width="21" />
                    <path
                        :d="segment.line"
                        :stroke="cursor > i ? '#ffa357' : '#faf1c8'"
                        stroke-width="14"
                    />
                    <circle :cx="segment.x" :cy="segment.y" r="6" fill="#805b51" />
                </g>
                <g
                    v-for="[row, col] in data.stars"
                    :key="row"
                    :transform="'translate(' + (44 + col * 68) + ' ' + (44 + row * 48) + ')'"
                >
                    <path
                        d="M0 -20L6 -7L21 -6L10 5L14 20L0 12L-14 20L-10 5L-21 -6L-6 -7Z"
                        fill="#ffe249"
                        stroke="#a95914"
                        stroke-width="3"
                    />
                </g>
                <g
                    v-for="n in 5"
                    :key="n"
                    :transform="
                        'translate(' + (n * 68 - 24) + ' ' + (68 + values.length * 48) + ')'
                    "
                >
                    <path
                        v-if="n - 1 === data.end"
                        d="M-27 9V-42L0 -32L-27 -21"
                        stroke="#b23b34"
                        fill="#ff5c45"
                        stroke-width="4"
                    />
                    <path
                        d="M-27 0L-22 36H22L27 0Z"
                        :fill="n - 1 === data.end ? '#ffb947' : '#479fa7'"
                        stroke="#604955"
                        stroke-width="3"
                    />
                    <text y="25" fill="#fff" font-size="21" text-anchor="middle">{{ n }}</text>
                </g>
                <g
                    class="ball"
                    :style="{
                        '--x': 44 + (frame?.col ?? 2) * 68 + 'px',
                        '--y':
                            44 +
                            Math.min(cursor, path.length) * 48 +
                            (frame && cursor === values.length && !frame.error ? 30 : 0) +
                            'px'
                    }"
                >
                    <circle r="16" stroke="#843235" stroke-width="3" fill="#fe6d43" />
                    <circle cx="-5" cy="-6" r="5" fill="#fff9af" />
                </g>
            </svg>
        </div>
        <div class="switches">
            <button
                class="spot"
                v-for="(v, i) in values"
                :key="i"
                :data-action="i"
                :disabled="state.won"
                :class="{ here: frame && cursor === i + 1 }"
                @click="emit('act', i)"
            >
                {{ i + 1 }} 层 <b>{{ v > 0 ? '↘' : '↙' }}</b>
            </button>
        </div>
    </div>

    <!-- 吊钩只能从顶端取货，颜色和字母共同标识箱子 -->
    <div class="depot" v-else>
        <div class="order" v-if="!state.free">
            <b>目标</b>
            <div v-for="(pile, i) in data.target" :key="i"
                >{{ names[i] }}
                <span class="pile"
                    ><i v-for="v in pile" :key="v" :class="v">{{ v }}</i></span
                >
            </div>
        </div>
        <div v-else>已搬 {{ state.moves || 0 }} 步 · 每站最多三箱</div>
        <div class="factory">
            <div class="hoist" :style="{ left: ((state.from ?? 1) * 100) / 3 + '%' }">
                <svg viewBox="0 0 100 70" aria-hidden="true">
                    <rect
                        x="12"
                        y="1"
                        width="76"
                        height="26"
                        rx="6"
                        fill="#ffb13f"
                        stroke="#644739"
                        stroke-width="4"
                    />
                    <path
                        d="M26 24L37 5M47 24L58 5M68 24L79 5M50 28V46C73 53 42 79 36 56"
                        stroke="#67413d"
                        stroke-width="6"
                        stroke-linecap="round"
                        fill="none"
                    />
                </svg>
                <i v-if="state.hand" :class="state.hand">{{ state.hand }}</i>
            </div>
            <button
                v-for="(pile, i) in values"
                :key="i"
                class="spot"
                :data-action="i"
                :disabled="state.won"
                @click="emit('act', i)"
                :aria-label="names[i] + '站，从下到上' + (pile || '空')"
            >
                <span class="pile"
                    ><i v-for="v in pile" :key="v" :class="v">{{ v }}</i></span
                >
                <b>{{ names[i] }}站</b>
            </button>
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
    const names = ['甲', '乙', '丙'];
    const emit = defineEmits(['act']);
    const values = computed(() => props.state.values);
    const path = computed(() => {
        const segments = [];
        let x = 180;
        let y = 44;
        for (const direction of values.value) {
            const next = x + direction * 68;
            if (next < 44 || next > 316) break;
            const line = 'M' + x + ' ' + y + 'L' + next + ' ' + (y + 48);
            x = next;
            y += 48;
            segments.push({ x, y, line });
        }
        return segments;
    });
</script>
<style lang="scss" scoped>
    .runway,
    .depot {
        width: 100%;
        height: 100%;
        padding: 2cqh 3cqw;
    }
    .runway {
        display: grid;
        grid-template-columns: minmax(0, 1fr) 27%;
        grid-template-rows: minmax(0, 1fr);
        gap: 2cqw;
        .hill {
            display: grid;
            grid-template: minmax(0, 1fr) / minmax(0, 1fr);
            place-items: center;
        }
        .ball {
            transform: translate(var(--x), var(--y));
        }
        .switches {
            display: flex;
            flex-direction: column;
            justify-content: center;
            gap: min(5px, 1cqh);
            min-height: 0;
            button.spot {
                padding: 0;
                font-size: clamp(12px, 3cqw, 18px);
                min-height: 0;
                flex: 1;
                max-height: 55px;
                border-radius: 8px;
                line-height: 1.1;
                color: #244756;
                background: #fffaf0;
                box-shadow: 0 2px 0 #90b2a9;
                &.here {
                    background: #ffd660;
                }
                b {
                    font-size: 1.25em;
                    margin-left: 3px;
                }
            }
        }
        @container (max-height:205px) {
            grid-template-columns: minmax(0, 1fr) 36%;
            .switches {
                display: grid;
                grid-template-columns: 1fr 1fr;
                grid-auto-rows: 1fr;
                align-content: center;
            }
        }
    }
    .depot {
        display: flex;
        flex-direction: column;
        gap: 2cqh;
        align-items: center;
        font-weight: 700;
        --box: min(11cqh, 11cqw);
        .order {
            display: flex;
            gap: 4cqw;
            align-items: center;
            justify-content: center;
            background: #fff9;
            border-radius: 12px;
            padding: 1cqh 3cqw;
            div {
                display: flex;
                align-items: center;
                gap: 4px;
            }
            .pile {
                min-height: clamp(36px, 19cqh, 66px);
                width: 23px;
                background: #c9e4dc;
                border-bottom: 3px solid #356e78;
                i {
                    font-size: clamp(10px, 5cqh, 15px);
                    line-height: 1;
                    width: 100%;
                    height: clamp(12px, 6cqh, 21px);
                    border: 1px solid #633b32;
                    border-radius: 3px;
                }
            }
        }
        i {
            font-style: normal;
            display: grid;
            place-items: center;
            background: #ffc055;
            color: #463029;
            width: calc(1.25 * var(--box));
            height: var(--box);
            border-radius: 5px;
            border: 2px solid #603c38;
            font-size: clamp(12px, 6cqh, 22px);
            font-weight: 800;
            line-height: 1;
            &.B {
                background: #62d3c7;
            }
            &.C {
                background: #ff9079;
            }
            &.D {
                background: #bcafff;
            }
        }
        .pile {
            display: flex;
            flex-direction: column-reverse;
            align-items: center;
        }
        .factory {
            position: relative;
            width: 100%;
            flex: 1;
            display: flex;
            align-items: flex-end;
            border-top: 5px solid #4d6671;
            min-height: 0;
            .hoist {
                position: absolute;
                top: 0;
                width: 33.333%;
                height: 17cqh;
                display: flex;
                align-items: center;
                flex-direction: column;
                pointer-events: none;
                z-index: 1;
                svg {
                    height: 100%;
                    flex-shrink: 0;
                }
                i {
                    flex-shrink: 0;
                }
            }
            button.spot {
                display: flex;
                flex-direction: column;
                align-items: center;
                justify-content: flex-end;
                height: calc(3 * var(--box) + 10cqh);
                width: 32%;
                margin: 0 0.66%;
                background: #fff9;
                border: 2px dashed #44858577;
                border-radius: 10px;
                padding: 0;
                b {
                    background: #246977;
                    color: white;
                    width: 100%;
                    border-radius: 6px;
                    line-height: 1.25;
                    font-size: clamp(12px, 5cqh, 18px);
                    padding: 1cqh;
                }
            }
        }
        @container (max-height:200px) {
            flex-direction: row;
            gap: 2cqw;
            --box: 13cqh;
            .order {
                gap: 2px;
                flex-direction: column;
                div {
                    font-size: 12px;
                }
            }
            .factory {
                height: 96%;
            }
        }
    }
    @media (prefers-reduced-motion: no-preference) {
        .ball {
            transition: transform 0.4s ease-in;
        }
        .hoist {
            transition: left 0.25s ease-out;
        }
    }
</style>
