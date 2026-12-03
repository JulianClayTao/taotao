<template>
    <!-- 与顶部卡带共用封面 -->
    <div class="artwork" :class="{ illustrated: tool.cartridgeArt }" aria-hidden="true">
        <img :src="getToolCover(tool)" alt="" :loading="eager ? 'eager' : 'lazy'" />
    </div>
</template>

<script setup>
    import { getToolCover } from '@/utils/toolCover';

    defineProps({
        tool: { type: Object, required: true },
        eager: Boolean
    });
</script>

<style lang="scss" scoped>
    .artwork {
        display: grid;
        place-items: center;
        min-height: 0;
        overflow: hidden;
        background: var(--shell, #b3b8cd);
        color: var(--art-ink, #242336);
        font-size: 36px;

        img {
            display: block;
            width: 100%;
            height: 100%;
            min-height: 0;
            object-fit: contain;
        }

        &.illustrated img {
            object-fit: cover;
            image-rendering: pixelated;
        }
    }
</style>
