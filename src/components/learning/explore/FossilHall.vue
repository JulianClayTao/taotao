<template>
    <!-- 恐龙考古馆的互动课程 -->
    <ExploreDesk :modes="fossilModes" :scene="FossilSite" journal="化石笔记" />
</template>

<script setup>
    import FossilSite from './FossilSite.vue';
    import ExploreDesk from './ExploreDesk.vue';

    import { fossilModes } from '@/config/explore/fossils';
</script>
