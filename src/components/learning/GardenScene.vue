<template>
    <!-- 土层剖面露出根系，方便对比地上和地下的变化 -->
    <g v-if="story === 'sunflower'" class="garden">
        <g class="sunshine"><NatureSprite kind="sun" x="28" y="6" width="33" height="33" /></g>
        <ellipse cx="125" cy="118" rx="72" ry="5" fill="#435c253b" />
        <path fill="#86472e" d="M55 86H196L193 110Q192 121 176 121H74Q58 121 57 110Z" />
        <path fill="#b66941" d="M55 86H196L191 109Q190 117 176 117H74Q61 117 60 109Z" />
        <path fill="#d98c55" d="M55 87H196L194 96Q186 93 167 97T125 98T88 96T57 99Z" />
        <path
            stroke="#efb878"
            stroke-width="2.5"
            d="M68 98l2 -.4M85 105l1 1M165 108l4 1M179 101h2M101 113h2M144 99h1"
        />
        <path stroke="#944929" stroke-width="2.4" d="M74 110h3M99 98h2M151 112h2M180 111h1" />
        <path fill="#599336" d="M52 86H199Q202 95 182 93T142 94T103 93T67 94Q50 96 52 86" />
        <path
            fill="#84bd39"
            d="M52 86Q54 80 73 83Q66 72 79 80Q83 68 84 83Q123 80 163 83Q166 70 170 81Q183 73 176 83Q197 80 199 86Q192 92 173 89T136 90T92 89T52 86"
        />
        <path
            stroke="#c8e665"
            stroke-width="2"
            d="M58 85q6 -1 14 0M91 85q14 -2 24 0M143 85q9 -1 16 0M181 85h10"
        />

        <!-- 播种和浇水 -->
        <path
            v-if="step"
            class="root"
            stroke="#ffeabb"
            stroke-width="2"
            fill="none"
            :d="
                step === 1
                    ? 'M130 98C129 105 121 102 123 114M126 104Q131 105 132 109'
                    : 'M125 87C130 103 120 108 127 118M126 101Q114 101 109 112M117 104Q119 109 116 114M124 107Q135 106 140 115M126 97Q135 95 141 101M126 94Q118 91 112 98'
            "
        />
        <g v-if="step < 2" transform="translate(125 96) rotate(24)">
            <path fill="#623625" d="M-13 0C-6 -7 11 -12 12 0C11 10 -5 9 -13 0" />
            <path fill="#e8b475" d="M-11 -.4Q4 -9 9 -4Q3 -4 -3 1Q-7 2 -11 -.4" />
            <path d="M-5 3Q3 0 6 -4" stroke="#efbf7d" fill="none" stroke-width="1.5" />
        </g>
        <g v-if="step === 1" class="pour">
            <NatureSprite kind="can" x="132" y="19" width="46" height="46" />
        </g>
        <g v-if="step === 1" class="sprinkle" fill="#55c6f6" stroke="#238bc5" stroke-width=".6">
            <path
                v-for="number in 7"
                :key="number"
                :transform="`translate(${113 + number * 3.7} ${54 - (number % 3) * 5})`"
                d="M0 0Q5 7 0 7Q-5 7 0 0"
            />
        </g>

        <!-- 两片叶子长出后，花盘朝着孩子展开 -->
        <g v-if="step >= 2" class="plant" :key="step">
            <path
                stroke="#4a8b35"
                stroke-width="5"
                fill="none"
                :d="step === 2 ? 'M125 87Q124 78 126 71' : 'M125 87Q121 59 126 34'"
            />
            <g :transform="step === 2 ? 'translate(125 73) scale(.78)' : 'translate(124 72)'">
                <g
                    v-for="side in [-1, 1]"
                    :key="side"
                    :transform="`translate(0 ${side * -4}) scale(${side} 1)`"
                >
                    <path fill="#3e8c43" d="M0 0Q1 -24 36 -19Q28 8 0 0" />
                    <path fill="#81c94a" d="M0 0Q1 -24 36 -19Q10 -9 0 0" />
                    <path d="M0 0Q8 -9 26 -15" fill="none" stroke="#c9eb6b" stroke-width="1.3" />
                </g>
            </g>
            <g v-if="step === 3" transform="translate(125 32)">
                <g v-for="petal in 12" :key="petal" :transform="`rotate(${petal * 30})`">
                    <ellipse cy="-18" rx="5.6" ry="10" fill="#ffb52c" />
                    <ellipse cy="-20" rx="4.9" ry="8.3" fill="#ffdc41" />
                    <path
                        d="M-2 -22Q-2 -25 0 -26"
                        stroke="#fff48d"
                        fill="none"
                        stroke-width="1.7"
                    />
                </g>
                <circle r="15" fill="#985229" />
                <circle r="14" cy="-1" fill="#c47639" />
                <path d="M-10 -8Q-7 -12 -3 -12" stroke="#f0a75a" stroke-width="2" fill="none" />
                <path
                    d="M-6 -3v2M6 -3v2M-3 3Q0 7 3 3"
                    fill="none"
                    stroke="#462825"
                    stroke-width="2.2"
                />
                <path d="M-10 2h2M8 2h2" stroke="#ffa473" stroke-width="2.5" />
            </g>
        </g>
    </g>

    <!-- 叶片上的卵、幼虫和枝下的蛹共用同一处观察位置 -->
    <g v-else class="insects">
        <path fill="#804a32" d="M0 51Q61 30 158 23Q161 24 158 26Q67 38 0 67Z" />
        <path fill="#bb7344" d="M0 51Q61 30 158 23Q62 36 0 59Z" />
        <path fill="#398143" d="M72 37Q63 12 34 17Q48 42 72 37M87 34Q90 7 121 8Q111 29 87 34" />
        <path fill="#82c849" d="M72 37Q63 12 34 17Q52 21 72 37M87 34Q90 7 121 8Q104 13 87 34" />
        <path
            fill="#377f43"
            d="M0 115Q43 111 58 103C95 63 150 69 202 94Q123 124 62 109Q32 119 0 122Z"
        />
        <path fill="#8ec641" d="M59 105C95 63 150 69 202 94Q132 87 59 105" />
        <path
            stroke="#cbea78"
            stroke-width="1.6"
            fill="none"
            d="M58 106Q134 88 194 94M100 98Q99 93 90 87M120 94Q118 87 110 82M145 93Q140 86 133 83M128 94Q132 100 143 105M98 98L109 109"
        />
        <g v-if="step === 0" class="egg">
            <ellipse cx="126" cy="93" rx="17" ry="3" fill="#4265356e" />
            <path
                fill="#fff6bd"
                stroke="#ddb861"
                stroke-width="1"
                d="M111 82C111 55 136 50 140 80C144 98 111 101 111 82"
            />
            <path stroke="#fff" stroke-width="3" fill="none" d="M117 77Q118 70 124 67" />
            <path fill="#f1d489" d="M113 89Q135 95 137 73Q146 101 113 89" />
        </g>
        <g v-else-if="step === 1" class="caterpillar">
            <g
                v-for="part in 5"
                :key="part"
                :transform="`translate(${76 + part * 13} ${74 + Math.round(Math.sin(part * 1.6) * 5)})`"
            >
                <ellipse cy="10" rx="3" ry="4" fill="#544739" />
                <circle
                    r="10"
                    :fill="part % 2 ? '#bada48' : '#81c03f'"
                    stroke="#568d35"
                    stroke-width="1.3"
                />
                <ellipse cx="-3" cy="-4" rx="3" ry="2" fill="#f2f8ab" />
            </g>
            <path
                stroke="#76422c"
                fill="none"
                stroke-width="1.7"
                d="M143 61Q142 52 136 50M152 61Q151 52 158 49"
            />
            <circle cx="136" cy="50" r="2" fill="#ed9858" /><circle
                cx="158"
                cy="49"
                r="2"
                fill="#ed9858"
            />
            <circle cx="148" cy="70" r="14" fill="#ffcf63" stroke="#ea9544" stroke-width="1.2" />
            <path
                stroke="#553930"
                fill="none"
                stroke-width="2.3"
                d="M142 67v2M154 67v2M145 74q3 4 6 0"
            />
            <path d="M138 73h2M156 73h2" stroke="#fd8d6b" stroke-width="2.5" />
        </g>
        <g v-else-if="step === 2" class="chrysalis">
            <path
                fill="#82bd39"
                stroke="#458542"
                stroke-width="1.6"
                d="M126 30C125 37 111 38 115 51Q119 69 126 72Q134 68 138 51C142 39 128 37 126 30Z"
            />
            <path
                d="M116 47Q126 52 137 47M120 54Q126 57 132 54M122 61Q126 63 130 61"
                fill="none"
                stroke="#e4ee7b"
                stroke-width="2.2"
            />
            <path d="M120 44Q121 41 125 39" fill="none" stroke="#e4ee7b" stroke-width="2.4" />
        </g>
        <g v-else class="flight">
            <NatureSprite kind="butterfly" x="103" y="27" width="66" height="66" />
        </g>
    </g>
