<template>
    <!-- 各站点的手绘标识也用于课堂里的角色与道具 -->
    <svg
        viewBox="0 0 120 90"
        aria-hidden="true"
        stroke-width="3"
        stroke-linejoin="round"
        stroke-linecap="round"
    >
        <ellipse cx="60" cy="80" rx="38" ry="5" fill="#143e6019" />
        <g v-if="kind === 'bee'" stroke="#704431">
            <path d="M55 40C16 27 44-15 59 32C68-9 105 24 65 40Z" fill="#e6fcff" stroke="#4095aa" />
            <path d="M95 49l15 6-16 5" fill="#58412c" />
            <ellipse cx="68" cy="52" rx="32" ry="21" fill="#ffbf32" />
            <path d="M77 35Q88 54 77 69M92 41Q97 54 90 65" stroke-width="7" fill="none" />
            <circle cx="43" cy="49" r="24" fill="#ffda6e" />
            <path d="M38 25l-6-10m19 11 6-12" fill="none" />
            <circle v-for="x in [32, 53]" :key="x" :cx="x" cy="47" r="3" fill="#593721" />
            <path d="M38 54q4 6 9 0" fill="none" />
            <path d="M26 55h4m23 0h4" stroke="#ff8b69" stroke-width="5" />
        </g>
        <g v-else-if="kind === 'wind'">
            <path d="M34 78V12" stroke="#525e85" stroke-width="6" />
            <path d="M37 16Q65 14 107 38L103 55Q65 40 37 49Z" fill="#fa7c4e" stroke="#ab4e2c" />
            <path d="M56 20L52 45M83 30L77 47" stroke="white" stroke-width="12" />
            <path d="M10 27h12m-16 9h16m-8 9h8" stroke="#328694" />
        </g>
        <g v-else-if="kind === 'rain'">
            <path
                d="M29 53C5 50 11 20 35 23C42-4 79-4 85 26C113 21 117 54 92 54Z"
                fill="white"
                stroke="#5383a7"
            />
            <path d="M39 62l-7 11m31-9-8 13m34-15-7 11" stroke="#219dd7" stroke-width="8" />
        </g>
        <g v-else-if="kind === 'moon'">
            <path d="M63 8A36 36 0 1 0 97 57Q48 61 63 8" fill="#ffd160" stroke="#dd8a28" />
            <path d="M86 9l4 10 11 5-11 4-4 11-4-11-10-4 10-5Z" fill="#efa12e" />
            <path d="M35 48q5 5 11 0" fill="none" stroke="#934539" />
        </g>
        <g v-else-if="kind === 'leaf'">
            <path d="M27 68Q6 11 99 9Q103 86 27 68" fill="#70c574" stroke="#246d50" />
            <path
                d="M16 80L88 20M44 57L38 37M60 43L83 44M60 43L58 24M44 57L66 60"
                fill="none"
                stroke="#e4ffa8"
                stroke-width="5"
            />
        </g>
        <g v-else-if="kind === 'pipe'">
            <path
                v-for="(color, i) in ['#3c6d95', '#5ac5df', '#c4faff']"
                :key="color"
                d="M26 66V33Q26 24 36 24H73Q84 24 84 35V47"
                :stroke="color"
                :stroke-width="[24, 17, 6][i]"
                fill="none"
            />
            <path d="M84 55q-20 24 0 25q20-1 0-25" fill="#2791e1" />
        </g>
        <g v-else-if="kind === 'jug'" stroke="#3b7891">
            <path d="M84 29H95Q118 53 82 62" stroke-width="8" fill="none" />
            <path d="M14 14H89L81 77H34L29 29Z" fill="#dffbff" />
            <path d="M33 39H84L79 74H37Z" fill="#ffb454" stroke="none" />
            <path d="M41 24h15m-14 12h9m-9 12h16m-14 12h8" />
        </g>
        <g v-else-if="kind === 'gear'" transform="translate(60,44)" stroke="#226c94">
            <path
                v-for="n in 8"
                :key="n"
                d="M-9-23L-6-37H6L9-23"
                :transform="'rotate(' + 45 * n + ')'"
                fill="#ffbd57"
            />
            <circle r="28" fill="#ffbd57" />
            <circle r="12" fill="#f2ffff" />
        </g>
        <g v-else-if="kind === 'pack'" stroke="#95562b">
            <path d="M20 28H101V63L62 80L20 65Z" fill="#eba452" />
            <path d="M62 80V47L101 28V63Z" fill="#cd783a" />
            <path d="M20 28L60 10L101 28L62 47Z" fill="#ffdc85" />
            <path d="M41 19L81 37V52" stroke="#ffefc7" stroke-width="10" />
        </g>
        <g v-else>
            <path
                d="M9 29L43 20L75 31L109 20V71L75 82L43 70L9 80Z"
                fill="#e4ed96"
                stroke="#477268"
            />
            <path d="M43 20V70M75 31V82" stroke="#7ac699" />
            <path d="M22 61Q55 28 81 65" fill="none" stroke-dasharray="5 7" stroke="#427990" />
            <path d="M61 53Q23 7 61 6Q98 7 61 53" stroke="#a64535" fill="#fd7356" />
            <circle cx="61" cy="23" r="7" fill="#fff" />
        </g>
    </svg>
</template>

<script setup>
    defineProps({ kind: { type: String, required: true } });
</script>
