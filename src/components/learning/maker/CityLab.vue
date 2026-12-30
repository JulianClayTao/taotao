<template>
    <!-- 路口每拍加车、放行。巴士按站显示座位上的目的地 -->
    <div class="station">
        <svg
            viewBox="0 0 480 190"
            role="img"
            :aria-label="cross ? '蓝橙两支车队的长度' : '车上乘客的目的站'"
        >
            <g v-if="cross">
                <rect x="4" y="4" width="472" height="182" rx="21" fill="#445473" />
                <path d="M8 95H472" stroke="#fffacf" stroke-width="4" stroke-dasharray="12 7" />
                <path d="M333 10V181" stroke="#fff" stroke-width="6" />
                <g
                    v-for="(color, i) in ['#52c9ff', '#ffa453']"
                    :key="i"
                    :transform="'translate(0 ' + (51 + i * 88) + ')'"
                >
                    <text x="15" y="7" fill="white" font-size="20">
                        {{ i ? '橙' : '蓝' }} {{ waiting[i] }}
                    </text>
                    <text v-if="!frame" x="111" y="7" fill="#fffde6" font-size="20">
                        第一拍来车
                    </text>
                    <g
                        v-for="j in waiting[i] + Number(frame?.lane === i && frame.moved)"
                        :key="j > waiting[i] ? 'pass' + frame.i : j"
                        :class="{ pass: j > waiting[i] }"
                        :transform="'translate(' + (j > waiting[i] ? 394 : 339 - j * 48) + ' 0)'"
                    >
                        <rect
                            width="41"
                            height="33"
                            y="-16"
                            rx="9"
                            :fill="color"
                            stroke="#1a3251"
                            stroke-width="2"
                        />
                        <path d="M10 -13H23L31 -9V10L24 13H10Z" fill="#325477" />
                        <path d="M12 -10H20V10H12Z" fill="#b8e8ef" />
                        <path d="M39 -11v6m0 10v6" stroke="#fffadc" stroke-width="4" />
                    </g>
                    <circle
                        cx="359"
                        cy="0"
                        r="14"
                        :fill="frame?.lane === i ? '#5aeda1' : '#ef736a'"
                        stroke="white"
                        stroke-width="3"
                    />
                    <path
                        d="M353 0h12m-5 -6l6 6 -6 6"
                        stroke="#243458"
                        stroke-width="3"
                        fill="none"
                        v-if="frame?.lane === i"
                    />
                </g>
            </g>
            <g v-else>
                <path d="M4 159H476" stroke="#72a56a" stroke-width="7" />
                <rect
                    x="22"
                    y="8"
                    width="391"
                    height="145"
                    rx="25"
                    fill="#ffb948"
                    stroke="#7d533b"
                    stroke-width="5"
                />
                <path d="M24 109H411V132H24" fill="#ed7943" />
                <g
                    v-for="n in data.cap"
                    :key="n"
                    :transform="'translate(' + (51 + ((n - 0.5) * 338) / data.cap) + ' 61)'"
                >
                    <rect
                        x="-36"
                        y="-41"
                        width="72"
                        height="78"
                        rx="12"
                        fill="#d9f5ff"
                        stroke="#7a5d45"
                        stroke-width="4"
                    />
                    <g v-if="frame?.riders[n - 1]">
                        <g fill="#c97c41" stroke="#703f2d" stroke-width="2">
                            <circle v-for="x in [-18, 18]" :key="x" :cx="x" cy="-26" r="10" />
                            <ellipse cy="-8" rx="27" ry="23" />
                        </g>
                        <path
                            d="M-17 -17Q-9 -22 0 -13Q12 -23 20 -15Q32 12 0 12Q-30 10 -17 -17"
                            fill="#fff3d4"
                        />
                        <path
                            d="M-10 -10v3M10 -10v3M-3 -4Q0 2 3 -4"
                            stroke="#653932"
                            stroke-width="4"
                            stroke-linecap="round"
                        />
                        <text y="31" font-size="19" fill="#275583" text-anchor="middle">
                            去 {{ frame.riders[n - 1] + 1 }}
                        </text>
                    </g>
                    <text v-else y="6" text-anchor="middle" font-size="20" fill="#55728c">
                        空座
                    </text>
                </g>
                <circle
                    v-for="x in [86, 349]"
                    :key="x"
                    :cx="x"
                    cy="145"
                    r="24"
                    stroke="#344365"
                    fill="#ffebbd"
                    stroke-width="12"
                />
                <text x="222" y="134" fill="white" text-anchor="middle" font-size="21">
                    已接 {{ frame?.total || 0 }} 人
                </text>
                <path d="M446 89V159" stroke="#78573a" stroke-width="6" />
                <circle cx="446" cy="67" r="27" fill="#287769" stroke="#fff" stroke-width="3" />
                <text x="446" y="75" font-size="22" text-anchor="middle" fill="white">
                    {{ (frame?.i || 0) + 1 }}
                </text>
            </g>
        </svg>
        <div class="board" :style="{ '--n': v.length }">
            <div class="legend" v-if="cross"><span>拍</span><span>来</span><span>放</span></div>
            <div class="legend" v-else><span>站→去</span><span>等车</span><span>上车</span></div>
            <button
                v-for="(value, i) in v"
                :key="i"
                class="spot"
                :class="{ here: frame?.i === i, error: frame?.i === i && frame.error }"
                :disabled="state.won"
                :data-action="i"
                @click="emit('act', i)"
            >
                <template v-if="cross">
                    <span>{{ i + 1 }}</span>
                    <span>{{ data.flow[i] }}</span>
                    <b :class="{ orange: !value }">{{ value ? '蓝' : '橙' }}</b>
                </template>
                <template v-else>
                    <span>{{ i + 1 }}→{{ data.to[i] + 1 }}</span>
                    <span>{{ data.waiting[i] }}</span>
                    <b :class="{ blank: !value }">{{ value || '＋' }}</b>
                </template>
            </button>
        </div>
    </div>
