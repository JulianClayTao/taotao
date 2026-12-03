<template>
    <div class="home-shell">
        <!-- 固定的三维背景与独立滚动的工具目录 -->
        <CatalogScene
            :anchor="cartridgeSlot"
            :covers="previewCovers"
            :insert-path="insertPath"
            @settled="previewAction.power"
        />
        <div class="home-page">
            <div class="gallery">
                <!-- 标题与布局切换 -->
                <header class="gallery-header">
                    <div class="gallery-title">
                        <h1>工具库</h1>
                        <span ref="cartridgeSlot" class="cartridge-slot" aria-hidden="true"></span>
                        <div class="layout-switch" role="group" aria-label="工具布局">
                            <button
                                v-for="option in toolLayouts"
                                :key="option.value"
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
                        <div class="categories" role="group" aria-label="工具分类">
                            <button
                                v-for="category in categories"
                                :key="category.value"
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
                    <div v-else-if="layout === 'poster'" class="poster-wall">
                        <div
                            v-for="group in posterGroups"
                            :key="group[0].path"
                            class="poster-group"
                            :class="{ spread: group.length === POSTERS_PER_SPREAD }"
                        >
                            <ToolPoster
                                v-for="(tool, index) in group"
                                :key="tool.path"
                                :tool="tool"
                                :featured="index === 0 && group.length === POSTERS_PER_SPREAD"
                                @pointerenter="previewAction.select(tool.path)"
                                @focus="previewAction.select(tool.path)"
                            />
                        </div>
                    </div>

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
    </div>
</template>

