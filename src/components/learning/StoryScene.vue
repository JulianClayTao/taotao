<template>
    <!-- 故事正文、缩略图和闯关题使用同一幅场景 -->
    <WaterScene v-if="story.id === 'water'" :step="step" />
    <GardenScene v-else-if="story.photo === undefined" :story="story.id" :step="step" />
    <svg
        v-else
        width="256"
        height="128"
        :viewBox="frame"
        overflow="hidden"
        preserveAspectRatio="xMidYMid slice"
    >
        <image :href="pictures" width="1254" height="1254" />
    </svg>
</template>
<script setup>
    import { computed } from 'vue';

    import WaterScene from './WaterScene.vue';
    import GardenScene from './GardenScene.vue';

    import pictures from '@/assets/learning/pondOrchard.webp';

    const props = defineProps({
        story: { type: Object, required: true },
        step: { type: Number, required: true }
    });
    const edges = [6, 319, 633, 934, 1248];
    const frame = computed(() => {
        const top = edges[props.step];
        return [props.story.photo * 627 + 7, top, 613, edges[props.step + 1] - top - 11].join(' ');
    });
</script>
