<template>
    <div class="home-shell laboratory">
        <div class="home-page">
            <div class="gallery">
                <!-- 模型工具库标题、搜索与分类导航 -->
                <header class="model-bar" :inert="!!launch">
                    <h1 data-entry-receiver
                        ><span ref="modelPort" class="model-port" aria-hidden="true"><Box /></span
                        >模型工具库</h1
                    >
                    <span role="status"
                        >{{ keyword || selectedCategory ? '找到 ' : '共 '
                        }}<b>{{ visibleTools.length }}</b> 个工具</span
                    ></header
                >
                <aside class="model-sidebar" :inert="!!launch">
                    <label class="model-search"
                        ><el-icon><Search /></el-icon
                        ><input
                            v-model="keyword"
                            :disabled="!!launch"
                            type="search"
                            placeholder="搜索工具或格式"
                            aria-label="搜索工具名称、用途或文件格式"
                    /></label>
                    <h2>工具分类</h2>
                    <div class="model-filters" role="group" aria-label="工具分类">
                        <button
                            v-for="category in toolCategories"
                            :key="category.value"
                            type="button"
                            :aria-pressed="selectedCategory === category.value"
                            @click="selectedCategory = category.value"
                        >
                            <el-icon aria-hidden="true"
                                ><component :is="FILTER_ICONS[category.value] || Grid" /></el-icon
                            >{{ category.label }}<span>{{ category.count }}</span>
                        </button>
                    </div>
                </aside>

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
                        <p role="status">没有找到匹配的条目</p>
                        <button type="button" @click="filterAction.reset">清除筛选</button>
                    </div>

                    <!-- 模型工具使用正交预览缩略图 -->
                    <ModelDirectory v-else :tools="visibleTools" />
                </section>
            </div>
        </div>

        <!-- 从启动箭头到工具库标志的通电过程 -->
        <LaunchCircuit v-if="launch" v-bind="launch.circuit" @complete="launchAction.enter" />
    </div>
</template>

<script setup>
    import { ref, computed, onMounted, onBeforeUnmount } from 'vue';
    import { useRouter, loadRouteLocation } from 'vue-router';
    import {
        Box,
        Grid,
        View,
        Search,
        EditPen,
        Operation,
        MagicStick
    } from '@element-plus/icons-vue';

    import LaunchCircuit from '@/components/LaunchCircuit.vue';
    import ModelDirectory from '@/components/ModelDirectory.vue';

    import { tools, toolSection, TOOL_INSERT_MS, categoryOptions } from '@/config/tools';
    import { revealWorkspace } from '@/services/revealWorkspace';

    const FILTER_ICONS = {
        模型处理: Operation,
        模型查看: View,
        参数化建模: EditPen,
        渲染实验: MagicStick
    };
    const entries = tools.filter((tool) => toolSection(tool) === 'tools');
    const toolCategories = categoryOptions(entries, '全部工具');
    const modelPort = ref(null);
    const results = ref(null);
    const router = useRouter();
    const catalogHistory = router.options.history;
    const returnPosition = catalogHistory.state.catalogPosition;
    const launch = ref(null);
    let arrowAnimation;
    const keyword = ref(returnPosition?.keyword ?? '');
    const selectedCategory = ref(returnPosition?.category ?? '');

    const visibleTools = computed(() => {
        const query = keyword.value.trim().toLowerCase();
        return entries.filter((tool) => {
            if (selectedCategory.value && tool.category !== selectedCategory.value) return false;
            return [tool.name, tool.category, tool.description, tool.format].some((field) =>
                field?.toLowerCase().includes(query)
            );
        });
    });

    onMounted(() => {
        if (!returnPosition) return;
        const panel = results.value;
        panel.scrollTop = returnPosition.top;
        const link = panel.querySelector(`[data-tool-path="${CSS.escape(returnPosition.path)}"]`);
        if (!link) return;
        link.focus({ preventScroll: true });
        // 视口尺寸发生变化时，保证原先进入的工具仍在结果区内。
        const card = link.getBoundingClientRect();
        const area = panel.getBoundingClientRect();
        const outsidePanel = card.bottom <= area.top || card.top >= area.bottom;
        const outsideWindow = card.left < 0 || card.right > window.innerWidth;
        if (outsidePanel || outsideWindow) {
            link.scrollIntoView({ block: 'nearest', inline: 'nearest' });
        }
    });

    onBeforeUnmount(() => {
        launch.value = null;
        arrowAnimation?.cancel();
    });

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
            const slot = modelPort.value.getBoundingClientRect();
            // 快照随这条工具库历史记录保存，工具页刷新后也能按原位置返回。
            catalogHistory.replace(catalogHistory.location, {
                catalogPosition: {
                    keyword: keyword.value,
                    category: selectedCategory.value,
                    path,
                    top: results.value.scrollTop
                }
            });
            if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

            event.preventDefault();
            const arrow = link.querySelector('.tool-launch');
            const source = (arrow ?? link).getBoundingClientRect();
            const area = results.value.getBoundingClientRect();
            const header = modelPort.value.closest('header').getBoundingClientRect();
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
                    end: { x: slot.left + slot.width / 2, y: slot.top + slot.height / 2 },
                    rail: Math.min(viewport.width - 4, Math.max(start.x + 4, header.right + 10)),
                    viewport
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
                await revealWorkspace(router, pending.path, pending.circuit.end, 'tools');
            } finally {
                launch.value = null;
                arrowAnimation?.cancel();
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
            const slot = modelPort.value.getBoundingClientRect();
            return {
                x: slot.left + slot.width / 2,
                y: slot.top + slot.height / 2
            };
        },

        highlightReturn(path) {
            if (launch.value || window.matchMedia('(prefers-reduced-motion: reduce)').matches)
                return;
            const link = results.value.querySelector(`[data-tool-path="${CSS.escape(path)}"]`);
            if (!link) return;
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
    @use '@/styles/modelCatalog';
    .home-shell {
        position: relative;
        isolation: isolate;
        height: 100%;
    }

    .home-page {
        position: relative;
        height: 100%;
        overflow: hidden;
        color-scheme: light;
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
            padding: clamp(18px, 1.6vw, 24px) var(--catalog-gutter) 40px;
            scroll-padding-block: 12px;

            &::-webkit-scrollbar {
                display: none;
            }

            &:focus-visible {
                outline: 1px solid var(--ui-accent);
                outline-offset: -2px;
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
    }
</style>
