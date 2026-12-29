<template>
    <!-- 不需要 3D 场景也能观察器官，旅行路线与图鉴共用图标 -->
    <BodyInstrument
        v-if="[0, 1, 12].includes(id)"
        :lab="id === 12 ? 4 : id"
        :amount="12"
        decorative
    />
    <svg
        v-else
        viewBox="0 0 160 130"
        stroke-linejoin="round"
        stroke-linecap="round"
        stroke="#ab4453"
        stroke-width="5"
        fill="#fa9589"
        aria-hidden="true"
    >
        <g v-if="id === 2">
            <path
                d="M59 8H77V37C124 1 151 58 117 92Q92 112 58 96Q44 90 41 119H19Q15 82 44 73Q64 67 58 46Z"
            />
            <path d="M66 56Q80 72 64 80M95 43Q123 54 104 74" fill="none" stroke="#ffdfac" />
        </g>
        <g v-else-if="id === 3">
            <path
                d="M78 26Q58 1 42 25Q21 24 24 46Q1 54 16 77Q8 100 39 100Q64 124 81 103Q109 122 120 97Q150 102 144 74Q156 50 132 41Q132 21 111 23Q95 6 78 26"
            />
            <path
                d="M79 27V103M23 47Q45 48 41 69M61 36Q48 52 65 62M41 99Q38 80 61 79M134 42Q115 43 116 63M95 43Q104 55 95 67M120 97Q124 75 98 82"
                fill="none"
            />
        </g>
        <g v-else-if="id === 4" stroke="#1d5475">
            <path d="M7 65Q79-22 153 65Q78 153 7 65Z" fill="#fff" />
            <circle cx="80" cy="65" r="38" fill="#46c2d9" />
            <circle cx="80" cy="65" r="20" fill="#1d345f" />
            <circle cx="90" cy="52" r="9" fill="white" stroke="none" />
        </g>
        <g v-else-if="id === 5">
            <path d="M41 79C7-31 153-1 117 68Q104 82 95 98Q68 139 50 100" />
            <path d="M53 46C65 8 119 47 84 68L74 87" fill="none" />
        </g>
        <g v-else-if="id === 6">
            <path d="M64 17Q62 57 34 72Q15 101 60 96Q77 114 99 98Q146 101 116 67Q98 46 101 13" />
            <path d="M47 91Q52 82 64 92M94 92Q104 82 111 92" fill="none" />
        </g>
        <g v-else-if="id === 7">
            <path d="M15 52Q57 22 80 37Q102 22 145 52Q87 149 15 52Z" fill="#c64b63" />
            <path d="M29 48Q80 60 131 48Q108 92 80 87Q39 82 29 48Z" fill="white" />
        </g>
        <g v-else-if="id === 13">
            <path
                d="M20 95Q15 39 47 28Q88 13 140 49Q117 76 86 71Q35 125 20 95Z"
                fill="#c65d60"
                stroke="#8a343d"
            />
            <path d="M91 27L86 71" fill="none" />
        </g>
        <g v-else-if="id === 14" stroke="#479bab">
            <path d="M80 15V75M80 75L34 111M80 75L126 111" fill="none" stroke-width="29" />
            <path
                d="M80 15V75M80 75L34 111M80 75L126 111"
                fill="none"
                stroke-width="19"
                stroke="#99edeb"
                stroke-dasharray="4 9"
            />
        </g>
        <g v-else fill="#fff1c3" stroke="#b8783d">
            <g v-if="id === 8">
                <path d="M42 83C-9-16 175-14 119 83L105 92V110H55V92Z" />
                <g fill="#b8783d">
                    <circle cx="57" cy="61" r="12" />
                    <circle cx="102" cy="61" r="12" />
                </g>
                <path d="M72 108V96M88 108V96" />
            </g>
            <g v-else-if="id === 9" stroke-width="8">
                <path d="M80 15V108" />
                <path
                    v-for="n in 5"
                    :key="n"
                    :transform="'translate(0 ' + n * 15 + ')'"
                    d="M81 0Q34-15 29 15Q43 24 80 10Q120 24 131 15Q127-15 81 0"
                />
            </g>
            <g v-else-if="id === 10">
                <path
                    v-for="n in 8"
                    :key="n"
                    :transform="'translate(' + (74 + Math.sin(n * 0.7) * 11) + ' ' + n * 14 + ')'"
                    d="M-13-6H13L20 2L42-1L34 7H-17Z"
                />
            </g>
            <path
                v-else
                d="M44 24Q29-2 64 10Q82 18 64 34L109 79Q140 62 135 94Q132 105 118 105Q116 125 98 118Q81 115 91 96L46 50Q28 62 20 49Q9 19 44 24Z"
            />
        </g>
    </svg>
</template>

<script setup>
    import BodyInstrument from './BodyInstrument.vue';

    defineProps({ id: Number });
</script>
