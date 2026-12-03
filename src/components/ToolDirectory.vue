<template>
    <div class="directory" :class="layout">
        <!-- 工具封面、说明与整卡打开入口 -->
        <router-link
            v-for="tool in tools"
            :key="tool.path"
            :to="tool.path"
            :data-tool-path="tool.path"
            class="entry"
            :class="{ 'catalog-rim': layout === 'grid' }"
            :style="{ '--shell': tool.posterColor, '--art-ink': tool.posterInk }"
            @pointerenter="emit('preview', tool.path)"
            @focus="emit('preview', tool.path)"
        >
            <ToolArtwork :tool="tool" class="thumbnail" />
            <div class="summary">
                <h2>{{ tool.name }}</h2>
                <p>{{ tool.description }}</p>
            </div>
            <div class="metadata">
                <span>{{ tool.category }}</span>
                <span v-if="tool.format" class="format">{{ tool.format }}</span>
            </div>
            <span class="launch tool-launch" aria-hidden="true"
                ><el-icon><CaretRight /></el-icon
            ></span>
        </router-link>
    </div>
</template>

<script setup>
    import { CaretRight } from '@element-plus/icons-vue';

    import ToolArtwork from './ToolArtwork.vue';

    defineProps({
        tools: { type: Array, required: true },
        layout: { type: String, required: true }
    });

    const emit = defineEmits(['preview']);
</script>

