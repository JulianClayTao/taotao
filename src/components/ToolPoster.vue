<template>
    <router-link
        :to="tool.path"
        :data-tool-path="tool.path"
        class="tool-poster"
        :class="{ cover: featured }"
        :style="{ '--shell': tool.posterColor }"
    >
        <!-- 卡壳上沿的格式标识与防滑纹 -->
        <div class="top-edge">
            <span v-if="tool.format" class="format">{{ tool.format }}</span>
            <span class="grip" aria-hidden="true"></span>
        </div>

        <!-- 卡带封签：插画、工具信息和启动箭头 -->
        <div class="label">
            <ToolArtwork :tool="tool" :eager="featured" />
            <div class="caption">
                <span class="category">{{ tool.category }}</span>
                <div class="title-row">
                    <h2>{{ tool.name }}</h2>
                    <span class="play tool-launch" aria-hidden="true"></span>
                </div>
                <p>{{ tool.description }}</p>
            </div>
        </div>

        <!-- 卡带底部的金手指与固定螺丝 -->
        <div class="connector" aria-hidden="true"><span></span></div>
    </router-link>
</template>

<script setup>
    import ToolArtwork from './ToolArtwork.vue';

    defineProps({
        tool: { type: Object, required: true },
        featured: Boolean
    });
</script>

<style lang="scss" scoped>
    .tool-poster {
        --shell: #b3b8cd;
        --rim: color-mix(in srgb, var(--shell) 58%, #242332);
        --inset: clamp(9px, 1vw, 16px);
        position: relative;
        isolation: isolate;
        container-type: inline-size;
        display: grid;
        grid-template-rows: auto minmax(0, 1fr) auto;
        gap: 8px;
        min-width: 0;
        padding: 10px var(--inset) 0;
        border-radius: 8px 16px 7px 7px;
        color: #231f29;

        &::before {
            content: '';
            position: absolute;
            z-index: -1;
            inset: 0;
            clip-path: polygon(
                0 0,
                calc(100% - 20px) 0,
                calc(100% - 20px) 7px,
                100% 7px,
                100% 100%,
                0 100%
            );
            border: 2px solid var(--rim);
            border-radius: inherit;
            background: linear-gradient(
                135deg,
                color-mix(in srgb, var(--shell) 32%, var(--ui-panel)),
                var(--ui-panel)
            );
            box-shadow:
                inset 2px 2px 0 #c7fbff33,
                inset -3px -4px 0 #16172155;
        }

        &:focus-visible {
            outline: 3px solid var(--ui-accent);
            outline-offset: 3px;
        }

        .top-edge {
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 8px;
            min-height: 14px;
            padding-inline: 2px 8px;

            .format {
                padding: 2px 6px;
                background: var(--ui-base);
                color: var(--ui-accent);
                font: bold 12px/1.2 var(--arcade-mono);
                letter-spacing: 0.06em;
                overflow-wrap: anywhere;
            }

            .grip {
                width: 28%;
                height: 12px;
                margin-left: auto;
                background: repeating-linear-gradient(
                    to bottom,
                    #ffffff50 0 1px,
                    #1f1f3d48 1px 3px,
                    transparent 3px 5px
                );
            }
        }

        .label {
            display: grid;
            grid-template-rows: minmax(0, 1fr) auto;
            overflow: hidden;
            border: 3px solid var(--ui-base);
            border-radius: 3px;
            background: var(--ui-panel);
            box-shadow:
                0 1px 0 #ffffff80,
                0 -1px 0 #16142166;

            .caption {
                padding: 9px 12px 11px;
                border-top: 2px solid var(--ui-base);
                overflow-wrap: anywhere;

                .category {
                    display: inline-flex;
                    align-items: center;
                    gap: 6px;
                    color: var(--ui-accent);
                    font-size: 12px;
                    font-weight: 700;
                    letter-spacing: 0.07em;

                    &::before {
                        content: '';
                        width: 9px;
                        height: 5px;
                        background: var(--shell);
                        border: 1px solid var(--ui-accent);
                    }
                }

                .title-row {
                    display: flex;
                    align-items: center;
                    justify-content: space-between;
                    gap: 7px;
                    margin-top: 3px;

                    h2 {
                        color: var(--ui-text);
                        font-size: var(--card-title-size);
                        font-weight: 800;
                        line-height: 1.28;
                    }

                    .play {
                        display: grid;
                        flex-shrink: 0;
                        place-items: center;
                        width: 24px;
                        height: 21px;
                        border: 1px solid #102934;
                        background: var(--ui-accent);
                        box-shadow: 2px 2px 0 #102934;

                        &::after {
                            content: '';
                            width: 8px;
                            height: 10px;
                            background: var(--ui-on-accent);
                            clip-path: polygon(
                                0 0,
                                25% 0,
                                25% 20%,
                                50% 20%,
                                50% 30%,
                                75% 30%,
                                75% 40%,
                                100% 40%,
                                100% 60%,
                                75% 60%,
                                75% 70%,
                                50% 70%,
                                50% 80%,
                                25% 80%,
                                25% 100%,
                                0 100%
                            );
                        }
                    }
                }

                p {
                    margin-top: 5px;
                    color: var(--ui-muted);
                    font-size: var(--card-copy-size);
                    line-height: 1.55;
                }
            }
        }

        .connector {
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 12px;

            &::before,
            &::after {
                content: '';
                width: 7px;
                height: 7px;
                margin-bottom: 5px;
                border: 1px solid #302c3d7a;
                border-radius: 50%;
                background:
                    linear-gradient(135deg, transparent 38%, #312b3d99 38% 59%, transparent 59%),
                    var(--rim);
            }

            span {
                width: 30%;
                height: 9px;
                border: solid #38343d;
                border-width: 3px 5px 0;
                background: repeating-linear-gradient(
                    90deg,
                    #b19448 0 2px,
                    #ecd478 2px 6px,
                    #534c38 6px 8px
                );
            }
        }

        &.cover {
            --inset: clamp(14px, 1.5vw, 23px);
            padding-top: 16px;
            gap: 12px;

            .label .caption {
                padding: clamp(12px, 1.3vw, 21px);

                .title-row h2 {
                    font-size: clamp(26px, 2.45vw, 40px);
                }

                p {
                    font-size: 15px;
                }
            }
        }

        @container (max-width: 225px) {
            .label .caption {
                padding: 6px 7px 8px;

                .category,
                p {
                    position: absolute;
                    width: 1px;
                    height: 1px;
                    overflow: hidden;
                    clip-path: inset(50%);
                }

                .title-row {
                    margin: 0;

                    h2 {
                        font-size: 15px;
                    }

                    .play {
                        width: 18px;
                        height: 17px;
                    }
                }
            }
        }
    }
</style>