</template>
<script setup>
    import { computed } from 'vue';

    import { arrivals } from '@/utils/learning/maker/transit';

    const props = defineProps({
        kind: String,
        state: Object,
        data: Object,
        frame: Object,
        cursor: Number
    });
    const cross = props.kind === 'cross';
    const emit = defineEmits(['act']);
    const v = computed(() => props.state.values);
    const waiting = computed(() => props.frame?.waiting || arrivals(props.data.flow[0]));
</script>
<style scoped lang="scss">
    .station {
        .pass {
            @media (prefers-reduced-motion: no-preference) {
                animation: passing 0.42s ease-out;
            }
        }
        display: grid;
        width: 96%;
        height: 95%;
        gap: 2cqh;
        grid-template-rows: minmax(0, 1fr) clamp(71px, 39cqh, 132px);
        .board {
            display: grid;
            grid-template-columns: auto repeat(var(--n), minmax(0, 1fr));
            gap: clamp(2px, 1cqw, 7px);
            .legend,
            .spot {
                display: grid;
                grid-template-rows: repeat(3, minmax(0, 1fr));
                align-items: center;
                justify-items: stretch;
                text-align: center;
                padding: 1px;
                font-size: clamp(12px, min(3.6cqw, 9cqh), 19px);
                white-space: nowrap;
            }
            .spot {
                background: #fffdf6;
                color: #244e63;
                border: 2px solid #ffffff80;
                box-shadow: 0 2px #36608329;
                border-radius: 7px;
                b {
                    border-radius: 5px;
                    display: grid;
                    align-items: center;
                    background: #2469a4;
                    color: white;
                    height: 100%;
                    &.orange {
                        background: #b6501f;
                    }
                    &.blank {
                        background: #deeee9;
                        color: #116552;
                    }
                }
                &.here {
                    border-color: #006456;
                    background: #ccffe0;
                }
                &.error {
                    background: #ffd8ce;
                    border-color: #cb4423;
                }
            }
        }
        @container (max-height:210px) and (min-width:430px) {
            grid-template: minmax(0, 1fr) / minmax(0, 1fr) minmax(269px, 54%);
            gap: 5px;
        }
    }
    @keyframes passing {
        from {
            transform: translateX(291px);
        }
        to {
            transform: translateX(394px);
        }
    }
</style>
