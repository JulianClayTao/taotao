<template>
    <!-- 世界探索馆的教学场景和任务册 -->
    <ExploreDesk :modes="worldModes" :scene="WorldTrip" journal="旅行护照" />
</template>
<script setup>
    import WorldTrip from './WorldTrip.vue';
    import ExploreDesk from './ExploreDesk.vue';

    import { worldModes } from '@/config/explore/atlas';
</script>
