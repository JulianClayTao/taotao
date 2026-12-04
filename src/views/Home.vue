<template>
    <div class="home-shell">
        <!-- 固定的三维背景与独立滚动的工具目录 -->
        <CatalogScene
            ref="catalogScene"
            :anchor="cartridgeSlot"
            :covers="previewCovers"
            :insert-path="insertPath"
            @settled="previewAction.power"
        />
        <CabinetSides :tool="previewCovers[0]" :launching="!!launch" />
        <div class="home-page">
            <div class="gallery">
                <!-- 标题与布局切换 -->
                <header class="gallery-header" :inert="!!launch">
                    <div class="gallery-title">
                        <h1>
                            <svg viewBox="0 0 32 32" aria-hidden="true" focusable="false">
                                <path fill="currentColor" d="M2 3H23L29 9V27H26V30H2Z" />
                                <path class="label-window" d="M6 6H20L24 10V19H6Z" />
                                <path class="label-mark" d="M9 9H18V12H9ZM9 14H15V16H9Z" />
                                <path class="contacts" d="M8 24H23" stroke-dasharray="3 1" />
                            </svg>
                            工具库
                        </h1>
                        <span ref="cartridgeSlot" class="cartridge-slot" aria-hidden="true"></span>
                        <div class="layout-switch" role="group" aria-label="工具布局">
                            <button
                                v-for="option in toolLayouts"
                                :key="option.value"
                                v-panel-press
                                class="panel-control"
                                type="button"
                                :aria-pressed="layout === option.value"
                                @click="layoutAction.select(option.value)"
                            >
                                <el-icon aria-hidden="true"
                                    ><component :is="option.icon"
                                /></el-icon>
                                {{ option.label }}
                            </button>
                        </div>
                    </div>

                    <!-- 分类与搜索 -->
                    <div class="gallery-controls">
                        <div
                            ref="categoryBar"
                            class="categories"
                            role="group"
                            aria-label="工具分类"
                        >
                            <button
                                v-for="category in toolCategories"
                                :key="category.value"
                                v-panel-press
                                class="panel-control"
                                type="button"
                                :aria-pressed="selectedCategory === category.value"
                                @click="selectedCategory = category.value"
                            >
                                {{ category.label }} <span>{{ category.count }}</span>
                            </button>
                        </div>

                        <label class="tool-search">
                            <el-icon aria-hidden="true"><Search /></el-icon>
                            <input
                                v-model="keyword"
                                type="search"
                                placeholder="搜索名称、用途或格式"
                                aria-label="搜索工具名称、用途或文件格式"
                            />
                        </label>
                    </div>
                </header>

                <!-- 仅结果区滚动，控制面板始终可见 -->
                <section
                    ref="results"
                    class="gallery-results"
                    :class="{ launching: launch }"
                    aria-label="工具目录"
                    tabindex="0"
                    @click.capture="launchAction.open"
                >
                    <!-- 搜索空状态 -->
                    <div v-if="!visibleTools.length" class="empty-state">
                        <p role="status">没有找到匹配的工具</p>
                        <button type="button" @click="filterAction.reset">查看全部工具</button>
                    </div>

                    <!-- 街机卡带展架 -->
                    <PosterWall
                        v-else-if="layout === 'poster'"
                        :tools="visibleTools"
                        @preview="previewAction.select"
                    />

                    <!-- 等宽卡片或紧凑列表 -->
                    <ToolDirectory
                        v-else
                        :tools="visibleTools"
                        :layout="layout"
                        @preview="previewAction.select"
                    />
                </section>
            </div>
        </div>

        <!-- 三种布局共用从启动箭头到卡槽的通电过程 -->
        <LaunchCircuit
            v-if="launch"
            v-bind="launch.circuit"
            @arrived="insertPath = launch.path"
            @complete="launchAction.enter"
        />
    </div>
</template>