<style lang="scss" scoped>
    @keyframes row-signal {
        from,
        to {
            background-image: linear-gradient(
                90deg,
                transparent,
                var(--ui-accent) 55%,
                var(--ui-contact) 86%,
                #fffbea 95%,
                transparent
            );
        }
        from {
            background-position: -40% center;
        }
        to {
            background-position: 140% center;
        }
    }

    @mixin select-row {
        --cursor-visible: 1;
        background-color: var(--ui-raised);
        border-color: color-mix(in srgb, var(--ui-accent) 55%, var(--ui-line));

        .launch {
            background-color: var(--ui-contact);
            box-shadow: 0 0 6px color-mix(in srgb, var(--ui-contact) 55%, transparent);
        }

        @media (prefers-reduced-motion: no-preference) {
            &::before {
                animation: row-signal 680ms ease-out;
            }

            .launch {
                transition:
                    background-color 100ms 520ms,
                    box-shadow 100ms 520ms;
            }
        }
    }

    .directory {
        display: grid;

        .entry {
            --shell: #b3b8cd;
            --inner-shade: #0b0a18bf;
            --inner-shadow: inset -5px -2px 9px -4px var(--inner-shade);
            // 窄投影与上沿反光勾出面板厚度。
            --drop-shadow: 1px 1px 2px -1px #090814b3, 3px 1px 4px -2px #837b9b73;
            position: relative;
            display: grid;
            min-width: 0;
            align-items: center;
            box-shadow:
                inset 1px 1px 2px #e5defb26,
                var(--inner-shadow),
                var(--drop-shadow);

            &:focus-visible {
                outline: 3px solid var(--ui-accent);
                outline-offset: 2px;
                z-index: 1;
            }

            .thumbnail {
                grid-area: thumb;
            }

            .summary {
                grid-area: summary;
                overflow-wrap: anywhere;

                h2 {
                    color: var(--ui-text);
                    font-size: var(--card-title-size);
                    font-weight: 800;
                    line-height: 1.32;
                }

                p {
                    margin-top: 5px;
                    font-size: var(--card-copy-size);
                    line-height: 1.55;
                }
            }

            .metadata {
                grid-area: meta;
                display: flex;
                flex-wrap: wrap;
                align-items: center;
                gap: 6px 12px;
                font-size: 12px;
                font-weight: 700;
                letter-spacing: 0.04em;
                overflow-wrap: anywhere;

                .format {
                    padding: 3px 6px;
                    background: var(--ui-base);
                    color: var(--ui-accent);
                    font: bold 12px/1.25 var(--arcade-mono);
                    letter-spacing: 0.04em;
                }
            }

            .launch {
                grid-area: arrow;
                display: grid;
                place-items: center;
                width: 24px;
                height: 21px;
                border: 1px solid #102934;
                box-shadow: 2px 2px 0 #102934;
                background: var(--ui-accent);
                color: var(--ui-on-accent);
            }
        }

        &.grid {
            grid-template-columns: repeat(auto-fill, minmax(min(100%, 245px), 1fr));
            grid-auto-rows: 1fr;
            gap: 16px;

            .entry {
                --inner-shade: #03091299;
                grid-template-columns: minmax(0, 1fr) auto;
                grid-template-rows: auto auto 1fr;
                grid-template-areas: 'thumb thumb' 'meta meta' 'summary arrow';
                align-items: start;
                gap: 10px;
                padding: 7px 7px 16px;
                border: 1px solid color-mix(in srgb, var(--shell) 20%, var(--ui-line));
                border-radius: 8px;
                background: linear-gradient(155deg, var(--ui-raised), var(--ui-panel) 55%);
                color: var(--ui-text);

                // 只显示四周的灯带，中间的图文保持原有亮度。
                &::after {
                    padding: 4px;
                    border-radius: 12px;
                    mask:
                        linear-gradient(#000 0 0) content-box,
                        linear-gradient(#000 0 0);
                    mask-composite: exclude;
                }

                .thumbnail {
                    aspect-ratio: 2.2;
                    border: 1px solid var(--ui-base);
                    border-radius: 4px;
                }

                .metadata {
                    justify-content: space-between;
                    margin: 0 6px;
                    padding-bottom: 7px;
                    border-bottom: 1px dashed var(--ui-line);
                    color: var(--ui-accent);
                }

                .summary {
                    margin-left: 6px;

                    p {
                        color: var(--ui-muted);
                    }
                }

                .launch {
                    margin-right: 8px;
                }
            }
        }

        &.list {
            gap: 16px;

            .entry {
                grid-template-columns: auto minmax(0, 1fr) minmax(100px, 19%) auto;
                grid-template-areas: 'thumb summary meta arrow';
                gap: clamp(16px, 2vw, 30px);
                padding: 16px clamp(16px, 2vw, 28px);
                padding-inline-start: 30px;
                border: 1px solid var(--ui-line);
                border-radius: 12px;
                background-color: var(--ui-panel);
                background-image: linear-gradient(175deg, #ffffff05, transparent 45%, #0d0b1217);
                color: var(--ui-text);

                // 信号沿底部留白传到启动键，主题文字上方保持清晰。
                &::before {
                    content: '';
                    position: absolute;
                    inset-inline: 14px calc(clamp(16px, 2vw, 28px) + 12px);
                    bottom: 5px;
                    height: 3px;
                    border-radius: 2px;
                    background-color: var(--ui-line);
                    background-size: 28% 100%;
                    background-repeat: no-repeat;
                    pointer-events: none;
                    opacity: var(--cursor-visible, 0);
                }

                // 光标占用封面左侧的留白，切换选中行时内容保持对齐。
                &::after {
                    content: '';
                    position: absolute;
                    inset-inline-start: 9px;
                    top: calc(50% - 7px);
                    width: 12px;
                    height: 14px;
                    pointer-events: none;
                    opacity: var(--cursor-visible, 0);
                    background:
                        linear-gradient(var(--ui-accent) 0 0) left center / 3px 14px no-repeat,
                        linear-gradient(var(--ui-accent) 0 0) 3px center / 3px 10px no-repeat,
                        linear-gradient(var(--ui-accent) 0 0) 6px center / 3px 6px no-repeat,
                        linear-gradient(var(--ui-accent) 0 0) 9px center / 3px 2px no-repeat;
                }

                @media (hover: hover) {
                    &:hover {
                        --drop-shadow: 2px 1px 3px -1px #090814b3, 4px 2px 6px -3px #9389ad80;
                        @include select-row;
                    }
                }

                &:focus-visible,
                &:active {
                    @include select-row;
                }

                .thumbnail {
                    width: 88px;
                    height: 56px;
                    border: 1px solid color-mix(in srgb, var(--shell) 45%, #27232e);
                    border-radius: 6px;
                }

                .summary {
                    h2 {
                        font-size: clamp(18px, 1.35vw, 21px);
                    }

                    p {
                        margin-top: 6px;
                        line-height: 1.65;
                        color: var(--ui-muted);
                    }
                }

                .metadata {
                    gap: 8px 16px;
                    color: var(--ui-muted);

                    .format {
                        border: 1px solid var(--ui-line);
                        border-radius: 4px;
                    }
                }

                .launch {
                    border-radius: 4px;
                }

                &:active {
                    --inner-shadow: inset -5px -2px 8px -2px var(--inner-shade);
                    --drop-shadow: 1px 0 2px -1px #09081499, 2px 1px 3px -2px #837b9b59;

                    .launch {
                        box-shadow: none;
                    }
                }

                @media (prefers-reduced-motion: no-preference) {
                    transition:
                        box-shadow 150ms ease-out,
                        background-color 150ms ease-out;

                    &::after {
                        transform: translateX(calc((var(--cursor-visible, 0) - 1) * 4px));
                        transition: transform 140ms steps(2, end);
                    }

                    &:active {
                        transition-duration: 60ms;

                        .launch {
                            transform: translate(2px, 2px);
                        }
                    }
                }

                @media (max-width: 600px) {
                    grid-template-columns: auto minmax(0, 1fr) auto;
                    grid-template-areas: 'thumb summary summary' 'thumb meta arrow';
                    gap: 10px 12px;
                    padding: 14px 12px;
                    padding-inline-start: 23px;

                    &::after {
                        inset-inline-start: 6px;
                    }

                    .thumbnail {
                        width: clamp(48px, 14vw, 68px);
                        height: 52px;
                    }
                }
            }
        }
    }
</style>
