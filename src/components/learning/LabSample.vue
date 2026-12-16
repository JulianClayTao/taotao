<template>
    <!-- 样品图与台面上的实物共用同一个图集坐标 -->
    <svg :viewBox="view" preserveAspectRatio="none" aria-hidden="true" class="sample-icon">
        <image :href="objects" width="1254" height="1254" />
    </svg>
</template>
<script setup>
    import { computed } from 'vue';

    import objects from '@/assets/learning/labObjects.webp';

    const props = defineProps({ index: { type: Number, required: true } });
    const view = computed(() =>
        [(props.index % 4) * 313.5 + 4, Math.floor(props.index / 4) * 313.5 + 4, 305, 305].join(' ')
    );
</script>
<style scoped lang="scss">
    .sample-icon {
        display: block;
        overflow: hidden;
    }
</style>
