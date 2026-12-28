<template>
    <!-- 馆内共用返回路径，插画与桌游馆的封面相接 -->
    <header class="match-banner">
        <ReturnLink inline to="/games" label="桌游馆" aria-label="返回桌游馆" />
        <div class="identity">
            <img :src="cover" alt="" width="76" height="46" />
            <div>
                <h1>{{ title }}</h1>
                <p>{{ scene }}</p>
            </div>
        </div>

        <!-- 牌室与棋台提供各自的对局菜单 -->
        <slot />
    </header>
</template>

<script setup>
    import ReturnLink from '@/components/ReturnLink.vue';

    defineProps({
        title: { type: String, required: true },
        cover: { type: String, required: true },
        scene: { type: String, required: true }
    });
</script>

<style scoped lang="scss">
    .match-banner {
        grid-column: 1/-1;
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 10px 18px;
        padding: 2px 2px 4px;
        color: var(--ui-text);
        .workspace-return {
            background: transparent;
            border-color: var(--ui-line);
            border-radius: var(--radius);
            color: var(--ui-text);
            padding: 0 13px;
            min-height: 38px;
            font-size: 14px;
            &:hover,
            &:focus-visible {
                color: var(--game-ink);
                background: var(--ui-panel);
                border-color: currentColor;
            }
        }
        .identity {
            display: flex;
            align-items: center;
            gap: 12px;
            margin-right: auto;
            img {
                border-radius: var(--radius);
                object-fit: cover;
            }
            h1 {
                margin: 0;
                font: 800 24px/1.1 var(--title-font);
                letter-spacing: 0.06em;
            }
            p {
                margin: 4px 0 0;
                font-size: 12px;
                color: var(--game-ink);
                letter-spacing: 0.19em;
                line-height: 1.2;
            }
        }
        @media (max-width: 1060px) {
            gap: 8px;
            .identity {
                gap: 8px;
                img {
                    width: 52px;
                    height: 40px;
                }
            }
        }
        @media (max-width: 700px) {
            padding: 2px 0;
            .workspace-return {
                padding: 0 8px;
                font-size: 12px;
                min-height: 34px;
                :deep(.back-caption) {
                    gap: 3px;
                }
            }
            .identity {
                img {
                    width: 46px;
                    height: 36px;
                }
                h1 {
                    font-size: 18px;
                }
                p {
                    font-size: 10px;
                    margin-top: 2px;
                }
            }
        }
        @media (max-width: 480px) {
            .identity img {
                display: none;
            }
        }
    }
</style>
