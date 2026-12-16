<template>
    <!-- 图集按六列排版，单独定义行界，避免裁掉相邻图案。 -->
    <svg aria-hidden="true" :viewBox="box" focusable="false" preserveAspectRatio="none">
        <image :href="index < 24 ? pictures : extra" width="1536" height="1024" />
    </svg>
</template>
<script setup>
    import { computed } from 'vue';

    import pictures from '@/assets/learning/words.webp';
    import extra from '@/assets/learning/moreWords.webp';

    const props = defineProps({ index: { type: Number, required: true } });
    const columns = [0, 257, 505, 762, 1004, 1260, 1536];
    const rows = [0, 273, 542, 779, 1024];
    const box = computed(() => {
        const col = props.index % 6;
        if (props.index >= 24) {
            const row = Math.floor((props.index - 24) / 6);
            const edges = [0, 275, 502, 768, 1017, 1273, 1536];
            const bounds = [0, 264, 508, 763, 1024];
            const left = edges[col];
            return [left, bounds[row], edges[col + 1] - left, bounds[row + 1] - bounds[row]].join(
                ' '
            );
        }
        const row = Math.floor(props.index / 6);
        return [
            columns[col],
            rows[row],
            columns[col + 1] - columns[col],
            rows[row + 1] - rows[row]
        ].join(' ');
    });
</script>
