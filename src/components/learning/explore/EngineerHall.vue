<template>
    <!-- 小小工程师的教学场景和任务册 -->
    <ExploreDesk :modes="buildModes" :scene="BuildLab" journal="工程手册" />
</template>
<script setup>
    import BuildLab from './BuildLab.vue';
    import ExploreDesk from './ExploreDesk.vue';

    import { buildModes } from '@/config/explore/site';
</script>
