<template>
    <!-- 用两个圆的相对位置演示日食，纸月亮沿刻度移动 -->
    <div class="eclipses" v-if="kind === 'eclipse'">
        <svg viewBox="0 0 500 222" role="img" :aria-label="'月亮距中心 ' + values[0] + ' 格'">
            <circle cx="250" cy="106" r="73" fill="#fcae5424" />
            <circle cx="250" cy="106" r="63" fill="#fcae5445" />
            <circle cx="250" cy="106" r="52" fill="#ffdc65" />
            <path
                d="M208 102Q213 73 240 66"
                stroke="#fff4be"
                stroke-width="8"
                fill="none"
                stroke-linecap="round"
            />
            <g :class="{ move: true }" :style="{ '--x': values[0] * 30 + 'px' }">
                <circle
                    cx="250"
                    cy="106"
                    :r="values[1] ? 64 : 38"
                    fill="#202947"
                    stroke="#a0aad2"
                    stroke-width="2"
                />
                <circle
                    v-for="(r, i) in [10, 5, 8]"
                    :key="i"
                    :cx="232 + i * 16"
                    :cy="[93, 117, 99][i]"
                    :r="r"
                    fill="#2f3962"
                />
            </g>
            <path d="M122 190H378" stroke="#efeffc" stroke-width="2" />
            <circle
                v-for="i in 9"
                :key="i"
                :cx="100 + 30 * i"
                cy="190"
                :r="i === 5 ? 6 : 4"
                :fill="i === 5 ? '#ffbd46' : '#fff'"
            />
            <path
                d="M-9 205H9L0 192Z"
                :transform="'translate(' + (250 + 30 * values[0]) + ')'"
                fill="#ffb532"
            />
        </svg>
        <b>{{ state.show ? state.last.label : '看纸太阳还露出多少' }}</b>
    </div>

    <!-- 太阳板和电池共用一格能量单位 -->
    <div v-else-if="kind === 'solar'" class="power" :class="{ night: cursor === 2 }">
        <div class="supply">
            <svg viewBox="0 0 360 130" aria-hidden="true">
                <circle
                    v-if="cursor !== 2"
                    cx="54"
                    cy="53"
                    r="28"
                    fill="#ffce54"
                    stroke="#ffe979"
                    stroke-width="7"
                />
                <path
                    v-if="cursor !== 2"
                    d="M54 5V15M13 53H3M83 23L92 14M25 23L16 14M94 53H106"
                    stroke="#ffcf68"
                    stroke-linecap="round"
                    stroke-width="6"
                />
                <path d="M0 122Q69 91 145 104Q289 77 360 105V130H0Z" fill="#7883ac" />
                <path
                    d="M154 98V75A48 48 0 0 1 250 75V98Z"
                    fill="#fff4e4"
                    stroke="#372c64"
                    stroke-width="4"
                />
                <path
                    d="M197 95V52H212V95M252 80H304V35"
                    stroke="#9282c2"
                    fill="none"
                    stroke-width="7"
                />
                <rect x="143" y="90" width="119" height="15" rx="7" fill="#6dc2d3" />
                <circle
                    v-for="x in [173, 204, 235, 304]"
                    :key="x"
                    :cx="x"
                    :cy="x === 304 ? 29 : 65"
                    r="10"
                    :fill="lit ? '#ffba35' : '#214674'"
                    stroke="#273953"
                    stroke-width="3"
                />
                <path
                    d="M88 109L111 75M115 96L89 79Q108 62 115 96"
                    stroke="#d2def7"
                    stroke-width="6"
                />
            </svg>
        </div>
        <div class="panels">
            <button
                v-for="(n, i) in data.panels"
                :key="i"
                class="spot"
                :data-action="i"
                :aria-label="'太阳板' + (i + 1) + ' 充' + n + '格'"
                :aria-pressed="!!values[i]"
                :disabled="state.won"
                @click="emit('act', i)"
                ><i />+ {{ n }}</button
            >
        </div>
        <div class="battery"
            ><span>存电 {{ energy }} / {{ data.cap }}</span
            ><div><i v-for="n in data.cap" :key="n" :class="{ lit: n <= energy }" /></div
            ><span>夜用 {{ data.night }}</span></div
        >
    </div>

    <!-- 相同高度出发，按简化的稳定速度模型决定到达次序 -->
    <div v-else class="race">
        <div class="clouds" />
        <div v-for="([area, mass], i) in [data.blue, values]" :key="i" class="lane">
            <b>{{ i ? '橙' : '蓝' }} · 面 {{ area }}　重 {{ mass }}</b>
            <div
                class="drop"
                :key="state.runs"
                :class="{ flying: state.show }"
                :style="{ '--time': 1.4 * Math.sqrt(area / mass) + 's' }"
            >
                <svg viewBox="0 0 180 144" aria-hidden="true">
                    <g :transform="'translate(90 0) scale(' + Math.sqrt(area / 3) + ' 1)'">
                        <path
                            d="M-83 52L-16 113M-28 52L-9 113M28 52L9 113M83 52L16 113"
                            stroke="#395772"
                            stroke-width="3"
                        />
                        <path
                            d="M-83 57C-72 -14 72 -14 83 57Q56 42 28 57Q0 43 -28 57Q-56 42 -83 57Z"
                            :fill="i ? '#ff8354' : '#417fdc'"
                            stroke="#354975"
                            stroke-width="3"
                        />
                        <path d="M-28 55Q-26 23 0 4Q26 23 28 55Q0 43 -28 55" fill="#fffce4" />
                    </g>
                    <rect
                        x="63"
                        y="107"
                        width="54"
                        height="33"
                        rx="7"
                        fill="#ffcb5c"
                        stroke="#354975"
                        stroke-width="3"
                    />
                    <text x="90" y="132" font-size="23" text-anchor="middle" fill="#67381a">
                        {{ mass }}
                    </text>
                </svg>
            </div>
        </div>
    </div>
