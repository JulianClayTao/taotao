<template>
    <!-- 瞬时战报的图形随玩法和本手结果变化，不显示未公开的对手信息 -->
    <svg class="move-emblem" viewBox="0 0 60 60" aria-hidden="true">
        <circle class="orbit" cx="30" cy="30" r="26" stroke-dasharray="29 6 3 3" />
        <circle cx="30" cy="30" r="22" class="disc" />

        <!-- 警徽与月相 -->
        <g v-if="game === 'kingdoms'">
            <path
                v-if="['列盾', '盾守', '固守'].includes(name)"
                d="M30 12L45 18V27Q45 39 30 47Q15 39 15 27V18ZM30 18V40 M20 24H40 M20 30H40"
            />
            <path
                v-else-if="name === '运粮' || name === '调粮'"
                d="M14 28h32l-5 12H19ZM20 27l1-7 9-6 9 6 1 7M24 21l6-4 6 4M30 26v13M14 44h32"
            />
            <g v-else-if="name === '破军'" class="rise">
                <path d="M14 39L34 19 46 14 41 26 21 46ZM16 30l14 14M27 33l10-10" />
            </g>
            <g v-else-if="name === '同策'" class="exchange">
                <path d="M12 30l10-11 10 11-10 11zM28 30l10-11 10 11-10 11z" />
            </g>
            <path
                v-else
                class="rise"
                d="M29 46c-11-4-16-13-10-24 1 5 4 7 5 7-3-7 7-11 5-18 10 5 11 14 10 20l4-7c5 13-3 21-10 22 4-5 2-10-2-15-1 5-8 8-2 15Z"
            />
        </g>
        <g v-else-if="game === 'werewolf'">
            <path
                v-if="name === '反击' || name === '狼啸'"
                d="M15 14l9 7h12l9-7-3 16 2 6-14 11-14-11 2-6ZM20 27l6 4m14-4-6 4m-7 6h6l-3 4z"
            />
            <g v-else-if="name === '验影' || name === '对证'">
                <path d="M12 30q18-24 36 0-18 24-36 0Z M30 14v-3M30 49v-3" />
                <g class="exchange">
                    <circle cx="25" cy="30" r="5" />
                    <circle cx="35" cy="30" r="5" />
                </g>
            </g>
            <path
                v-else-if="name === '墓讯'"
                d="M18 42V25a12 12 0 0 1 24 0v17M13 44h34M30 21v13M24 26h12"
            />
            <path
                v-else-if="name === '警徽'"
                d="M30 12l5 10 12 2-9 8 2 12-10-6-10 6 2-12-9-8 12-2z M30 23l5 6-5 6-5-6z"
            />
            <path
                v-else-if="name === '守护'"
                d="M30 14l13 5v9q0 11-13 18-13-7-13-18v-9z M30 20v18 M23 27h14"
            />
            <path
                v-else-if="name === '破晓'"
                d="M16 35h28 M21 39h18 M20 31a10 10 0 0 1 20 0 M30 13v4 M16 18l4 3 M44 18l-4 3"
            />
            <path
                v-else-if="name === '翻牌'"
                d="M18 19l18-4 6 26-18 4z M27 26q3-7 8-1 2 3-3 6v2 M33 37v1"
            />
            <path v-else d="M34 15a15 15 0 1 0 10 21Q25 37 34 15z M41 19v10 M36 24h10" />
        </g>

        <!-- 王城、帅印与军旗 -->
        <g v-else-if="game === 'chess'">
            <path
                v-if="name === '易位'"
                d="M17 39l4-15-3-4v-5h5v4h5v-4h5v4h5v-4h5v5l-3 4 3 15z M21 24h19 M16 44h28"
            />
            <g v-else-if="name === '登顶'" class="rise">
                <path d="M13 42l11-13 4 4 9-10 10 19zM14 16l6 4 5-8 5 8 6-4-4 10H18z" />
            </g>
            <path v-else d="M17 24l8 5 5-9 5 9 8-5-4 14H21z M21 43h18 M30 12v8 M26 16h8" />
        </g>
        <g v-else-if="game === 'xiangqi' && ['揭棋', '暗获'].includes(name)" class="exchange">
            <ellipse cx="30" cy="30" rx="14" ry="10" />
            <path d="M16 30v5a14 10 0 0 0 28 0v-5 M22 18q7-7 15-2l-4-5m4 5-6 1" />
        </g>
        <g v-else-if="name === '破阵'">
            <path d="M11 26H49 M11 33H49" />
            <path class="rise" d="M21 44V17m-6 6 6-6 6 6M39 44V17m-6 6 6-6 6 6" />
        </g>
        <path
            v-else-if="game === 'xiangqi'"
            d="M17 17h26v26H17z M17 17l26 26 M43 17L17 43 M22 15v5h-7 M38 45v-5h7"
        />
        <g v-else-if="game === 'junqi' && ['占站', '控站', '制霸'].includes(name)">
            <path d="M17 17h26v26H17ZM17 17l26 26M17 43l26-26" />
            <circle class="rise" cx="30" cy="30" r="6" fill="currentColor" />
        </g>
        <g v-else-if="name === '潜入' || name === '破围'" class="rise">
            <path d="M16 25h28v18H16zM16 25l14 11 14-11M23 18h14M26 13h8" />
        </g>
        <path
            v-else-if="game === 'junqi'"
            d="M21 45V15 M22 18q6-4 12-1t10 0l-3 7 3 6q-6 3-11 0t-11 0 M16 45h14 M35 36l4 4 4-4"
        />

        <!-- 换色时双子交错，连珠时五点依次点亮，围棋提子呈水纹 -->
        <g v-else-if="game === 'gomoku' && name === '换色'" class="exchange">
            <circle cx="21" cy="30" r="6" fill="#13222b" />
            <circle cx="39" cy="30" r="6" fill="currentColor" />
            <path d="M20 21q9-10 19-2l-5 1m5-1-1-5 M40 39q-9 10-19 2l5-1m-5 1 1 5" />
        </g>
        <g v-else-if="game === 'gomoku' && ['夹珠', '连夹', '夺五'].includes(name)">
            <path d="M14 19v22h5M14 19h5m27 0v22h-5m5-22h-5" />
            <g class="rise">
                <circle cx="24" cy="30" r="4" />
                <circle cx="36" cy="30" r="4" />
            </g>
        </g>
        <g v-else-if="name === '联星'" class="exchange">
            <path d="M22 38L38 22" />
            <circle cx="22" cy="38" r="6" />
            <circle cx="38" cy="22" r="6" />
        </g>
        <g v-else-if="name === '冲六'" class="rise">
            <path d="M12 30h35m-8-8 8 8-8 8" />
            <circle v-for="n in 4" :key="n" :cx="9 + 6 * n" cy="30" r="2" fill="currentColor" />
            <path d="M17 20h13m-9 20h10" />
        </g>
        <g v-else-if="name === '六连'">
            <circle
                v-for="n in 6"
                :key="n"
                class="bead"
                :cx="12.5 + 5 * n"
                :cy="47.5 - 5 * n"
                r="2.1"
                :style="{ '--n': n }"
            />
        </g>
        <g v-else-if="game === 'gomoku'">
            <circle
                v-for="n in 5"
                :key="n"
                class="bead"
                :cx="12 + 6 * n"
                :cy="48 - 6 * n"
                r="2.6"
                :style="{ '--n': n }"
            />
        </g>
        <g v-else-if="name === '封气' || name === '绝路'">
            <circle cx="30" cy="30" r="6" fill="currentColor" />
            <path
                class="exchange"
                d="M30 12v9m-4-4 4 4 4-4M30 48v-9m-4 4 4-4 4 4M12 30h9m-4-4 4 4-4 4M48 30h-9m4-4-4 4 4 4"
            />
        </g>
        <g v-else>
            <ellipse cx="30" cy="36" rx="15" ry="7" />
            <ellipse cx="30" cy="36" rx="9" ry="4" />
            <circle class="rise" cx="30" cy="24" r="7" fill="currentColor" />
        </g>
    </svg>
