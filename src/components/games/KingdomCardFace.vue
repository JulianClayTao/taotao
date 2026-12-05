<template>
    <!-- 可读牌名由外层按钮或飞牌提示提供 -->
    <canvas ref="surface" width="192" height="272" aria-hidden="true"></canvas>
</template>

<script setup>
    import { ref, watch, onMounted } from 'vue';

    import { readTableTheme } from '@/utils/mahjong/tableArt';
    import { loadCardPanels, paintKingdomCard } from '@/utils/games/kingdomCardArt';

    const props = defineProps({ card: { type: Object, required: true } });
    const surface = ref(null);
    let palette, panels;

    watch(
        () => props.card,
        () => renderAction.draw()
    );
    onMounted(async () => {
        palette = readTableTheme(surface.value);
        renderAction.draw();
        panels = await loadCardPanels();
        if (panels && surface.value) renderAction.draw();
    });

    const renderAction = {
        draw() {
            if (palette)
                paintKingdomCard(surface.value.getContext('2d'), props.card, palette, panels);
        }
    };
</script>
