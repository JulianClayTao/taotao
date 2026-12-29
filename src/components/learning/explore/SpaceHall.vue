<template>
    <!-- 宇宙探索馆的教学场景和任务册 -->
    <ExploreDesk :modes="spaceModes" :scene="StarLab" journal="星际航海志" />
</template>
<script setup>
    import StarLab from './StarLab.vue';
    import ExploreDesk from './ExploreDesk.vue';

    import { spaceModes } from '@/config/explore/solar';
</script>
