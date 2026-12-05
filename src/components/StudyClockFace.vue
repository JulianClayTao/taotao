<template>
    <!-- 格纸边框与五乘七点阵沿用学园的像素造型 -->
    <svg viewBox="0 0 246 65" aria-hidden="true" focusable="false">
        <path fill="#3c302a" d="M6 3h234v4h4v51h-4v5H6v-4H2V7h4z" />
        <path fill="#aa9067" d="M6 3h234v3H6zM2 7h3v50H2z" />
        <path fill="#192d2e" stroke="#786c55" d="M11 10h224v43H11z" />
        <g class="sun">
            <path fill="#e3aa69" d="M19 36h3v-7h4v-4h8v4h4v7h3v3H19z" />
            <path fill="#ffe1a0" d="M28 18h3v4h-3zM17 25h4v3h-4zM38 23h4v3h-4z" />
            <path fill="#91b6a2" d="M16 40h19v2H16zM24 44h18v2H24z" />
        </g>
        <path stroke="#857656" stroke-dasharray="2 3" d="M48 17v29" />
        <g
            v-for="slot in SLOTS"
            :key="slot.index"
            :transform="slot.transform"
            :fill="slot.index < 6 ? '#ffe4ad' : '#a8d5b2'"
        >
            <path :d="GLYPHS[time[slot.index]]" />
        </g>
        <path fill="#edbf80" d="M110 24h4v4h-4zM110 36h4v4h-4z" />
        <path fill="#92bca4" d="M179 28h3v3h-3zM179 37h3v3h-3z" />
        <path stroke="#b3986d" d="M14 57h216" stroke-dasharray="1 5" />
    </svg>
</template>
<script setup>
    defineProps({ time: { type: String, required: true } });

    const SLOTS = [
        { index: 0, transform: 'translate(57 18)' },
        { index: 1, transform: 'translate(83 18)' },
        { index: 3, transform: 'translate(122 18)' },
        { index: 4, transform: 'translate(148 18)' },
        { index: 6, transform: 'translate(190 26) scale(.68)' },
        { index: 7, transform: 'translate(209 26) scale(.68)' }
    ];

    // 每行五个点，从高位到低位对应从左到右的灯珠。
    const GLYPHS = [
        [14, 17, 19, 21, 25, 17, 14],
        [4, 12, 4, 4, 4, 4, 14],
        [14, 17, 1, 2, 4, 8, 31],
        [30, 1, 1, 14, 1, 1, 30],
        [2, 6, 10, 18, 31, 2, 2],
        [31, 16, 16, 30, 1, 1, 30],
        [14, 16, 16, 30, 17, 17, 14],
        [31, 1, 2, 4, 8, 8, 8],
        [14, 17, 17, 14, 17, 17, 14],
        [14, 17, 17, 15, 1, 1, 14]
    ].map((rows) => {
        const dots = [];
        rows.forEach((row, y) => {
            for (let x = 0; x < 5; x++) {
                if (row & (16 >> x)) dots.push(`M${x * 4} ${y * 4}h3.4v3.4h-3.4z`);
            }
        });
        return dots.join('');
    });
</script>
<style scoped>
    svg {
        display: block;
        width: 100%;
        height: auto;
    }
    .sun {
        filter: brightness(calc(1 + var(--panel-light, 0) * 0.4));
    }
</style>
