<template>
    <!-- 共用透明图集，每格只渲染自己的玩具 -->
    <svg viewBox="0 0 362 362" focusable="false" aria-hidden="true">
        <svg width="362" height="362" overflow="hidden" preserveAspectRatio="none" :viewBox="box">
            <image :href="toys" width="1448" height="1086" />
        </svg>
    </svg>
</template>
<script setup>
    import { computed } from 'vue';

    import toys from '@/assets/learning/gardenToys.webp';

    const props = defineProps({ index: { type: Number, required: true } });

    // 每一行的留白略有偏差，限定取景范围，避免相邻玩具露边。
    const box = computed(() => {
        const row = Math.floor(props.index / 4);
        const column = props.index % 4;
        const top = [0, 363, 714][row];
        const left = column * 362;
        const height = row === 1 ? 348 : 360;
        return [left, top, 362, height].join(' ');
    });
</script>
