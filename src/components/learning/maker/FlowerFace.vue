<template>
    <!-- 目标和花园共用花瓣形状，孩子可以对照轮廓找同种花 -->
    <g transform="translate(50,46)">
        <ellipse
            v-for="i in petals[type]"
            :key="i"
            :transform="'rotate(' + (i * 360) / petals[type] + ')'"
            cx="0"
            cy="-24"
            :rx="type === 1 ? 10 : 17"
            ry="21"
            :fill="colors[type]"
            stroke="#894e4840"
            stroke-width="2"
        />
        <circle r="19" fill="#ffef95" stroke="#db8e44" stroke-width="3" />
        <path
            d="M-9-3v3M9-3v3M-5 6q5 7 10 0"
            fill="none"
            stroke="#6a442c"
            stroke-width="4"
            stroke-linecap="round"
        />
    </g>
</template>

<script setup>
    defineProps({ type: { type: Number, required: true } });
    const colors = ['#ff8296', '#ffbf3a', '#8d99f8'];
    const petals = [5, 10, 4];
</script>
