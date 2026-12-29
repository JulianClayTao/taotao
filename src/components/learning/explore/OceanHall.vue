<template>
    <!-- 深海探险馆的互动课程 -->
    <ExploreDesk :modes="oceanModes" :scene="DiveLab" journal="航海日志" />
</template>

<script setup>
    import DiveLab from './DiveLab.vue';
    import ExploreDesk from './ExploreDesk.vue';

    import { oceanModes } from '@/config/explore/ocean';
</script>