</template>

<script setup>
    defineProps({
        game: { type: String, required: true },
        name: { type: String, required: true }
    });
</script>

<style scoped lang="scss">
    .move-emblem {
        width: 1.45em;
        height: 1.45em;
        flex: none;
        overflow: visible;
        fill: none;
        stroke: currentColor;
        stroke-width: 2.5;
        stroke-linejoin: round;
        stroke-linecap: round;
        filter: drop-shadow(0 1px 3px #07111a);
        .disc {
            fill: #10222cee;
            stroke-width: 1;
        }
        .orbit,
        .exchange {
            transform-origin: center;
            animation: orbit 0.7s cubic-bezier(0.24, 0.95, 0.32, 1) both;
        }
        .orbit {
            stroke: var(--game-ink);
        }
        .bead {
            fill: currentColor;
            animation: light 0.16s ease-out calc(var(--n) * 0.062s) both;
        }
        .rise {
            animation: rise 0.62s ease-out both;
        }
        @media (prefers-reduced-motion: reduce) {
            * {
                animation: none;
            }
        }
    }
    @keyframes orbit {
        from {
            transform: rotate(-180deg);
        }
    }
    @keyframes light {
        from {
            opacity: 0;
        }
    }
    @keyframes rise {
        from {
            transform: translateY(11px);
        }
    }
</style>