</template>
<script setup>
    import { computed } from 'vue';

    import { charge } from '@/utils/learning/maker/mission';

    const props = defineProps({
        kind: String,
        data: Object,
        state: Object,
        frame: Object,
        cursor: Number
    });
    const emit = defineEmits(['act']);
    const values = computed(() => props.state.values);
    const energy = computed(() => props.frame?.energy ?? props.data.initial);
    const lit = computed(() => props.cursor !== 2 || charge(props.data, values.value).balance >= 0);
</script>
<style scoped lang="scss">
    .eclipses,
    .power,
    .race {
        height: 100%;
        width: 100%;
        position: relative;
    }
    .eclipses {
        display: grid;
        grid-template-rows: minmax(0, 1fr) auto;
        place-items: center;
        .move {
            transform: translateX(var(--x));
        }
        @media (prefers-reduced-motion: no-preference) {
            .move {
                transition: transform 0.24s;
            }
        }
    }
    .power {
        display: grid;
        grid-template-rows: minmax(0, 1fr) auto auto;
        gap: 3cqh;
        padding: 3cqh 4%;
        &.night {
            background: #17234599;
        }
        .supply {
            min-height: 0;
            display: flex;
        }
        .panels,
        .battery {
            display: flex;
            gap: 2cqw;
            align-items: center;
            justify-content: center;
        }
        .panels button.spot {
            width: 20%;
            background: #393f67;
            color: white;
            border: 2px solid #8c9dc9;
            padding: 4px;
            font-size: clamp(13px, 3.6cqw, 20px);
            opacity: 1;
            i {
                display: block;
                margin: 0 auto 4px;
                width: 90%;
                height: min(12cqh, 56px);
                border: 2px solid #c4d5fb;
                transform: skewX(-10deg);
                background:
                    repeating-linear-gradient(90deg, #e6eeff88 0 2px, transparent 2px 25%),
                    linear-gradient(transparent 47%, #c4d5fb 48% 53%, transparent 54%), #485783;
            }
            &[aria-pressed='true'] {
                background: #28539b;
                border-color: #ffda54;
                color: #ffec91;
                i {
                    background-color: #4497de;
                }
            }
        }
        .battery {
            padding: 6px;
            background: #101b44bd;
            border-radius: 10px;
            color: white;
            div {
                display: flex;
                gap: 2px;
                border: 2px solid white;
                border-radius: 5px;
                padding: 3px;
                flex: 1;
                max-width: 43%;
            }
            i {
                height: clamp(13px, 6cqh, 28px);
                flex: 1;
                background: #ffffff35;
                &.lit {
                    background: #6af7b4;
                }
            }
        }
        @container (max-height:185px) {
            grid-template-columns: 3fr 4fr;
            grid-template-rows: minmax(0, 1fr) auto;
            .battery {
                grid-column: 1/-1;
            }
        }
    }
    .race {
        display: flex;
        .clouds {
            position: absolute;
            inset: 0;
            background:
                radial-gradient(ellipse 19% 9% at 12% 26%, white 98%, transparent),
                radial-gradient(ellipse 21% 10% at 92% 52%, #ffffffba 98%, transparent),
                linear-gradient(transparent 91%, #a3d38d 91%);
        }
        .lane {
            position: relative;
            flex: 1;
            text-align: center;
            padding-top: 5px;
            b {
                padding: 4px 8px;
                background: #fff9;
                border-radius: 9px;
            }
            .drop {
                position: absolute;
                height: 42%;
                top: 18%;
                width: 100%;
                &.flying {
                    transform: translateY(90%);
                }
            }
        }
        @media (prefers-reduced-motion: no-preference) {
            .lane .drop.flying {
                animation: glide var(--time) linear both;
            }
        }
    }
    @keyframes glide {
        from {
            transform: translateY(0);
        }
    }
</style>
