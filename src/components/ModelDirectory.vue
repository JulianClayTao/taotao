<template>
    <!-- 工具网格共用注册项与原生导航链接 -->
    <div class="model-directory grid">
        <RouterLink
            v-for="tool in tools"
            :key="tool.path"
            class="model-item"
            :to="tool.path"
            :data-kind="tool.specimen"
            :data-tool-path="tool.path"
        >
            <div class="viewport">
                <div v-if="tool.specimen === 'glow'" class="spectrum" aria-hidden="true"></div
                ><ModelSpecimen v-else :kind="tool.specimen" />
                <span v-if="tool.format" class="format" :title="tool.format">{{
                    tool.format.length > 20 ? '多格式' : tool.format
                }}</span>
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
</script>
<style scoped lang="scss">
    .model-directory {
        display: grid;
        grid-template-columns: repeat(4, minmax(0, 1fr));
        gap: clamp(12px, 1.3vw, 20px);
        @media (max-width: 1240px) {
            grid-template-columns: repeat(3, minmax(0, 1fr));
        }
        --art-height: clamp(140px, min(21vh, 14vw), 222px);
        @media (max-height: 760px) and (min-width: 1241px) {
            --art-height: clamp(114px, calc(50vh - 235px), 145px);
            .model-item .detail {
                padding: 12px 15px;
                h3 {
                    margin-block: 5px;
                }
            }
        }
        .model-item {
            --tone: #2455ab;
            --wash: #deebff;
            &[data-kind='palette'] {
                --tone: #6a44bf;
                --wash: #efe6ff;
            }
            &[data-kind='layers'] {
                --tone: #a95014;
                --wash: #ffead4;
            }
            &[data-kind='facets'] {
                --tone: #067060;
                --wash: #d8f4ef;
            }
            &[data-kind='vase'] {
                --tone: #ab4137;
                --wash: #ffe3de;
            }
            &[data-kind='gear'] {
                --tone: #4050b3;
                --wash: #e0e5ff;
            }
            &[data-kind='twist'] {
                --tone: #7841b5;
                --wash: #eee1ff;
            }
            &[data-kind='glow'] {
                --tone: #a13f75;
                --wash: #ffdaef;
            }
            display: flex;
            flex-direction: column;
            position: relative;
            overflow: hidden;
            border: 1px solid #dfe5ee;
            border-radius: 14px;
            background: white;
            box-shadow: 0 3px 8px #21345508;
            &:is(:hover, :focus-visible) {
                border-color: var(--tone);
                box-shadow: 0 6px 14px #23365812;
                .tool-launch {
                    background: var(--tone);
                    color: white;
                }
            }
            &:focus-visible {
                outline: 2px solid var(--tone);
                outline-offset: 2px;
            }
        }
        .viewport {
            position: relative;
            height: var(--art-height);
            background: linear-gradient(130deg, var(--wash), #ffffff30), var(--wash);
        }
        .specimen,
        .spectrum {
            height: 100%;
        }
        .spectrum {
            background:
                radial-gradient(ellipse 54% 36% at 58% 50%, #fffcdd, transparent 66%),
                radial-gradient(ellipse at 76% 90%, #ff9787 1%, transparent 55%),
                linear-gradient(145deg, #403f91, #72d5ea 32%, #e5dafe 47%, #fc8bb3 64%, #864aba);
        }
        .format,
        .category {
            font-size: 12px;
            font-weight: 600;
            color: var(--tone);
        }
        .format {
            position: absolute;
            left: 12px;
            top: 12px;
            padding: 4px 7px;
            border-radius: 5px;
            max-width: calc(100% - 24px);
            background: #ffffffdc;
            font: 600 11px/1.15 var(--arcade-mono);
        }
        .detail {
            padding: 15px 17px 18px;
            flex: 1;
            h3 {
                font-size: clamp(16px, 1.22vw, 19px);
                line-height: 1.4;
                margin: 7px 0;
            }
            p {
                font-size: 13px;
                color: var(--ui-muted);
                line-height: 1.65;
            }
        }
        .tool-launch {
            position: absolute;
            right: 14px;
            top: calc(var(--art-height) + 9px);
            display: grid;
            place-items: center;
            background: var(--wash);
            color: var(--tone);
            width: 28px;
            height: 28px;
            border-radius: 50%;
            font: 18px/1 sans-serif;
        }
        @media (prefers-reduced-motion: no-preference) {
            .model-item,
            .tool-launch {
                transition:
                    background-color 150ms,
                    border-color 150ms;
            }
        }
    }
</style>
