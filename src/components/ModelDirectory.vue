<template>
    <!-- 分组与其他视图共用工具注册项及原生导航链接 -->
    <div class="model-directory" :class="layout">
        <section v-for="group in groups" :key="group.name" class="model-group">
            <h2 v-if="group.name" class="group-title"
                >{{ group.name }}<small>{{ group.items.length }}</small></h2
            >
            <div class="items">
                <RouterLink
                    v-for="tool in group.items"
                    :key="tool.path"
                    class="model-item"
                    :to="tool.path"
                    :data-tool-path="tool.path"
                    @pointerenter="emit('preview', tool.path)"
                    @focus="emit('preview', tool.path)"
                >
                    <div class="viewport">
                        <ModelSpecimen :kind="tool.specimen" />
                        <span v-if="layout === 'grid' && tool.format" class="format">{{
                            tool.format
                        }}</span>
                    </div>
                    <div class="detail">
                        <span v-if="!group.name" class="category">{{ tool.category }}</span>
                        <h3>{{ tool.name }}</h3>
                        <p>{{ tool.description }}</p>
                        <span v-if="layout !== 'grid' && tool.format" class="format">{{
                            tool.format
                        }}</span>
                    </div>
                    <span class="tool-launch" aria-hidden="true">↗</span>
                </RouterLink>
            </div>
        </section>
    </div>
</template>
<script setup>
    import { computed } from 'vue';

    import ModelSpecimen from './ModelSpecimen.vue';

    const props = defineProps({
        tools: { type: Array, required: true },
        layout: { type: String, required: true }
    });
    const emit = defineEmits(['preview']);
    const groups = computed(() => {
        if (props.layout !== 'poster') return [{ name: '', items: props.tools }];
        const categories = new Map();
        for (const tool of props.tools) {
            if (!categories.has(tool.category)) categories.set(tool.category, []);
            categories.get(tool.category).push(tool);
        }
        return Array.from(categories, ([name, items]) => ({ name, items }));
    });
</script>
<style scoped lang="scss">
    .model-directory {
        --edge: #30444f;
        .items {
            display: grid;
            grid-template-columns: repeat(auto-fill, minmax(min(100%, 245px), 1fr));
            gap: 16px;
        }
        .model-group + .model-group {
            margin-top: 28px;
        }
        .group-title {
            display: flex;
            align-items: center;
            gap: 10px;
            margin: 0 0 12px;
            color: #deecee;
            font-size: 18px;
            font-weight: 600;
            small {
                font: 12px monospace;
                color: #91c9bd;
            }
        }
        .model-item {
            display: grid;
            grid-template-columns: minmax(0, 1fr) auto;
            grid-template-rows: auto 1fr;
            position: relative;
            min-width: 0;
            border: 1px solid var(--edge);
            border-radius: 12px;
            background: #142028;
            overflow: hidden;
            color: #edf5f6;
            transition:
                border-color 150ms,
                background 150ms;
            &:hover,
            &:focus-visible {
                border-color: #70baac;
                background: #192b33;
                .tool-launch {
                    color: #071a16;
                    background: #9be2cd;
                    border-color: #9be2cd;
                }
            }
            &:focus-visible {
                outline: 2px solid #a0e2cf;
                outline-offset: 2px;
            }
        }
        .viewport {
            position: relative;
            grid-column: 1/-1;
            height: clamp(130px, 11vw, 178px);
            border-bottom: 1px solid var(--edge);
        }
        .specimen {
            height: 100%;
        }
        .format {
            position: absolute;
            top: 10px;
            left: 12px;
            max-width: calc(100% - 24px);
            color: #b6d0d6;
            background: #101d24dd;
            border: 1px solid #3a515d;
            border-radius: 4px;
            padding: 3px 6px;
            font:
                500 10px/1.3 Consolas,
                monospace;
        }
        .detail {
            padding: 16px 4px 18px 18px;
            min-width: 0;
            h3 {
                font-size: clamp(16px, 1.3vw, 20px);
                line-height: 1.45;
                letter-spacing: -0.012em;
                color: #eef7f6;
            }
            p {
                margin-top: 6px;
                font-size: 13px;
                line-height: 1.65;
                color: #b5c6ce;
            }
        }
        .category {
            display: block;
            margin-bottom: 5px;
            color: #97d0c5;
            font-size: 11px;
        }
        .tool-launch {
            display: grid;
            place-items: center;
            align-self: start;
            margin: 17px 14px 0 7px;
            width: 26px;
            height: 26px;
            border: 1px solid #3e5861;
            border-radius: 7px;
            color: #a4d7cb;
            font: 18px/1 sans-serif;
        }
        &.list,
        &.poster {
            .items {
                grid-template-columns: 1fr;
                gap: 8px;
            }
            .model-item {
                grid-template-columns: 94px minmax(0, 1fr) auto;
                grid-template-rows: 1fr;
                align-items: center;
                min-height: 90px;
            }
            .viewport {
                grid-column: auto;
                align-self: stretch;
                height: auto;
                border-bottom: 0;
                border-right: 1px solid var(--edge);
            }
            .format {
                position: static;
                display: block;
                width: fit-content;
                margin-top: 7px;
            }
            .detail {
                padding: 12px 6px 12px 16px;
            }
            .tool-launch {
                align-self: center;
                margin: 0 16px;
            }
            .category {
                margin: 0;
            }
            .detail p {
                margin-top: 3px;
            }
        }
        &.poster .items {
            grid-template-columns: repeat(auto-fit, minmax(min(100%, 350px), 1fr));
        }
        @media (max-width: 550px) {
            .items {
                gap: 12px;
            }
            &.list .model-item,
            &.poster .model-item {
                grid-template-columns: 70px minmax(0, 1fr) auto;
            }
            .detail h3 {
                font-size: 17px;
            }
        }
    }
</style>
