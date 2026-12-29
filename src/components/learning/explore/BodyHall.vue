<template>
    <!-- 人体探秘馆的互动课程 -->
    <ExploreDesk :modes="bodyModes" :scene="BodyLab" journal="身体地图" />
</template>

<script setup>
    import BodyLab from './BodyLab.vue';
    import ExploreDesk from './ExploreDesk.vue';

    import { bodyModes } from '@/config/explore/anatomy';
</script>