</template>
<script setup>
    import NatureSprite from './NatureSprite.vue';

    defineProps({
        story: { type: String, required: true },
        step: { type: Number, required: true }
    });
</script>
<style scoped lang="scss">
    .garden .pour {
        display: none;
    }
    @media (prefers-reduced-motion: no-preference) {
        .garden {
            .plant {
                transform-origin: 125px 87px;
                animation: grow 1.05s ease-out both;
            }
            .sprinkle {
                animation: water 0.5s 0.3s ease-in 2 both;
            }
            .pour {
                display: block;
                transform-origin: 154px 40px;
                animation: pour 1.7s ease-in-out both;
            }
            .root {
                stroke-dasharray: 92;
                animation: root 1.4s 0.7s ease-out both;
            }
        }
        .insects {
            .egg {
                transform-origin: 126px 94px;
                animation: wiggle 2s ease-in-out infinite;
            }
            .caterpillar {
                animation: crawl 1.4s ease-out both;
            }
            .chrysalis {
                transform-origin: 126px 31px;
                animation: wiggle 3s ease-in-out infinite;
            }
            .flight {
                transform-origin: 136px 60px;
                animation: flutter 0.68s ease-in-out infinite alternate;
            }
        }
    }
    @keyframes pour {
        from,
        to {
            opacity: 0;
            transform: translate(40px, -12px);
        }
        22%,
        73% {
            opacity: 1;
            transform: rotate(-28deg);
        }
    }
    @keyframes root {
        from {
            stroke-dashoffset: 92;
        }
        to {
            stroke-dashoffset: 0;
        }
    }
    @keyframes grow {
        from {
            transform: scaleY(0.12);
        }
    }
    @keyframes water {
        from {
            transform: translateY(-4px);
            opacity: 0;
        }
        30%,
        80% {
            opacity: 1;
        }
        to {
            transform: translateY(32px);
            opacity: 0;
        }
    }
    @keyframes wiggle {
        30% {
            transform: rotate(5deg);
        }
        65% {
            transform: rotate(-6deg);
        }
    }
    @keyframes crawl {
        from {
            transform: translate(-20px, 5px) scaleX(0.9);
        }
    }
    @keyframes flutter {
        to {
            transform: translate(3px, -5px) scaleX(0.68);
        }
    }
</style>
