<template>
    <!-- 每张卡带独立创建和释放整局游戏 -->
    <ArcadeMatch v-if="game" :key="game.id" :game="game" />
</template>

<script setup>
    import { computed } from 'vue';
    import { useRoute } from 'vue-router';

    import ArcadeMatch from '@/components/games/ArcadeMatch.vue';

    import { arcadeGames } from '@/config/arcadeGames';

    const route = useRoute();
    const game = computed(() => arcadeGames.find((item) => route.path === '/games/' + item.id));
</script>
