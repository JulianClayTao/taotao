<template>
    <!-- 原生链接支持新标签页；从目录进入时沿历史记录恢复筛选和焦点 -->
    <RouterLink
        :to="to"
        :class="{ 'back-link workspace-return': inline }"
        :data-entry-receiver="inline ? '' : null"
        @click.capture.left.exact="navigationAction.back"
    >
        <slot
            ><span class="back-caption"
                ><el-icon aria-hidden="true"><Back /></el-icon>{{ label }}</span
            ></slot
        >
    </RouterLink>
</template>
<script setup>
    import { useRouter } from 'vue-router';
    import { Back } from '@element-plus/icons-vue';

    const props = defineProps({
        to: { type: String, default: '/tools' },
        label: { type: String, default: '返回工具库' },
        inline: Boolean
    });
    const router = useRouter();
    const source = router.currentRoute.value.name;

    const navigationAction = {
        back(event) {
            if (router.currentRoute.value.name !== source) {
                event.preventDefault();
                return;
            }
            const previous = router.options.history.state.back;
            if (!previous || router.resolve(previous).path !== props.to) return;
            event.preventDefault();
            router.back();
        }
    };
</script>
<style scoped lang="scss">
    .back-caption {
        display: inline-flex;
        align-items: center;
        gap: 7px;
        white-space: nowrap;
    }
    .workspace-return {
        display: inline-flex;
        align-items: center;
        flex: none;
        min-height: 34px;
        padding-inline: 9px;
        color: #b7ebde;
        background: #192f34;
        border: 1px solid #436365;
        border-radius: 6px;
        font:
            600 12px/1.25 system-ui,
            sans-serif;
        &:is(:hover, :focus-visible) {
            color: #e5fff6;
            background: #24443f;
            border-color: #85cdc0;
        }
        &:focus-visible {
            outline: 2px solid currentColor;
            outline-offset: 2px;
        }
        @media (prefers-reduced-motion: no-preference) {
            .el-icon {
                transition: transform 140ms;
            }
            &:is(:hover, :focus-visible) .el-icon {
                transform: translateX(-2px);
            }
        }
    }
</style>