<script setup>
    import { ref, computed, onMounted, onBeforeMount, onBeforeUnmount } from 'vue';
    import { useRouter, loadRouteLocation } from 'vue-router';
    import { Search } from '@element-plus/icons-vue';

    import PosterWall from '@/components/PosterWall.vue';
    import CabinetSides from '@/components/CabinetSides.vue';
    import CatalogScene from '@/components/CatalogScene.vue';
    import LaunchCircuit from '@/components/LaunchCircuit.vue';
    import ToolDirectory from '@/components/ToolDirectory.vue';

    import { tools, toolLayouts, TOOL_INSERT_MS, toolCategories } from '@/config/tools';
    import { getToolCover } from '@/utils/toolCover';
    import { vPanelPress } from '@/utils/panelPress';
    import { revealWorkspace } from '@/services/revealWorkspace';
    import '@/styles/catalogLights.scss';

    const LAYOUT_KEY = 'taotao.tools.layout';
    const catalogScene = ref(null);
    const categoryBar = ref(null);
    const cartridgeSlot = ref(null);
    const results = ref(null);
    const router = useRouter();
    const catalogHistory = router.options.history;
    const returnPosition = catalogHistory.state.catalogPosition;
    const insertPath = ref('');
    const launch = ref(null);
    let arrowAnimation;
    const keyword = ref('');
    const layout = ref('poster');
    const previewPath = ref('');
    const previousPath = ref('');
    const selectedCategory = ref('');

    const visibleTools = computed(() => {
        const query = keyword.value.trim().toLowerCase();
        return tools.filter((tool) => {
            if (selectedCategory.value && tool.category !== selectedCategory.value) return false;
            return [tool.name, tool.category, tool.description, tool.format].some((field) =>
                field?.toLowerCase().includes(query)
            );
        });
    });

    const previewCovers = computed(() => {
        const available = visibleTools.value;
        const front = available.find((tool) => tool.path === previewPath.value) ?? available[0];
        const back =
            available.find((tool) => tool !== front && tool.path === previousPath.value) ??
            available.find((tool) => tool !== front);
        return [front, back].filter(Boolean);
    });

    onBeforeMount(() => {
        if (returnPosition) {
            layout.value = returnPosition.layout;
            keyword.value = returnPosition.keyword;
            selectedCategory.value = returnPosition.category;
            previewPath.value = returnPosition.path;
            return;
        }
        try {
            const saved = localStorage.getItem(LAYOUT_KEY);
            if (toolLayouts.some((option) => option.value === saved)) {
                layout.value = saved;
            }
        } catch {
            // 浏览器限制本地存储时，使用默认布局。
        }
    });

    onMounted(() => {
        if (!returnPosition) return;
        const panel = results.value;
        panel.scrollTop = returnPosition.top;
        categoryBar.value.scrollLeft = returnPosition.categoryLeft;
        const link = panel.querySelector(`[data-tool-path="${CSS.escape(returnPosition.path)}"]`);
        if (!link) return;
        link.focus({ preventScroll: true });
        // 视口尺寸发生变化时，保证原先进入的工具仍在结果区内。
        const card = link.getBoundingClientRect();
        const area = panel.getBoundingClientRect();
        if (card.bottom <= area.top || card.top >= area.bottom) {
            link.scrollIntoView({ block: 'nearest' });
        }
    });

    onBeforeUnmount(() => {
        launch.value = null;
        arrowAnimation?.cancel();
    });

    const previewAction = {
        select(path) {
            if (launch.value) return;
            const front = previewCovers.value[0];
            if (front?.path === path) return;
            arrowAnimation?.cancel();
            previousPath.value = front?.path ?? '';
            previewPath.value = path;
        },

        power(path) {
            if (launch.value || path !== previewCovers.value[0]?.path) return;
            const arrow = results.value?.querySelector(
                `[data-tool-path="${CSS.escape(path)}"] .tool-launch`
            );
            arrowAnimation?.cancel();
            arrowAnimation = arrow?.animate(
                [
                    {},
                    {
                        backgroundColor: 'var(--ui-contact)',
                        boxShadow: '0 0 7px var(--ui-contact)',
                        offset: 0.22
                    },
                    {}
                ],
                { duration: 390, easing: 'ease-out' }
            );
        }
    };

    const launchAction = {
        open(event) {
            const link = event.target.closest('a[data-tool-path]');
            if (!link || event.defaultPrevented || event.button !== 0) return;
            if (
                event.ctrlKey ||
                event.metaKey ||
                event.shiftKey ||
                event.altKey ||
                link.target === '_blank'
            )
                return;
            if (launch.value) {
                event.preventDefault();
                return;
            }
            const path = link.dataset.toolPath;
            const slot = cartridgeSlot.value.getBoundingClientRect();
            const target = catalogScene.value?.getLaunchPoint();
            // 快照随这条工具库历史记录保存，工具页刷新后也能按原位置返回。
            catalogHistory.replace(catalogHistory.location, {
                catalogPosition: {
                    layout: layout.value,
                    keyword: keyword.value,
                    category: selectedCategory.value,
                    path,
                    slotX: target && slot.width ? (target.x - slot.left) / slot.width : 0.5,
                    slotY: target && slot.height ? (target.y - slot.top) / slot.height : 0.5,
                    top: results.value.scrollTop,
                    categoryLeft: categoryBar.value.scrollLeft
                }
            });
            if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

            event.preventDefault();
            previewAction.select(path);
            const arrow = link.querySelector('.tool-launch');
            const source = (arrow ?? link).getBoundingClientRect();
            const area = results.value.getBoundingClientRect();
            const header = cartridgeSlot.value.closest('header').getBoundingClientRect();
            const viewport = { width: window.innerWidth, height: window.innerHeight };
            // 大卡片的箭头可能在滚动区外，电流从用户实际能看到的位置出发。
            const arrowY = source.top + source.height / 2;
            const start = { x: source.left + source.width / 2, y: arrowY };
            if (arrowY < area.top || arrowY > area.bottom) {
                if (event.detail) {
                    start.x = event.clientX;
                    start.y = event.clientY;
                }
                start.y = Math.max(area.top + 3, Math.min(area.bottom - 3, start.y));
            }
            launch.value = {
                path,
                // 让懒加载与通电并行；预载失败时仍交给正常路由处理。
                ready: loadRouteLocation(router.resolve(path)).catch(() => {}),
                circuit: {
                    start,
                    end: target ?? { x: slot.left + slot.width / 2, y: slot.top + slot.height / 2 },
                    rail: Math.min(viewport.width - 4, Math.max(start.x + 4, header.right + 10)),
                    viewport,
                    cover: target ? '' : getToolCover(previewCovers.value[0])
                }
            };
            arrowAnimation?.cancel();
            arrowAnimation = arrow?.animate(
                [
                    { backgroundColor: 'var(--ui-contact)' },
                    {
                        backgroundColor: 'var(--ui-contact)',
                        transform: 'translate(2px, 2px)',
                        boxShadow: 'none'
                    }
                ],
                { duration: TOOL_INSERT_MS, easing: 'ease-out', fill: 'forwards' }
            );
        },

        async enter() {
            const pending = launch.value;
            if (!pending) return;
            try {
                await pending.ready;
                if (launch.value !== pending) return;
                await revealWorkspace(router, pending.path, pending.circuit.end);
            } finally {
                launch.value = null;
                insertPath.value = '';
                arrowAnimation?.cancel();
            }
        }
    };

    const layoutAction = {
        select(value) {
            layout.value = value;
            try {
                localStorage.setItem(LAYOUT_KEY, value);
            } catch {
                // 存储不可用时，当前页面仍可切换布局。
            }
        }
    };

    const filterAction = {
        reset() {
            keyword.value = '';
            selectedCategory.value = '';
        }
    };

    const returnAction = {
        getReturnPoint() {
            const slot = cartridgeSlot.value.getBoundingClientRect();
            return {
                x: slot.left + slot.width * (returnPosition?.slotX ?? 0.5),
                y: slot.top + slot.height * (returnPosition?.slotY ?? 0.5)
            };
        },

        highlightReturn(path) {
            if (launch.value || window.matchMedia('(prefers-reduced-motion: reduce)').matches)
                return;
            const link = results.value.querySelector(`[data-tool-path="${CSS.escape(path)}"]`);
            if (!link) return;
            previewAction.select(path);
            previewAction.power(path);
            link.animate(
                [
                    { boxShadow: 'inset 0 0 0 2px var(--ui-contact)' },
                    { boxShadow: 'inset 0 0 0 1px var(--ui-accent)', offset: 0.55 },
                    {}
                ],
                { duration: 520, easing: 'ease-out' }
            );
        }
    };

    defineExpose(returnAction);
