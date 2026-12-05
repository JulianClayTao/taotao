<template>
    <!-- 两侧面板只占用宽屏留白，不接收指针或键盘输入 -->
    <div class="cabinet-sides" aria-hidden="true" :class="{ launching }">
        <div class="plate speaker">
            <div class="face"><div class="grille"></div></div>
        </div>

        <!-- 从底部开始编号，让每格灯的延迟与启动电流对应 -->
        <div
            class="plate meter"
            :style="{ '--shell-color': tool?.posterColor, '--step': `${TOOL_TRAVEL_MS / LAMPS}ms` }"
        >
            <div class="face">
                <div :key="launching ? 'launch' : tool?.path" class="bank">
                    <i v-for="n in LAMPS" :key="n" class="lamp" :style="{ '--index': n - 1 }"></i>
                </div>
            </div>
        </div>
    </div>
</template>

<script setup>
    import { TOOL_TRAVEL_MS } from '@/config/tools';

    defineProps({
        tool: { type: Object, default: null },
        launching: Boolean
    });

    const LAMPS = 10;
</script>

<style lang="scss">
    @keyframes cabinet-lamp-on {
        from {
            opacity: 0;
        }
        to {
            opacity: 1;
        }
    }

    .cabinet-sides {
        display: none;

        @media (min-width: 1680px) and (min-height: 560px) {
            display: block;
            position: absolute;
            inset: 0;
            pointer-events: none;
            --bay: calc((100% - var(--catalog-width)) / 2 + var(--catalog-gutter));
            --plate-width: clamp(40px, calc(var(--bay) / 3), 84px);
            --offset: calc((var(--bay) - var(--plate-width)) / 2);
        }

        .plate {
            --cut: polygon(
                0 11px,
                11px 0,
                calc(100% - 6px) 0,
                100% 6px,
                100% calc(100% - 12px),
                calc(100% - 12px) 100%,
                6px 100%,
                0 calc(100% - 6px)
            );
            position: absolute;
            top: 12%;
            width: var(--plate-width);
            height: clamp(190px, 41%, 336px);
            clip-path: var(--cut);
            background: linear-gradient(
                135deg,
                var(--ui-line),
                var(--ui-panel) 28%,
                var(--ui-line) 75%,
                var(--ui-base)
            );

            .face {
                position: absolute;
                inset: 1px 2px 3px 1px;
                display: flex;
                padding: 28px 14%;
                clip-path: var(--cut);
                background: linear-gradient(
                    105deg,
                    var(--ui-raised),
                    var(--ui-panel) 42%,
                    var(--ui-base)
                );

                &::before,
                &::after {
                    content: '';
                    position: absolute;
                    left: calc(50% - 3px);
                    width: 6px;
                    height: 6px;
                    border-radius: 50%;
                    background: linear-gradient(
                        135deg,
                        var(--ui-line) 40%,
                        var(--ui-base) 42% 58%,
                        var(--ui-line) 60%
                    );
                    box-shadow: 0 1px 1px var(--ui-base);
                }
                &::before {
                    top: 10px;
                }
                &::after {
                    bottom: 10px;
                }
            }
        }

        .speaker {
            left: var(--offset);
            border-right: 1px solid color-mix(in srgb, var(--ui-accent) 44%, var(--ui-line));

            .grille {
                flex: 1;
                border-radius: 5px;
                border: 2px solid var(--ui-base);
                background:
                    repeating-linear-gradient(
                        153deg,
                        transparent 0 6px,
                        var(--ui-raised) 7px 10px,
                        var(--ui-line) 11px,
                        var(--ui-base) 12px 15px
                    ),
                    radial-gradient(circle, var(--ui-line) 0.7px, transparent 1px) 0 0 / 3px 3px,
                    var(--ui-base);
                box-shadow:
                    inset 0 2px 4px var(--ui-base),
                    0 1px var(--ui-line);
            }
        }

        .meter {
            right: var(--offset);
            --lamp-color: color-mix(
                in srgb,
                var(--shell-color, var(--ui-accent)) 72%,
                var(--ui-text)
            );

            .bank {
                flex: 1;
                min-width: 0;
                display: flex;
                flex-direction: column-reverse;
                gap: clamp(3px, 0.55vh, 6px);
                padding: 7px 12%;
                border: 1px solid var(--ui-line);
                border-radius: 4px;
                background: var(--ui-base);
            }
            .lamp {
                flex: 1;
                position: relative;
                transform: skewY(-8deg);
                background: var(--ui-raised);
                box-shadow: inset 0 1px var(--ui-line);

                &::after {
                    content: '';
                    position: absolute;
                    inset: 0;
                    opacity: 0;
                }
                &:first-child::after {
                    background: var(--ui-accent);
                    box-shadow: none;
                    opacity: 0.32;
                }
            }
        }

        @mixin light-lamp {
            background: linear-gradient(
                0deg,
                var(--lamp-color) 72%,
                color-mix(in srgb, var(--lamp-color) 72%, white)
            );
            box-shadow: 0 0 5px var(--lamp-color);
            opacity: 1;
            @media (prefers-reduced-motion: no-preference) {
                animation: cabinet-lamp-on var(--step) ease-out calc(var(--index) * var(--step))
                    backwards;
            }
        }

        @media (hover: hover) {
            .home-shell:has(.gallery-results [data-tool-path]:hover)
                &:not(.launching)
                .lamp:nth-child(-n + 4)::after {
                @include light-lamp;
            }
        }
        .home-shell:has(.gallery-results [data-tool-path]:focus-visible)
            &:not(.launching)
            .lamp:nth-child(-n + 4)::after {
            @include light-lamp;
        }
        &.launching .meter {
            --lamp-color: var(--ui-contact);
            .lamp:nth-child(n)::after {
                @include light-lamp;
            }
        }
    }
</style>
