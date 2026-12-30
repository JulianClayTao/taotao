<template>
    <!-- 小径上的三类足迹 -->
    <g v-if="kind === 'prints'" fill="#7b5034">
        <g v-if="type === 0">
            <path d="M24 67Q50 16 76 67Q84 88 51 78Q16 87 24 67Z" />
            <ellipse
                v-for="(x, i) in [19, 39, 61, 81]"
                :key="x"
                :cx="x"
                :cy="i === 0 || i === 3 ? 42 : 26"
                rx="8"
                ry="12"
            />
        </g>
        <path
            v-else-if="type === 1"
            d="M50 83V17M18 35L50 60L82 35"
            fill="none"
            stroke="#955737"
            stroke-width="10"
            stroke-linecap="round"
        />
        <path v-else d="M43 18Q6 40 22 73Q31 86 44 77Z M57 18Q94 40 78 73Q69 86 56 77Z" />
    </g>

    <!-- 花丛里保留触角、叶脉和翅膀三种不同线索 -->
    <g v-else-if="kind === 'meadow'" stroke="#306450" stroke-linecap="round" stroke-width="3">
        <g v-if="type < 0"
            ><path d="M45 82Q1 62 20 12Q67 23 45 82Z" fill="#76bb62" /><path
                d="M45 82Q36 29 86 17Q94 77 45 82Z"
                fill="#a8d662" /><path
                d="M45 90L45 80L25 24M45 80L76 34M35 53L24 46M57 61L76 56"
                fill="none"
        /></g>
        <g v-else>
            <g
                v-for="side in [1, -1]"
                :key="side"
                :transform="side < 0 ? 'translate(100) scale(-1 1)' : ''"
            >
                <path
                    d="M48 46Q-5 -7 11 46L22 57C6 74 31 98 49 66Z"
                    :fill="bright ? '#ffb549' : '#bbdc62'"
                />
                <path d="M21 58Q35 53 47 58" fill="none" />
                <circle cx="33" cy="69" r="6" fill="#ffef8e" stroke="none" />
                <g fill="#265548" stroke="none">
                    <circle v-if="type === 0" cx="27" cy="39" r="8" />
                    <path v-else-if="type === 1" d="M16 37L21 32L34 48H26ZM28 31L42 43V51L26 34Z" />
                    <path v-else d="M30 28A12 12 0 1 0 40 45Q20 49 30 28" />
                </g>
            </g>
            <path d="M50 42Q48 20 39 13M50 42Q52 20 61 13" fill="none" />
            <rect x="46" y="40" width="8" height="35" rx="4" fill="#4f482c" />
            <circle cx="50" cy="39" r="6" fill="#ffdb81" />
        </g>
    </g>

    <!-- 每个鸟头从相同位置伸出鸟喙，便于直接比较长短和粗细 -->
    <g v-else stroke="#264956" stroke-width="3" stroke-linejoin="round">
        <path
            d="M8 83Q18 72 14 49Q10 18 38 20C57 18 70 42 57 67Q49 80 52 83"
            :fill="['#ef9469', '#59c4a8', '#9ab6ed'][type] || '#b1c4cd'"
        />
        <path d="M21 82Q18 60 57 54Q48 72 49 82" fill="#fff7d8" stroke="none" />
        <circle cx="39" cy="39" r="8" fill="#fff" />
        <circle cx="41" cy="39" r="4" fill="#24304c" stroke="none" />
        <g fill="#ffbd3d">
            <path v-if="type === 0" d="M56 38L82 53L55 63Z M56 52L82 53" />
            <path v-else-if="type === 1" d="M55 46Q85 45 98 63Q87 54 55 54Z" />
            <path
                v-else-if="type === 2"
                d="M56 42Q66 52 86 47Q102 46 91 60Q72 72 55 59Z M57 54Q75 60 92 54"
            />
            <text v-else x="65" y="63" font-size="35" fill="#3d5976" stroke="none">?</text>
        </g>
    </g>
</template>
<script setup>
    defineProps({ kind: String, type: Number, bright: Boolean });
</script>
