<template>
    <!-- 空视口的静态样件与工具库使用同一造型，按钮直接打开文件或加载示例。 -->
    <div class="preview-hint">
        <template v-if="unavailable"
            ><strong role="alert">当前浏览器无法启动 WebGL</strong
            ><p>请检查硬件加速设置或更换浏览器。</p></template
        >
        <template v-else
            ><ModelSpecimen v-if="tool" :kind="tool.specimen" /> <strong>{{ title }}</strong
            ><p><slot /></p><slot name="action"
        /></template>
    </div>
</template>
<script setup>
    import { computed } from 'vue';
    import { useRoute } from 'vue-router';

    import ModelSpecimen from './ModelSpecimen.vue';

    import { tools } from '@/config/tools';

    defineProps({ title: { type: String, required: true }, unavailable: Boolean });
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
        gap: 12px;
        overflow: auto;
        z-index: 1;
        color: var(--ui-text);
        text-align: center;
        padding: 12px;
        background:
            radial-gradient(circle at center, var(--ui-panel), transparent 65%),
            radial-gradient(var(--ui-line) 0.9px, transparent 1px) center/20px 20px,
            var(--ui-base);
        .specimen {
            width: clamp(210px, 24vw, 350px);
            height: clamp(115px, 26vh, 265px);
        }
        strong {
            font-size: clamp(20px, 1.6vw, 26px);
        }
        p {
            color: var(--ui-muted);
            font-size: 14px;
            line-height: 1.65;
            margin-bottom: 8px;
        }
    }
</style>
