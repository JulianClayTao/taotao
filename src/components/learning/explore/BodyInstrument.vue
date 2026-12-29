<template>
    <!-- 每次调节仅播放一次变化，数字随模型同步更新 -->
    <svg viewBox="0 0 400 298" aria-label="身体实验放大示意图" class="instrument">
        <circle cx="200" cy="142" r="118" fill="#fff" opacity=".6" />
        <g v-if="lab === 0" :key="'pulse-' + amount" class="pulse">
            <path
                d="M126 57V128M186 98Q203 33 282 57M197 107Q220 75 298 118"
                fill="none"
                stroke="#389cd2"
                stroke-width="26"
            />
            <path
                d="M144 102C121 20 233 19 217 104"
                stroke="#c7484c"
                stroke-width="29"
                fill="none"
            />
            <path
                d="M104 172C66 89 133 60 189 105C246 41 332 122 236 242Q139 221 104 172Z"
                fill="#f36c73"
                stroke="#a73856"
                stroke-width="4"
            />
            <path
                d="M96 142H144L165 107L185 183L213 136H275"
                stroke="white"
                stroke-width="9"
                fill="none"
            />
        </g>
        <g v-else-if="lab === 1" :key="'air-' + amount">
            <g class="breath" fill="#fa99a4" stroke="#c94b71" stroke-width="4">
                <path d="M180 80Q114 39 85 199Q87 233 170 196Z" />
                <path d="M220 80Q286 39 315 199Q313 233 230 196Z" />
            </g>
            <path
                d="M200 36V112L141 159M200 112L259 159"
                fill="none"
                stroke="#44a5c8"
                stroke-linecap="round"
                stroke-width="18"
            />
            <path d="M96 243Q200 195 304 243" fill="none" stroke="#c35e67" stroke-width="10" />
        </g>
        <g v-else-if="lab === 3" stroke-linecap="round" stroke-width="44" fill="none">
            <path d="M49 185H198" stroke="#f6ad7d" />
            <path d="M49 185H198" stroke="#fff7c5" stroke-width="14" />
            <g :transform="'rotate(' + -current + ' 198 185)'">
                <path d="M198 185H338" stroke="#ee946e" />
                <path d="M198 185H326" stroke="#fff8cc" stroke-width="12" />
                <ellipse cx="348" cy="185" rx="28" ry="21" fill="#ffa67a" />
            </g>
            <circle cx="198" cy="185" r="16" fill="#fffcdb" />
        </g>
        <g v-else-if="lab === 2">
            <g
                v-for="i in 12"
                :key="i"
                :transform="
                    'translate(' +
                    (94 + ((i - 1) % 4) * 70) +
                    ' ' +
                    (71 + Math.floor((i - 1) / 4) * 71) +
                    ')'
                "
                :opacity="i <= amount ? 1 : 0.15"
            >
                <circle r="29" fill="#f0ffe7" stroke="#1c9bab" stroke-width="4" />
                <path d="M-13 9C-36-16 9-28 15-4Q22 24 3 11Q7-11-13 9" fill="#8061ba" />
            </g>
        </g>
        <g v-else>
            <path d="M35 180Q200 207 365 180" fill="none" stroke="#ea6376" stroke-width="54" />
            <path
                v-for="i in 12"
                :key="i"
                :d="'M' + (25 + i * 26) + ' 180q-16-146 0-149q18-3 10 149Z'"
                fill="#fcac76"
                stroke="#dc635f"
                stroke-width="3"
                :opacity="i <= amount ? 1 : 0.16"
            />
        </g>
        <!-- 跟着心跳或呼吸逐格计数 -->
        <g v-if="!decorative && lab < 2">
            <circle
                v-for="i in unit.limit"
                :key="i"
                :cx="93 + (i - 1) * 19.5"
                cy="251"
                r="6"
                :fill="i <= amount ? '#c74458' : '#fff'"
                stroke="#cc6578"
                stroke-width="2"
            />
        </g>
        <text
            v-if="!decorative"
            x="200"
            y="283"
            fill="#214968"
            font-size="24"
            font-weight="bold"
            text-anchor="middle"
        >
            {{ unit.result }} · {{ current }} {{ unit.measure }}
        </text>
    </svg>
</template>

<script setup>
    defineProps({
        lab: Number,
        amount: Number,
        current: Number,
        unit: Object,
        decorative: Boolean
    });
</script>

<style scoped lang="scss">
    .instrument {
        width: 100%;
        height: 94%;
        @media (prefers-reduced-motion: no-preference) {
            .pulse,
            .breath {
                transform-origin: center;
                animation: beat 0.52s ease-out;
            }
            .breath {
                animation-duration: 1.2s;
            }
            @keyframes beat {
                50% {
                    transform: scale(1.11);
                }
            }
        }
    }
</style>
