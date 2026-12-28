<template>
    <!-- 每个页面独立持有滚动位置，工具目录横向滚动后进入工作区仍从左侧开始。 -->
    <div
        :key="shownRoute.name"
        class="app-container"
        :class="{ 'desktop-tools': shownRoute.meta.section === 'tools' }"
    >
        <!-- 品牌标识与工具页返回入口 -->
        <header
            v-if="shownRoute.meta.directory || shownRoute.meta.section === 'games'"
            class="app-header"
            :class="{
                'catalog-header': shownRoute.name === 'games',
                'workshop-header': ['tools', 'learn'].includes(shownRoute.name),
                'school-header': shownRoute.name === 'learn'
            }"
        >
            <ReturnLink
                v-if="shownRoute.name === 'games'"
                v-panel-press
                to="/"
                class="logo section-brand panel-control"
                aria-label="返回首页大厅"
                ><BrandMarquee
            /></ReturnLink>
            <ReturnLink
                v-else-if="shownRoute.meta.directory"
                to="/"
                class="section-brand"
                aria-label="返回首页大厅"
            >
                <span class="workshop-brand"> <BrandSeal /><b>TaoTao</b> </span>
            </ReturnLink>

            <ReturnLink
                ref="backLink"
                :to="backPath"
                :label="backLabel"
                class="back-link"
                :data-entry-receiver="!shownRoute.meta.directory ? '' : null"
            />

            <!-- 品牌和返回键在左侧，分区表盘在导轨右端 -->
            <span
                v-if="['tools', 'learn'].includes(shownRoute.name)"
                class="workshop-track"
                aria-hidden="true"
            ></span>
            <DigitalClock v-if="shownRoute.meta.directory" :variant="shownRoute.name" />
        </header>

        <!-- 当前页面 -->
        <main
            class="app-main"
            :class="{ 'tool-workspace': !shownRoute.meta.directory && shownRoute.name !== 'Home' }"
        >
            <router-view v-slot="{ Component }" :route="shownRoute">
                <component
                    :is="Component"
                    ref="page"
                    v-bind="shownRoute.name === 'Home' ? { returnTrip } : {}"
                />
            </router-view>
        </main>
    </div>
</template>

