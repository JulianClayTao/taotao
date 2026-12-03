<template>
    <!-- 工具封面和生成首个预览所需的操作 -->
    <div class="preview-hint">
        <ToolArtwork v-if="tool" :tool="tool" eager />
        <p><slot /></p>
    </div>
</template>

<script setup>
    import { computed } from 'vue';
    import { useRoute } from 'vue-router';

    import ToolArtwork from './ToolArtwork.vue';

    import { tools } from '@/config/tools';

    const route = useRoute();
    const tool = computed(() => tools.find((item) => item.path === route.path));
</script>

<style scoped lang="scss">
    .preview-hint {
        position: absolute;
        inset: 0;
        display: grid;
        align-content: center;
        justify-items: center;
        gap: 14px;
        padding: 18px;
        pointer-events: none;
        background: radial-gradient(ellipse at center, #19303b, transparent 62%);

        .artwork {
            width: 104px;
            height: 80px;
            border: 1px solid var(--ui-line);
            border-radius: 8px;
        }

        p {
            color: var(--ui-muted);
            font-size: var(--card-copy-size);
            text-align: center;
        }
    }
</style>
