<template>
    <!-- 工具网格共用注册项与原生导航链接 -->
    <div class="model-directory grid">
        <RouterLink
            v-for="tool in tools"
            :key="tool.path"
            class="model-item"
            :to="tool.path"
            :data-tool-path="tool.path"
            @pointerenter="emit('preview', tool.path)"
            @focus="emit('preview', tool.path)"
        >
            <div class="viewport">
                <ModelSpecimen :kind="tool.specimen" />
                <span v-if="tool.format" class="format">{{ tool.format }}</span>
            </div>
            <div class="detail">
                <span class="category">{{ tool.category }}</span>
                <h3>{{ tool.name }}</h3>
                <p>{{ tool.description }}</p>
            </div>
            <span class="tool-launch" aria-hidden="true">↗</span>
        </RouterLink>
    </div>
</template>
<script setup>
    import ModelSpecimen from './ModelSpecimen.vue';

    defineProps({ tools: { type: Array, required: true } });
    const emit = defineEmits(['preview']);
</script>
<style scoped lang="scss">
    .model-directory {
        --edge: #30444f;
        display: grid;
        grid-template-columns: repeat(auto-fill, minmax(245px, 1fr));
        gap: 16px;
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
    }
</style>