<script setup>
    import { watch, computed, nextTick, shallowRef } from 'vue';
    import { useRouter } from 'vue-router';

    import BrandSeal from '@/components/BrandSeal.vue';
    import ReturnLink from '@/components/ReturnLink.vue';
    import BrandMarquee from '@/components/BrandMarquee.vue';
    import DigitalClock from '@/components/DigitalClock.vue';

    import { vPanelPress } from '@/utils/panelPress';
    import { createEntryBurst, playSlotTransition } from '@/services/revealWorkspace';
    import '@/styles/catalogLights.scss';

    const router = useRouter();
    const shownRoute = shallowRef(router.currentRoute.value);
    const page = shallowRef(null);
    const backLink = shallowRef(null);
    const returnTrip = shallowRef(null);

    const backPath = computed(() =>
        shownRoute.value.meta.directory ? '/' : '/' + (shownRoute.value.meta.section ?? 'tools')
    );
    const backLabel = computed(
        () =>
            ({
                '/': '返回大厅',
                '/learn': '返回学习馆',
                '/games': '返回游戏厅',
                '/tools': '返回工具库'
            })[backPath.value]
    );

    watch(router.currentRoute, async (to, from, onCleanup) => {
        if (to.name === 'Home' && from.meta.section && shownRoute.value.name !== 'Home') {
            await navigationAction.showHall(to, from.meta.section, onCleanup);
            return;
        }
        returnTrip.value = null;
        if (
            !['games', 'tools'].includes(to.name) ||
            from.meta.section !== to.name ||
            from.meta.directory
        ) {
            shownRoute.value = to;
            return;
        }
        // 等旧编辑页被捕获，再挂载已恢复筛选和滚动位置的目录。
        await playSlotTransition(
            '/',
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
        async showHall(to, kind, onCleanup) {
            const link = backLink.value?.$el ?? document.querySelector('.workspace-return');
            const source = document.activeElement?.closest('.app-header a[href="/"]') ?? link;
            const box = source?.getBoundingClientRect();
            const keyboard = source?.matches(':focus-visible');
            const origin = box && { x: box.left + box.width / 2, y: box.top + box.height / 2 };
            const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
            if (origin && !motion.matches) {
                const spark = createEntryBurst(kind, origin);
                const charge = spark.animate(
                    [
                        { scale: '1', opacity: 0 },
                        { scale: '.82', opacity: 1, offset: 0.27 },
                        { scale: '.17', opacity: 1 }
                    ],
                    { duration: 200, easing: 'ease-in', fill: 'forwards' }
                );
                const finish = () => charge.finish();
                motion.addEventListener('change', finish);
                onCleanup(() => charge.cancel());
                try {
                    await charge.finished;
                } catch (error) {
                    if (error.name === 'AbortError') return;
                    throw error;
                } finally {
                    motion.removeEventListener('change', finish);
                    charge.cancel();
                    spark.remove();
                }
            }
            if (router.currentRoute.value !== to) return;
            returnTrip.value = { kind, keyboard, origin: motion.matches ? null : origin };
            shownRoute.value = to;
        }
    };
</script>

<style lang="scss" scoped>
    @keyframes workshop-return {
        from {
            left: calc(100% - 45px);
            opacity: 0;
        }
        25% {
            opacity: 1;
        }
        to {
            left: 0;
        }
    }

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

        &.desktop-tools {
            overflow-x: auto;

            > .app-header,
            > .app-main {
                min-width: 960px;
            }
        }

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
                padding-inline: var(--catalog-inset);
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

            &.catalog-header .section-brand {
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
            &.workshop-header {
                --hue: #83ead2;
                --seal-size: 34px;
                --header-ink: #c5e9e1;
                --header-edge: #406367;
                --header-key: #192f35;
                height: clamp(62px, 6.5vw, 84px);
                gap: clamp(10px, 1.3vw, 22px);
                padding-inline: var(--catalog-inset);
                background: linear-gradient(100deg, #101f28, #0c181f 65%, #11252b);
                border-bottom-color: #2c4149;
                .section-brand {
                    flex: none;
                    border-radius: 5px;
                }
                .workshop-brand {
                    display: flex;
                    align-items: center;
                    min-height: 44px;
                    gap: 7px;
                    b {
                        font:
                            italic 700 clamp(21px, 2vw, 30px)/1 Georgia,
                            serif;
                        color: var(--header-ink);
                    }
                }
                .back-link {
                    gap: 0;
                    border: 1px solid var(--header-edge);
                    border-radius: 7px;
                    background: var(--header-key);
                    color: var(--header-ink);
                    box-shadow: none;
                    &:is(:hover, :focus-visible) {
                        border-color: var(--hue);
                        outline-color: var(--hue);
                    }
                }
                .clock {
                    flex: none;
                    width: clamp(130px, 15vw, 218px);
                }
                .workshop-track {
                    position: relative;
                    flex: 1;
                    height: 9px;
                    border-bottom: 1px solid #37505a;
                    background: repeating-linear-gradient(
                            90deg,
                            #45616a 0 1px,
                            transparent 1px 16px
                        )
                        left bottom / 100% 3px no-repeat;
                    &::after {
                        content: '';
                        position: absolute;
                        bottom: -1px;
                        left: 0;
                        width: 45px;
                        height: 2px;
                        background: linear-gradient(90deg, transparent, #95efdb);
                    }
                }
                &.school-header {
                    --hue: #228172;
                    --header-ink: #234c50;
                    --header-edge: #d2e8e1;
                    --header-key: #fff;
                    height: clamp(56px, 8vh, 72px);
                    background: #fffef9;
                    border-bottom-color: #e4eee9;
                    .back-link {
                        background: #eff8f3;
                        border-radius: 9px;
                        color: #29665e;
                    }
                    .workshop-track {
                        background: none;
                        border: 0;
                        &::after {
                            display: none;
                        }
                    }
                    .clock {
                        width: clamp(126px, 13vw, 174px);
                    }
                    @media (max-width: 620px) {
                        --seal-size: 27px;
                        gap: 8px;
                        .back-link {
                            min-height: 36px;
                            padding-inline: 8px;
                        }
                        .clock {
                            margin-left: auto;
                            width: clamp(108px, 29vw, 144px);
                        }
                        .workshop-track {
                            display: none;
                        }
                    }
                    @media (max-width: 375px) {
                        .workshop-brand {
                            gap: 4px;
                        }
                        .workshop-brand b {
                            display: none;
                        }
                    }
                }
                @media (prefers-reduced-motion: no-preference) {
                    &:has(.back-link:is(:hover, :focus-visible)) .workshop-track::after {
                        animation: workshop-return 650ms ease-out;
                    }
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
