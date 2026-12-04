<template>
    <!-- 对局中切换后，从电脑的下一次决策开始使用 -->
    <label class="opponent-level"
        >电脑难度
        <select aria-label="电脑难度" v-model="level"
            ><option value="easy">简单</option
            ><option value="medium">中等</option
            ><option value="hard">困难</option></select
        >
    </label>
</template>

<script setup>
    const level = defineModel({ type: String, default: 'medium' });
</script>

<style scoped lang="scss">
    .opponent-level {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        color: var(--ui-text);
        font-size: 0.85rem;
        select {
            padding: 5px 8px;
            border: 1px solid var(--ui-line);
            border-radius: 4px;
            color: var(--ui-text);
            background: var(--ui-raised);
            cursor: pointer;
        }
    }
</style>
