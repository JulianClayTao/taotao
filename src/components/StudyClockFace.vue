<template>
    <!-- 学习馆的日光钟按设备本地时间刷新 -->
    <svg viewBox="0 0 214 58" aria-hidden="true" focusable="false">
        <rect
            x="1"
            y="1"
            width="212"
            height="56"
            rx="28"
            fill="#fff9e7"
            stroke="#f1dbab"
            stroke-width="2"
        />
        <g class="sun" transform="translate(32 29)">
            <path
                v-for="index in 8"
                :key="index"
                :transform="'rotate(' + index * 45 + ')'"
                d="M0 -16v-3"
                stroke="#e69330"
                stroke-width="3"
                stroke-linecap="round"
            />
            <circle r="13" fill="#ffca56" />
            <path
                d="M-5 -2v1m10 -1v1M-3 4Q0 7 3 4"
                fill="none"
                stroke="#704720"
                stroke-width="2"
                stroke-linecap="round"
            />
        </g>
        <text x="61" y="39" fill="#355553">{{ time.slice(0, 5) }}</text>
        <text x="157" y="39" fill="#8b6433" class="seconds">{{ time.slice(6) }}</text>
    </svg>
</template>
<script setup>
    defineProps({ time: { type: String, required: true } });
</script>
<style scoped lang="scss">
    svg {
        width: 100%;
        display: block;
        text {
            font:
                800 30px Arial,
                sans-serif;
            font-variant-numeric: tabular-nums;
            &.seconds {
                font-size: 23px;
            }
        }
        .sun {
            filter: drop-shadow(0 0 calc(5px * var(--panel-light)) #feb64b);
        }
    }
</style>
