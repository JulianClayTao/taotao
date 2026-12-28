<template>
    <!-- 切换游戏时创建新对局并释放旧场景 -->
    <ArcadeMatch v-if="game" :key="game.id" :game="game" />
</template>

<script setup>
    import { computed } from 'vue';
    import { useRoute } from 'vue-router';

    import ArcadeMatch from '@/components/games/ArcadeMatch.vue';

    import { arcadeGames } from '@/config/arcadeGames';

    const route = useRoute();
    const game = computed(() => arcadeGames.find((item) => route.name === item.routeName));
</script>