<script setup>
    import { ref, computed, onBeforeMount, onBeforeUnmount } from 'vue';
    import { useRouter } from 'vue-router';
    import { Search } from '@element-plus/icons-vue';

    import ToolPoster from '@/components/ToolPoster.vue';
    import CatalogScene from '@/components/CatalogScene.vue';
    import ToolDirectory from '@/components/ToolDirectory.vue';

    import { tools, toolLayouts, TOOL_INSERT_MS } from '@/config/tools';

    const LAYOUT_KEY = 'taotao.tools.layout';
    const POSTERS_PER_SPREAD = 5;
    const categoryCounts = new Map();
    for (const tool of tools) {
        categoryCounts.set(tool.category, (categoryCounts.get(tool.category) ?? 0) + 1);
    }
    const categories = [
        { value: '', label: '全部工具', count: tools.length },
        ...Array.from(categoryCounts, ([value, count]) => ({ value, label: value, count }))
    ];

    const cartridgeSlot = ref(null);
    const results = ref(null);
    const router = useRouter();
    const insertPath = ref('');
    let insertTimer;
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

    const posterGroups = computed(() => {
        // 每五张组成一版，不足一版的结果按普通列宽排布。
        const groups = [];
        for (let start = 0; start < visibleTools.value.length; start += POSTERS_PER_SPREAD) {
            groups.push(visibleTools.value.slice(start, start + POSTERS_PER_SPREAD));
        }
        return groups;
    });

    onBeforeMount(() => {
        try {
            const saved = localStorage.getItem(LAYOUT_KEY);
            if (toolLayouts.some((option) => option.value === saved)) {
                layout.value = saved;
            }
        } catch {
            // 浏览器限制本地存储时，使用默认布局。
        }
    });

    onBeforeUnmount(() => {
        clearTimeout(insertTimer);
        arrowAnimation?.cancel();
    });

    const previewAction = {
        select(path) {
            if (insertPath.value) return;
            const front = previewCovers.value[0];
            if (front?.path === path) return;
            arrowAnimation?.cancel();
            previousPath.value = front?.path ?? '';
            previewPath.value = path;
        },

        power(path) {
            if (insertPath.value || path !== previewCovers.value[0]?.path) return;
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
            if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

            event.preventDefault();
            if (insertPath.value) return;
            const path = link.dataset.toolPath;
            previewAction.select(path);
            insertPath.value = path;
            arrowAnimation?.cancel();
            arrowAnimation = link.querySelector('.tool-launch')?.animate(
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
            insertTimer = setTimeout(async () => {
                try {
                    await router.push(path);
                } finally {
                    insertPath.value = '';
                    arrowAnimation?.cancel();
                }
            }, TOOL_INSERT_MS);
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
</script>

<style lang="scss" scoped>
    .home-shell {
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
            --side-space: clamp(16px, 3.4vw, 52px);
            height: 100%;
            display: grid;
            grid-template-rows: auto minmax(0, 1fr);
            width: min(100%, 1536px);
            margin-inline: auto;
            padding-top: 6px;
        }

        .gallery-results {
            min-height: 0;
            overflow-y: auto;
            overscroll-behavior-y: contain;
            scrollbar-width: none;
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
                    display: flex;
                    align-items: center;
                    gap: 14px;
                    font-size: clamp(29px, 3vw, 44px);
                    font-weight: 900;
                    letter-spacing: 0.025em;
                    line-height: 1.2;
                    color: var(--ui-text);

                    &::before {
                        content: '';
                        width: 23px;
                        height: 0.72em;
                        transform: skewX(-18deg);
                        background: linear-gradient(
                            90deg,
                            var(--ui-accent) 0 6px,
                            transparent 6px 9px,
                            #50a5bd 9px 15px,
                            transparent 15px 18px,
                            #37627c 18px
                        );
                    }
                }

                .layout-switch {
                    display: flex;
                    gap: 4px;
                    padding: 4px;
                    border: 1px solid var(--ui-line);
                    border-radius: 6px;
                    background: var(--ui-base);

                    button {
                        display: flex;
                        justify-content: center;
                        align-items: center;
                        gap: 6px;
                        min-height: 33px;
                        padding: 0 clamp(8px, 1vw, 16px);
                        border: 1px solid transparent;
                        border-radius: 3px;
                        background: var(--ui-panel);
                        color: var(--ui-muted);
                        cursor: pointer;
                        font: inherit;
                        font-size: 13px;
                        font-weight: 600;

                        &:hover {
                            background: var(--ui-raised);
                        }

                        &[aria-pressed='true'] {
                            border-color: var(--ui-accent);
                            background: var(--ui-accent);
                            color: var(--ui-on-accent);
                        }

                        &:active {
                            transform: translateY(1px);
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
                        gap: 7px;
                        min-height: 34px;
                        padding: 0 10px;
                        border: 1px solid var(--ui-line);
                        border-radius: 4px;
                        background: var(--ui-panel);
                        color: var(--ui-muted);
                        cursor: pointer;
                        font: inherit;
                        font-size: 13px;
                        font-weight: 600;

                        span {
                            min-width: 1.5em;
                            border-radius: 2px;
                            background: var(--ui-raised);
                            font:
                                700 11px/1.55 Consolas,
                                monospace;
                            text-align: center;
                        }

                        &:hover {
                            background: var(--ui-raised);
                        }

                        &[aria-pressed='true'] {
                            border-color: #44868c;
                            background: var(--ui-selected);
                            color: var(--ui-text);

                            span {
                                background: var(--ui-accent);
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

        .poster-wall {
            --gutter: clamp(10px, 1.15vw, 18px);
            display: grid;
            gap: var(--gutter);

            .poster-group {
                display: grid;
                grid-template-columns: repeat(auto-fill, minmax(min(100%, 300px), 1fr));
                grid-auto-rows: clamp(260px, 22vw, 330px);
                gap: var(--gutter);

                &.spread {
                    grid-template-columns: repeat(12, minmax(0, 1fr));
                    grid-auto-rows: clamp(252px, 20vw, 320px);

                    > * {
                        grid-column: span 3;
                    }

                    > :first-child {
                        grid-column: span 5;
                        grid-row: span 2;
                    }

                    > :nth-child(2),
                    > :nth-child(5) {
                        grid-column: span 4;
                    }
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

        @media (max-width: 960px) {
            .poster-wall .poster-group.spread {
                grid-template-columns: repeat(2, minmax(0, 1fr));
                grid-auto-rows: 240px;

                > :nth-child(n) {
                    grid-column: span 1;
                    grid-row: auto;
                }

                > :first-child {
                    grid-row: span 2;
                }
            }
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
                        justify-self: start;
                    }

                    h1 {
                        gap: 9px;

                        &::before {
                            width: 15px;
                        }
                    }

                    .layout-switch button {
                        gap: 4px;
                        padding-inline: 7px;
                    }
                }

                .gallery-controls {
                    flex-direction: column;
                    align-items: stretch;
                    padding: 10px 12px 12px;
                    gap: 10px;

                    .categories {
                        display: grid;
                        grid-template-columns: repeat(auto-fit, minmax(min(100%, 122px), 1fr));
                        gap: 6px;

                        button {
                            justify-content: space-between;
                        }
                    }

                    .tool-search {
                        width: 100%;
                    }
                }
            }

            .poster-wall .poster-group {
                grid-template-columns: repeat(2, minmax(0, 1fr));
                grid-auto-rows: clamp(175px, 47vw, 235px);

                &.spread {
                    grid-auto-rows: clamp(175px, 47vw, 235px);

                    > :first-child {
                        grid-column: 1 / -1;
                        grid-row: auto;
                        min-height: 0;
                    }

                    grid-template-rows: clamp(340px, 100vw, 500px);
                }

                &:has(> :only-child) {
                    grid-template-columns: 1fr;
                    grid-auto-rows: 270px;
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