</script>

<style lang="scss" scoped>
    .home-shell {
        --catalog-width: 1536px;
        --side-space: clamp(16px, 3.4vw, 52px);
        position: relative;
        isolation: isolate;
        height: 100%;
    }

    .home-page {
        position: relative;
        height: 100%;
        overflow: hidden;
        color-scheme: dark;
        color: var(--ui-text);

        .gallery {
            height: 100%;
            display: grid;
            grid-template-columns: minmax(0, 1fr);
            grid-template-rows: auto minmax(0, 1fr);
            width: min(100%, var(--catalog-width));
            margin-inline: auto;
            padding-top: 6px;
        }

        .gallery-results {
            min-height: 0;
            overflow-y: auto;
            overscroll-behavior-y: contain;
            scrollbar-width: none;
            &.launching {
                overflow: hidden;
            }
            padding: clamp(18px, 1.6vw, 24px) var(--side-space) 40px;
            scroll-padding-block: 12px;

            &::-webkit-scrollbar {
                display: none;
            }

            &:focus-visible {
                outline: 1px solid var(--ui-accent);
                outline-offset: -2px;
            }
        }

        .gallery-header {
            margin-inline: var(--side-space);
            border: 1px solid var(--ui-line);
            border-radius: 9px;
            background: transparent;
            box-shadow: inset 0 1px #84c9e21a;

            .gallery-title {
                display: flex;
                align-items: center;
                justify-content: space-between;
                flex-wrap: wrap;
                gap: 12px;
                padding: 14px clamp(14px, 2vw, 30px);
                border-top: 2px solid #428691;
                border-radius: 8px 8px 0 0;
                background:
                    repeating-linear-gradient(120deg, transparent 0 15px, #74d2dd09 15px 16px),
                    linear-gradient(105deg, #193244ed, #101e2c0d 48% 64%, #101e2ccc);
                color: var(--ui-text);

                .cartridge-slot {
                    flex: 1;
                    height: clamp(100px, 8.8vw, 134px);
                    min-width: 0;
                }

                h1 {
                    position: relative;
                    isolation: isolate;
                    display: inline-flex;
                    align-items: center;
                    gap: 12px;
                    padding: 9px 22px 13px 14px;
                    font-size: clamp(28px, 3vw, 44px);
                    font-style: oblique 6deg;
                    font-weight: 900;
                    letter-spacing: 0.04em;
                    line-height: 1.2;
                    color: var(--ui-text);
                    text-shadow: 2px 3px var(--ui-line);

                    &::before {
                        content: '';
                        position: absolute;
                        z-index: -1;
                        inset: 0;
                        clip-path: polygon(
                            9px 0,
                            100% 0,
                            100% calc(100% - 12px),
                            calc(100% - 12px) 100%,
                            0 100%,
                            0 9px
                        );
                        background: linear-gradient(112deg, var(--ui-selected), var(--ui-base) 90%);
                        box-shadow:
                            inset 3px 0 var(--ui-accent),
                            inset 0 1px var(--ui-line),
                            inset 0 -3px var(--ui-line);
                    }

                    svg {
                        width: 0.84em;
                        height: 0.84em;
                        color: var(--ui-accent);
                        transform: rotate(-7deg);

                        .label-window {
                            fill: var(--ui-base);
                        }

                        .label-mark {
                            fill: var(--ui-text);
                        }

                        .contacts {
                            stroke: var(--ui-contact);
                            stroke-width: 4;
                        }
                    }
                }

                .layout-switch {
                    display: flex;
                    gap: 3px;
                    padding: 5px;
                    border: 1px solid var(--ui-line);
                    border-radius: 9px;
                    background: linear-gradient(var(--ui-raised), var(--ui-panel));
                    box-shadow:
                        inset 0 1px var(--ui-line),
                        0 2px var(--ui-base);

                    button {
                        display: flex;
                        justify-content: center;
                        align-items: center;
                        gap: 7px;
                        min-height: 40px;
                        padding: 0 clamp(7px, 0.85vw, 13px);
                        border: 0;
                        border-radius: 4px;
                        background: transparent;
                        color: var(--ui-muted);
                        cursor: pointer;
                        font: inherit;
                        font-size: 13px;
                        font-weight: 600;

                        .el-icon {
                            width: 26px;
                            height: 26px;
                            border: 2px solid var(--ui-base);
                            border-radius: 50%;
                            background: var(--ui-raised);
                            box-shadow:
                                inset 0 1px var(--ui-muted),
                                inset 0 -3px var(--ui-line),
                                0 1px var(--ui-line);
                            font-size: 13px;
                            outline: 1px solid
                                color-mix(
                                    in srgb,
                                    var(--ui-accent) calc(var(--panel-light) * 80%),
                                    transparent
                                );
                            outline-offset: 1px;
                            transform: translateY(calc(var(--panel-motion) * 3px))
                                scale(calc(1 - var(--panel-motion) * 0.16));

                            &::after {
                                content: '';
                                position: absolute;
                                inset: -3px;
                                border: 2px solid var(--ui-contact);
                                border-radius: 50%;
                                opacity: var(--panel-charge);
                                transform: scale(calc(1.65 - var(--panel-motion) * 0.65));
                                pointer-events: none;
                            }
                        }

                        &:hover,
                        &[aria-pressed='true'] {
                            background: var(--ui-base);
                            color: var(--ui-text);
                        }

                        &[aria-pressed='true'] .el-icon {
                            background: var(--ui-accent);
                            color: var(--ui-on-accent);
                            box-shadow:
                                inset 0 1px var(--ui-text),
                                inset 0 -2px
                                    color-mix(in srgb, var(--ui-accent) 52%, var(--ui-base)),
                                0 0 5px var(--ui-selected);
                        }
                    }
                }
            }

            .gallery-controls {
                background: var(--ui-panel);
                border-radius: 0 0 8px 8px;
                display: flex;
                align-items: center;
                gap: 12px 24px;
                padding: 12px clamp(14px, 2vw, 30px) 14px;
                border-top: 1px solid var(--ui-line);

                .categories {
                    flex: 1;
                    display: flex;
                    flex-wrap: wrap;
                    gap: 7px;

                    button {
                        display: inline-flex;
                        align-items: center;
                        position: relative;
                        isolation: isolate;
                        gap: 8px;
                        min-height: 36px;
                        padding: 0 13px 0 10px;
                        border: 0;
                        background: transparent;
                        color: var(--ui-muted);
                        cursor: pointer;
                        font: inherit;
                        font-size: 13px;
                        font-weight: 600;
                        white-space: nowrap;

                        &::before {
                            content: '';
                            position: absolute;
                            inset: 0;
                            z-index: -1;
                            clip-path: polygon(
                                0 0,
                                calc(100% - 7px) 0,
                                100% 7px,
                                100% 100%,
                                0 100%
                            );
                            background: var(--ui-raised);
                            box-shadow: inset 0 -2px var(--ui-line);
                        }

                        span {
                            min-width: 1.6em;
                            border-radius: 2px;
                            background: var(--ui-base);
                            font: 700 12px/1.5 var(--arcade-mono);
                            font-variant-numeric: tabular-nums;
                            text-align: center;
                            outline: 1px solid
                                color-mix(
                                    in srgb,
                                    var(--ui-contact) calc(var(--panel-light) * 80%),
                                    transparent
                                );
                        }

                        &::after {
                            content: '';
                            position: absolute;
                            inset: auto 0 0;
                            height: 3px;
                            background: linear-gradient(
                                90deg,
                                var(--ui-accent) 60%,
                                var(--ui-contact)
                            );
                            box-shadow: 0 0 4px var(--ui-accent);
                            opacity: min(1, var(--panel-charge) * 6);
                            transform-origin: left;
                            transform: scaleX(calc(1 - var(--panel-motion) * 0.95));
                            pointer-events: none;
                        }

                        &:hover {
                            color: var(--ui-text);
                            &::before {
                                box-shadow: inset 0 -2px var(--ui-muted);
                            }
                        }

                        &[aria-pressed='true'] {
                            color: var(--ui-text);

                            &::before {
                                background: var(--ui-selected);
                                box-shadow: inset 0 -3px var(--ui-accent);
                            }

                            span {
                                background: var(--ui-contact);
                                color: var(--ui-on-accent);
                            }
                        }

                        &:focus-visible {
                            outline-color: var(--ui-accent);
                        }
                    }
                }

                .tool-search {
                    display: flex;
                    align-items: center;
                    gap: 10px;
                    width: clamp(195px, 19vw, 264px);
                    max-width: 100%;
                    padding: 0 12px;
                    border: 1px solid var(--ui-line);
                    border-radius: 4px;
                    background: var(--ui-base);
                    box-shadow: inset 0 1px 2px #0005;
                    color: var(--ui-accent);

                    &:focus-within {
                        outline: 2px solid var(--ui-accent);
                        outline-offset: 2px;
                    }

                    input {
                        width: 100%;
                        min-width: 0;
                        height: 34px;
                        border: 0;
                        outline: 0;
                        background: transparent;
                        color: var(--ui-text);
                        font: inherit;
                        font-size: 13px;

                        &::placeholder {
                            color: var(--ui-muted);
                        }
                    }
                }
            }
        }

        @media (hover: hover) and (prefers-reduced-motion: no-preference) {
            :deep(.tool-poster),
            :deep(.directory.grid .entry) {
                transition: transform 150ms ease-out;

                &:hover {
                    transform: scale(1.02);
                }
            }
        }

        .empty-state {
            padding: 72px 12px;
            border-top: 1px solid var(--ui-line);
            text-align: center;

            button {
                margin-top: 16px;
                padding: 10px 18px;
                border: 0;
                border-radius: 6px;
                background: var(--ui-accent);
                color: var(--ui-on-accent);
                cursor: pointer;
                font: inherit;
            }
        }

        button:focus-visible {
            outline: 2px solid var(--ui-accent);
            outline-offset: 2px;
        }

        @media (max-width: 600px) {
            .gallery-header {
                .gallery-title {
                    display: grid;
                    grid-template-columns: auto 1fr;
                    padding: 12px;

                    .cartridge-slot {
                        height: clamp(70px, 20vw, 88px);
                    }

                    .layout-switch {
                        grid-column: 1 / -1;
                        justify-content: space-around;
                    }

                    h1 {
                        gap: 6px;
                        padding: 7px 11px 9px 8px;
                    }

                    .layout-switch button {
                        flex: 1;
                        gap: 4px;
                        padding-inline: 3px;
                    }
                }

                .gallery-controls {
                    flex-direction: column;
                    align-items: stretch;
                    padding: 10px 12px 12px;
                    gap: 10px;

                    .categories {
                        flex: none;
                        flex-wrap: nowrap;
                        overflow-x: auto;
                        scrollbar-width: none;
                        padding: 3px;
                        gap: 6px;

                        button {
                            flex-shrink: 0;
                            &:focus-visible {
                                outline-offset: 0;
                            }
                        }
                    }

                    .tool-search {
                        width: 100%;
                    }
                }
            }
        }

        @media (max-height: 560px) {
            .gallery-header {
                .gallery-title {
                    padding-block: 5px;
                    .cartridge-slot {
                        height: 52px;
                    }
                }

                .gallery-controls .categories {
                    display: flex;
                    flex-wrap: nowrap;
                    min-width: 0;
                    overflow-x: auto;

                    button {
                        flex-shrink: 0;
                    }
                }
            }
        }
    }
</style>
