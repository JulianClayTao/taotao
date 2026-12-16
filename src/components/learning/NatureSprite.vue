<template>
    <!-- 绘本里的道具可独立用于工具、情景和印章。 -->
    <svg
        viewBox="0 0 64 64"
        aria-hidden="true"
        focusable="false"
        stroke-linecap="round"
        stroke-linejoin="round"
    >
        <defs>
            <linearGradient :id="id" x2=".25" y2="1">
                <stop stop-color="#ffefa4" />
                <stop offset=".45" stop-color="#ffd04e" />
                <stop offset="1" stop-color="#f59628" />
            </linearGradient>
        </defs>
        <WordPicture
            v-if="kind === 'frog' || kind === 'apple'"
            :index="kind === 'frog' ? 13 : 24"
            width="64"
            height="64"
        />
        <g v-else-if="kind === 'can'">
            <path
                d="M27 21Q27 2 40 6Q49 8 48 23M46 24C66 9 64 51 47 46"
                stroke="#197995"
                stroke-width="5"
                fill="none"
            />
            <path d="M24 39L8 21L4 27L19 48" fill="#2695ab" />
            <path d="M4 29Q-2 24 10 17L15 22Z" fill="#fac050" />
            <rect x="18" y="17" width="34" height="40" rx="10" fill="#2997b2" />
            <path d="M18 29Q18 17 29 18H47V43Q46 52 32 52H20Z" fill="#55d4d6" />
            <path d="M22 24H42" stroke="#b0faf3" stroke-width="4" />
            <path d="M6 31Q-2 43 6 43T6 31M13 42Q6 53 13 53T13 42" fill="#46bfff" />
            <circle cx="34" cy="38" r="6" fill="#ffdc66" />
        </g>
        <g v-else-if="kind === 'sun'">
            <path
                v-for="n in 10"
                :key="n"
                :transform="'rotate(' + n * 36 + ' 32 32)'"
                d="M32 3v5"
                stroke="#f7a927"
                stroke-width="5"
            />
            <circle cx="32" cy="32" r="19" :fill="gold" />
            <path d="M20 26Q21 21 28 19" stroke="#fff4b2" stroke-width="4" fill="none" />
        </g>
        <g v-else-if="kind === 'lens'">
            <path d="M38 39l20 19" stroke="#b66423" stroke-width="10" />
            <path d="M38 37l20 19" stroke="#ffb445" stroke-width="8" />
            <circle cx="25" cy="25" r="20" fill="#81dcf1" stroke="#216281" stroke-width="6" />
            <path d="M14 25Q14 15 24 14" stroke="white" stroke-width="5" fill="none" />
        </g>
        <g v-else-if="kind === 'clock'">
            <circle cx="32" cy="32" r="29" fill="#e4724c" />
            <circle cx="32" cy="32" r="23" fill="#fff9e2" />
            <path d="M32 15V33L43 39" stroke="#39505c" stroke-width="5" fill="none" />
        </g>
        <g v-else-if="kind === 'wind'" fill="none" stroke-width="6">
            <path d="M8 21H33C54 21 39 -3 29 10M4 32H51C66 32 60 13 51 19" stroke="#49b5de" />
            <path d="M13 44H42C59 44 48 64 38 55" stroke="#3379af" />
        </g>
        <g v-else-if="kind === 'leaf'">
            <path d="M12 49Q-2 16 59 4Q57 64 12 49" fill="#4caa58" />
            <path d="M12 49Q-2 16 59 4Z" fill="#a9d851" />
            <path d="M5 57L46 17M23 39V25M28 34H42" stroke="#267447" stroke-width="4" />
        </g>
        <g v-else-if="kind === 'butterfly'">
            <g
                v-for="side in [-1, 1]"
                :key="side"
                :transform="'translate(32 32) scale(' + side + ' 1)'"
            >
                <path
                    d="M1 0C5 0 29 -2 22 18S0 25 1 0"
                    :fill="gold"
                    stroke="#6b3c51"
                    stroke-width="3"
                />
                <path
                    d="M1 2C3 -21 28 -33 29 -20Q33 10 1 4"
                    fill="#f48353"
                    stroke="#6b3c51"
                    stroke-width="3"
                />
                <path d="M6 0Q17 -16 23 -16M7 6L15 16" stroke="#ffca70" stroke-width="3" />
                <circle cx="19" cy="-11" r="4.5" fill="#fff3bb" />
                <circle cx="13" cy="13" r="3.5" fill="#ed6643" />
                <path d="M1 -5Q0 -21 8 -22" stroke="#543042" stroke-width="2" fill="none" />
            </g>
            <rect x="28" y="19" width="8" height="31" rx="4" fill="#51304d" />
        </g>
        <g v-else-if="kind === 'sprout' || kind === 'sunflower'">
            <path d="M31 57Q32 28 26 21" stroke="#38974d" stroke-width="6" fill="none" />
            <g :transform="kind === 'sprout' ? 'translate(0 -15)' : ''">
                <path d="M31 51Q32 33 59 32Q58 55 31 51" fill="#63b848" />
                <path d="M30 48Q6 51 6 29Q31 29 30 48" fill="#99ca4d" />
            </g>
            <g v-if="kind === 'sunflower'" transform="translate(31 21)">
                <ellipse
                    v-for="i in 11"
                    :key="i"
                    :transform="'rotate(' + (i * 360) / 11 + ')'"
                    cy="-13"
                    rx="5"
                    ry="8"
                    :fill="gold"
                />
                <circle r="12" fill="#9c5235" />
                <circle r="9.5" fill="#b86e3b" />
            </g>
            <path v-else d="M6 58Q28 36 56 58" fill="#996042" />
        </g>
        <g v-else>
            <path d="M32 1C24 14 8 28 9 41A23 22 0 0 0 55 41C56 28 38 10 32 1" fill="#218ecb" />
            <path d="M32 1C23 15 10 27 10 39C14 66 54 56 52 37Q52 27 32 1" fill="#5cd0fb" />
            <path d="M25 19L18 30" stroke="#e1fdff" stroke-width="5" />
        </g>
        <g
            v-if="['sun', 'water'].includes(kind)"
            fill="#483934"
            :transform="kind === 'water' ? 'translate(0 7)' : ''"
        >
            <ellipse cx="24" cy="32" rx="2.2" ry="3.1" />
            <ellipse cx="40" cy="32" rx="2.2" ry="3.1" />
            <path d="M28 38Q32 43 36 38" fill="none" stroke="#483934" stroke-width="2" />
            <path d="M19 37h3M42 37h3" stroke="#ff9d80" stroke-width="3" />
        </g>
    </svg>
</template>
<script setup>
    import { useId } from 'vue';

    import WordPicture from './WordPicture.vue';

    defineProps({ kind: { type: String, required: true } });
    const id = useId();
    const gold = 'url(#' + id + ')';
</script>
