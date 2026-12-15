<template>
    <!-- 湖面和岸边的参照物固定，箭头表示看不见的水蒸气的运动方向 -->
    <g class="lake">
        <path
            fill="#358ca6"
            d="M39 91C42 81 94 81 139 82C178 82 227 88 217 101C204 117 134 121 74 112Q8 102 39 91"
        />
        <path
            fill="#49bbdf"
            d="M39 91C42 81 94 81 139 82C178 82 227 88 217 99C204 112 134 118 74 109Q8 102 39 91"
        />
        <path fill="#7fdfed" d="M42 92C56 81 137 80 178 86Q246 100 142 104T42 92" />
        <path
            fill="none"
            stroke="#edfffe"
            stroke-width="1.6"
            class="ripples"
            d="M53 92q8 2 16 0M75 105q12 3 24 0M126 96q6 -1 17 0M156 104q10 2 20 -1M161 89q10 2 22 0M92 90q10 -2 20 0"
        />
        <g v-if="step > 0" class="sunshine">
            <NatureSprite kind="sun" x="27" y="4" width="30" height="30" />
        </g>
        <NatureSprite
            v-if="step === 0"
            class="bob"
            kind="water"
            x="105"
            y="50"
            width="42"
            height="42"
        />
        <g v-if="step === 1">
            <g v-for="offset in [90, 125, 160]" :key="offset" :transform="`translate(${offset} 0)`">
                <path
                    class="vapor"
                    stroke="#146e8c"
                    fill="none"
                    stroke-width="3"
                    stroke-dasharray="5 3"
                    d="M0 82C-14 63 14 60 0 37"
                />
                <path fill="none" stroke="#146e8c" stroke-width="3" d="M-6 44L0 34L10 39" /> </g
        ></g>
        <g v-if="step >= 2" class="cloud">
            <path
                :fill="step === 2 ? '#fffff6' : '#b6d0ea'"
                stroke="#70a9ca"
                stroke-width="1.2"
                d="M83 54C53 53 65 23 87 30Q93 16 104 20C112 2 138 3 146 21Q159 17 166 30C192 26 195 54 171 54Z"
            />
            <path
                :fill="step === 2 ? '#d0ecf5' : '#8faece'"
                d="M69 44Q74 52 95 48Q125 55 157 47Q182 51 185 38Q187 53 171 53H83Q72 53 69 44"
            />
            <path stroke="#fff" stroke-width="3" d="M111 21Q115 13 126 13" fill="none" />
            <path
                stroke="#334457"
                stroke-width="3.2"
                fill="none"
                d="M109 32v4M141 32v4M120 38q5 6 10 0"
            />
            <path stroke="#ffa18e" stroke-width="4" d="M100 40h4M146 40h4" />
        </g>
        <g v-if="step === 2">
            <NatureSprite
                v-for="offset in [92, 117, 142]"
                :key="offset"
                kind="drop"
                :x="offset"
                y="58"
                width="16"
                height="16"
            />
        </g>
        <g v-if="step === 3">
            <g
                v-for="number in 18"
                :key="number"
                :transform="`translate(${72 + (number % 9) * 13} 54)`"
            >
                <path
                    class="rain"
                    :style="{ animationDelay: -number * 0.17 + 's' }"
                    :transform="`translate(0 ${2 + (number % 5) * 6})`"
                    fill="#2878b5"
                    d="M0 0Q4 8 0 7Q-4 7 0 0"
                />
            </g>
        </g>
    </g>
</template>
<script setup>
    import NatureSprite from './NatureSprite.vue';

    defineProps({ step: { type: Number, required: true } });
</script>
<style scoped lang="scss">
    @media (prefers-reduced-motion: no-preference) {
        .lake {
            .bob {
                animation: bob 1.7s ease-in-out infinite alternate;
            }
            .ripples {
                animation: ripple 2s ease-in-out infinite alternate;
            }
            .vapor {
                animation: rising 1.5s infinite linear;
            }
            .cloud {
                transform-origin: 125px 32px;
                animation: gather 0.75s ease-out;
            }
            .rain {
                animation: rain 1.2s linear infinite;
            }
        }
    }
    @keyframes bob {
        to {
            transform: translateY(-4px);
        }
    }
    @keyframes ripple {
        to {
            transform: translateX(4px);
        }
    }
    @keyframes rising {
        to {
            stroke-dashoffset: -32;
        }
    }
    @keyframes gather {
        from {
            transform: scale(0.25);
            opacity: 0;
        }
    }
    @keyframes rain {
        from {
            transform: translateY(0);
            opacity: 0;
        }
        25%,
        75% {
            opacity: 1;
        }
        to {
            transform: translateY(40px);
            opacity: 0;
        }
    }
</style>
