<template>
    <!-- 与年级书架共用的学科图集 -->
    <span aria-hidden="true" :style="{ backgroundPosition: positions[id] }"></span>
</template>
<script setup>
    defineProps({ id: { type: String, required: true } });

    const positions = {
        english: 'left top',
        reading: '33.333% top',
        numbers: '66.667% top',
        laboratory: 'right top',
        projects: 'left bottom',
        music: '33.333% bottom',
        art: '66.667% bottom',
        hobbies: 'right bottom'
    };
</script>
<style scoped lang="scss">
    span {
        display: block;
        flex: none;
        aspect-ratio: 1;
        background-image: url('@/assets/learning/subjectToys.webp');
        background-size: 400% 200%;
        background-repeat: no-repeat;
        mask-image: radial-gradient(closest-corner, #000 69%, transparent 96%);
    }
</style>
