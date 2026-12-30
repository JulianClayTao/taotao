<template>
    <!-- 各束光按独立通道叠加，颜色和文字成对呈现 -->
    <div v-if="kind === 'gel'" class="theatre">
        <div
            v-for="(target, i) in data.target"
            :key="i"
            class="bay"
            :class="{ showing: frame?.i === i }"
        >
            <div class="sample" v-if="!state.free"
                ><i :style="{ background: colors[target] }"></i>{{ lightNames[target] }}</div
            >
            <div class="sample" v-else>第 {{ i + 1 }} 幕</div>
            <svg viewBox="0 0 140 160" aria-hidden="true">
                <path
                    v-for="j in 3"
                    :key="j"
                    :d="'M' + (j * 40 - 10) + ' 158L33 60H107Z'"
                    :fill="colors[lamps[j - 1]]"
                    :opacity="v[3 * i + j - 1] ? 0.6 : 0.08"
                />
                <circle
                    cx="70"
                    cy="56"
                    r="43"
                    :fill="colors[mixes[i]]"
                    stroke="#fff"
                    stroke-width="3"
                />
                <path
                    d="M46 46Q55 30 74 32"
                    fill="none"
                    stroke="#ffffff77"
                    stroke-width="6"
                    stroke-linecap="round"
                />
                <g
                    :stroke="[0, 4].includes(mixes[i]) ? 'white' : '#203562'"
                    stroke-width="4"
                    stroke-linecap="round"
                    fill="none"
                >
                    <path d="M54 55v4M86 55v4M62 70Q70 80 78 70" />
                </g>
                <text x="70" y="126" fill="#fff" text-anchor="middle" font-size="18">
                    {{ lightNames[mixes[i]] }}
                </text>
            </svg>
            <div class="lights">
                <button
                    v-for="(lamp, j) in lamps"
                    :key="lamp"
                    :data-action="3 * i + j"
                    :aria-label="i + 1 + '号幕' + lightNames[lamp]"
                    :aria-pressed="!!v[3 * i + j]"
                    :disabled="state.won"
                    class="spot"
                    :style="{ '--light': colors[lamp] }"
                    @click="emit('act', 3 * i + j)"
                    >{{ lightNames[lamp][0] }}</button
                >
            </div>
        </div>
    </div>

    <!-- 镜头向右，前后景按各自距离向左平移 -->
    <svg v-else class="view" viewBox="0 0 480 300" role="img" aria-label="从移动的车窗看近树和远山">
        <rect x="5" y="10" width="470" height="280" fill="#2d5672" rx="32" />
        <rect x="16" y="21" width="448" height="225" fill="#98d8f7" rx="23" />
        <circle cx="70" cy="68" r="26" fill="#ffec8f" />
        <path d="M106 86Q99 65 122 66Q132 40 153 63Q177 61 174 86Z" fill="#fffc" />
        <path d="M16 175L130 98L244 175L360 103L464 165V202H16Z" fill="#8bb2ce" />
        <g class="moving" :style="{ transform: 'translateX(' + mountain + 'px)' }">
            <path d="M-146 193L0 82L75 193Z" fill="#6483b1" />
            <path d="M-47 118L0 82L22 115L1 107L-15 121L-20 109Z" fill="#fffbec" />
        </g>
        <path
            d="M16 186Q150 144 265 183T464 175V220Q464 246 440 246H40Q16 246 16 222Z"
            fill="#95d16f"
        />
        <path
            d="M30 214Q120 188 208 210T447 204"
            stroke="#c8e986"
            stroke-width="10"
            fill="none"
            stroke-linecap="round"
        />
        <g class="moving" :style="{ transform: 'translateX(' + tree + 'px)' }">
            <rect x="-9" y="157" width="18" height="72" rx="6" fill="#915337" />
            <path
                d="M0 111Q11 116 33 151L21 150L43 181Q0 197 -43 181L-21 150L-33 151Q-12 116 0 111"
                fill="#197861"
            />
            <path d="M-26 148L0 111L26 148Q0 160 -26 148" fill="#42ae69" />
            <circle cx="-13" cy="140" r="5" fill="#ffdb6d" />
        </g>
        <path
            :d="'M' + tree + ' 111V52H' + mountain + 'V82'"
            fill="none"
            stroke="#275073"
            stroke-width="2.5"
            stroke-dasharray="5 3"
        />
        <g v-for="(x, i) in [tree, mountain]" :key="i">
            <circle :cx="x" cy="52" r="5" fill="#ea6241" />
        </g>
        <rect x="85" y="27" width="187" height="34" rx="10" fill="#fffde9" />
        <text x="178" y="50">错开 {{ Number((frame?.gap || 0).toFixed(1)) }} 格</text>
        <text x="240" y="276" fill="#fff">树距 {{ v[0] }}　山距 6　镜头向右 {{ v[1] }} 格 →</text>
    </svg>
</template>
<script setup>
    import { computed } from 'vue';

    import { lamps, colors, lightNames } from '@/config/lightLab';
    import { lightMix } from '@/utils/learning/maker/optics';

    const props = defineProps({
        kind: String,
        state: Object,
        data: Object,
        frame: Object,
        cursor: Number
    });
    const emit = defineEmits(['act']);
    const v = computed(() => props.state.values);
    const mixes = computed(() => props.data.target.map((_, i) => lightMix(v.value, i)));
    const tree = computed(() => 392 - (props.frame?.near || 0) * 6.8);
    const mountain = computed(() => 392 - (props.frame?.far || 0) * 6.8);
</script>
<style scoped lang="scss">
    .view {
        font-size: 19px;
        text-anchor: middle;
        fill: #234969;
        @media (prefers-reduced-motion: no-preference) {
            .moving {
                transition: transform 0.4s;
            }
        }
    }
    .theatre {
        width: 96%;
        height: 95%;
        display: flex;
        gap: 1.5cqw;
        justify-content: center;
        .bay {
            display: grid;
            grid-template: auto minmax(0, 1fr) auto/minmax(0, 1fr);
            background: linear-gradient(#413463, #202748);
            padding: 1.6cqh 1cqw;
            flex: 1;
            max-width: 51cqw;
            border-radius: 12px;
            gap: 1cqh;
            &.showing {
                box-shadow: inset 0 0 0 4px #ffcb51;
            }
            .sample {
                display: flex;
                align-items: center;
                justify-content: center;
                gap: 5px;
                color: white;
                font-size: clamp(12px, min(4cqw, 10cqh), 19px);
                i {
                    width: 1em;
                    height: 1em;
                    border: 1px solid #fff9;
                    border-radius: 50%;
                }
            }
            .lights {
                display: grid;
                grid-template-columns: repeat(3, minmax(0, 1fr));
                gap: 2px;
                .spot {
                    min-height: clamp(27px, 10cqh, 44px);
                    padding: 2px 0;
                    background: #fff;
                    color: #20355c;
                    border: 0;
                    border-radius: 7px;
                    box-shadow: inset 0 -5px var(--light);
                    font-size: clamp(12px, 3cqw, 17px);
                    &[aria-pressed='true'] {
                        background: var(--light);
                        color: #192646;
                        box-shadow: inset 0 0 0 2px white;
                        &:last-child {
                            color: white;
                        }
                    }
                }
            }
        }
    }
</style>
