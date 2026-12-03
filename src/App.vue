<template>
    <div class="app-container">
        <!-- 品牌标识与工具页返回入口 -->
        <header class="app-header" :class="{ 'catalog-header': shownRoute.path === '/' }">
            <router-link
                v-if="shownRoute.path === '/'"
                v-panel-press
                to="/"
                class="logo panel-control"
                aria-label="TaoTao Tools 首页"
            >
                <BrandMarquee />
            </router-link>

            <router-link
                v-else
                to="/"
                class="back-link"
                @click.capture.left.exact="navigationAction.returnToCatalog"
            >
                <el-icon :size="18" aria-hidden="true"><Back /></el-icon>
                返回工具库
            </router-link>

            <!-- 首页顶栏的本地时钟 -->
            <DigitalClock v-if="shownRoute.path === '/'" />
        </header>

        <!-- 当前页面 -->
        <main class="app-main" :class="{ 'tool-workspace': shownRoute.path !== '/' }">
            <router-view v-slot="{ Component }" :route="shownRoute">
                <component :is="Component" ref="page" />
            </router-view>
        </main>
    </div>
</template>

<script setup>
    import { watch, nextTick, shallowRef } from 'vue';
    import { useRouter } from 'vue-router';
    import { Back } from '@element-plus/icons-vue';

    import BrandMarquee from '@/components/BrandMarquee.vue';
    import DigitalClock from '@/components/DigitalClock.vue';

    import { vPanelPress } from '@/utils/panelPress';
    import { playSlotTransition } from '@/services/revealWorkspace';

    const router = useRouter();
    const shownRoute = shallowRef(router.currentRoute.value);
    const page = shallowRef(null);

    watch(router.currentRoute, async (to, from, onCleanup) => {
        if (to.name !== 'Home' || !from.matched.length || from.name === 'Home') {
            shownRoute.value = to;
            return;
        }
        // 等旧编辑页被捕获，再挂载已恢复筛选和滚动位置的目录。
        await playSlotTransition(
            to.path,
            async () => {
                shownRoute.value = to;
                await nextTick();
                return page.value?.getReturnPoint?.();
            },
            onCleanup
        );
        if (router.currentRoute.value === to) page.value?.highlightReturn?.(from.path);
    });

    const navigationAction = {
        returnToCatalog(event) {
            const previous = router.options.history.state.back;
            if (!previous || router.resolve(previous).name !== 'Home') return;
            event.preventDefault();
            router.back();
        }
    };
</script>

<style lang="scss" scoped>
    @keyframes workspace-on {
        from {
            opacity: 0.35;
            clip-path: inset(0 0 12% 0);
        }
        to {
            opacity: 1;
            clip-path: inset(0);
        }
    }

    .app-container {
        width: 100%;
        height: 100%;
        display: flex;
        flex-direction: column;
        background: var(--ui-backdrop);

        &:has(> .catalog-header) {
            background:
                radial-gradient(ellipse at 84% 100%, #112c38, transparent 54%),
                linear-gradient(155deg, #0e1d2a, var(--ui-base) 60%);
        }

        .app-header {
            height: 56px;
            background: var(--ui-base);
            border-bottom: 1px solid var(--ui-line);
            display: flex;
            align-items: center;
            padding: 0 clamp(12px, 2vw, 28px);
            flex-shrink: 0;

            &.catalog-header {
                height: clamp(58px, calc(12.6vw + 10px), 100px);
                padding-inline: max(clamp(16px, 3.4vw, 52px), calc((100% - 1432px) / 2));
                gap: 18px;
                background: transparent;
                border: none;

                &::after {
                    content: '';
                    flex: 1;
                    height: 4px;
                    border-block: 1px solid var(--ui-line);
                    order: 1;
                }

                > .clock {
                    order: 2;
                }

                @media (max-width: 420px) {
                    gap: 8px;
                    justify-content: space-between;

                    &::after {
                        display: none;
                    }
                }
            }

            a:focus-visible {
                outline: 2px solid var(--ui-accent);
                outline-offset: 3px;
            }

            .logo {
                display: flex;
                align-items: center;
                width: clamp(138px, 40vw, 274px);
                min-width: 0;
                min-height: 44px;
            }

            .back-link {
                display: inline-flex;
                align-items: center;
                gap: 7px;
                min-height: 40px;
                padding: 0 13px;
                border: 1px solid var(--ui-line);
                border-radius: 5px;
                background: var(--ui-raised);
                box-shadow: inset -1px -2px #112232;
                color: var(--ui-text);
                font-size: 14px;
                font-weight: 600;
                white-space: nowrap;

                &:hover {
                    background: var(--ui-selected);
                    border-color: var(--ui-accent);
                }
            }
        }

        .app-main {
            flex: 1;
            overflow: hidden;

            @media (prefers-reduced-motion: no-preference) {
                &.tool-workspace {
                    animation: workspace-on var(--workspace-fade-time, 260ms) ease-out;
                }
            }
        }
    }
</style>
