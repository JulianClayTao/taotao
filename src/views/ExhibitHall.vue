<template>
    <!-- 品牌与全站搜索 -->
    <div
        class="museum"
        :class="{ effects }"
        :data-kind="current.kind"
        :style="{ '--hue': current.hue }"
    >
        <header class="mast">
            <ExhibitBrand
                :key="current.kind"
                :kind="current.kind"
                :hue="current.hue"
                @ignite="hallAction.pulse(0)"
            />
            <component
                :is="effects.frieze"
                v-if="effects"
                :kind="current.kind"
                :pulse="pulse"
                @relay="hallAction.pulse"
            />
            <div class="search" role="search" @keydown.esc="query = ''">
                <label>
                    <Search aria-hidden="true" />
                    <input
                        v-model.trim="query"
                        type="search"
                        placeholder="全站搜索"
                        aria-label="搜索工具、课程或游戏"
                        @keydown.enter="hallAction.openFirst"
                    />
                    <span v-if="!query" class="search-hint" aria-hidden="true"
                        >搜索工具、课程或游戏</span
                    >
                </label>
                <div v-if="query" class="matches">
                    <RouterLink v-for="entry in matches" :key="entry.path" :to="entry.path">
                        <span>{{ entry.name }}</span>
                        <small>{{ entry.group }} {{ entry.platform }}</small>
                    </RouterLink>
                    <p v-if="!matches.length" role="status">没有找到匹配的内容</p>
                </div>
            </div>

            <!-- 展厅特效按需启用，时间独立于三维场景刷新 -->
            <button
                class="effects-switch"
                type="button"
                :aria-pressed="!!effects"
                :disabled="loadingEffects"
                title="展厅特效"
                aria-label="展厅特效"
                @click="hallAction.toggleEffects"
            >
                <MagicStick aria-hidden="true" /><span>展厅特效</span><i aria-hidden="true"></i>
            </button>
            <DigitalClock class="exhibit-clock" variant="catalog" />
        </header>

        <div class="exhibition">
            <!-- 四周装饰按需挂载，换展反馈保持独立 -->
            <template v-if="effects">
                <component :is="effects.corners" :kind="current.kind" :pulse="pulse" />
                <component
                    :is="effects.frieze"
                    v-for="side in ['left', 'right']"
                    :key="side"
                    :kind="current.kind"
                    :pulse="pulse"
                    :side="side"
                />
                <component :is="effects.frieze" footer :kind="current.kind" :pulse="pulse" />
            </template>
            <ExhibitSignal
                v-if="signal"
                :key="signal.id"
                :source="signal.source"
                :area="areas[active]"
                :kind="current.kind"
                :hue="current.hue"
                :port="hallAction.port"
                @arrived="hallAction.receive(signal.id)"
                @complete="signal = null"
            />

            <!-- 展区切换，窄屏移到展品上方 -->
            <div
                class="dock"
                role="tablist"
                aria-label="选择展区"
                @pointerdown="hallAction.swipeStart"
                @pointerup="hallAction.swipeEnd"
                @pointercancel="swipe = null"
                @click.capture="hallAction.skipSwipeClick"
            >
                <button
                    v-for="(section, i) in sections"
                    :key="section.kind"
                    :id="'pick-' + section.kind"
                    role="tab"
                    :aria-selected="active === i"
                    :aria-controls="'hall-' + section.kind"
                    :tabindex="active === i ? 0 : -1"
                    :class="section.kind"
                    @click="hallAction.select(i)"
                    @keydown="hallAction.navigate($event, i)"
                >
                    <img :src="section.fallback" alt="" draggable="false" />
                    <span class="dock-copy"
                        ><strong>{{ section.name }}</strong
                        ><small>{{ section.description }}</small></span
                    >
                    <i aria-hidden="true"><Check v-if="active === i" /><ArrowRight v-else /></i>
                </button>
            </div>

            <!-- 三个展区共用右侧画布，左侧为可选取的原生文字和链接 -->
            <div class="gallery">
                <div ref="stage" class="renderer" aria-hidden="true"></div>
                <section
                    v-for="(section, i) in sections"
                    :key="section.path"
                    v-show="active === i"
                    :id="'hall-' + section.kind"
                    role="tabpanel"
                    :aria-labelledby="'pick-' + section.kind"
                    class="bay"
                    :class="section.kind"
                    @click.capture="hallAction.accent"
                >
                    <div class="legend">
                        <div class="eyebrow">
                            <component :is="section.icon" aria-hidden="true" />
                            {{ section.category }}<i aria-hidden="true"></i>{{ counts[i] }}
                            {{ section.unit }}
                        </div>
                        <ExhibitTitle
                            :kind="section.kind"
                            :title="section.title"
                            :cue="benchCue"
                            @activate="hallAction.illuminate('title')"
                        />
                        <p>{{ failed ? section.description : section.hint }}</p>
                        <ExhibitEntrance
                            :to="section.path"
                            :label="section.enter"
                            :kind="section.kind"
                            :active="active === i"
                            :return-trip="active === i ? returnTrip : null"
                        />

                        <!-- 直达当前目录中的常用项目 -->
                        <nav :aria-label="section.name + '快捷入口'">
                            <RouterLink
                                v-for="[label, path] in section.shortcuts"
                                :key="path"
                                :to="path"
                                >{{ label }}</RouterLink
                            >
                        </nav>
                    </div>

                    <!-- 拖拽展品、静态后备图与视角控制 -->
                    <div class="chamber">
                        <div class="scenery" aria-hidden="true"> <i></i><i></i><i></i> </div>
                        <div
                            :ref="(el) => (areas[i] = el)"
                            class="exhibit"
                            :class="{ interactive: ready }"
                            :aria-label="ready ? section.hint : undefined"
                        >
                            <img
                                v-if="!ready"
                                class="fallback"
                                :src="section.fallback"
                                :alt="section.name + '展品'"
                            />
                        </div>
                        <div v-if="ready" class="gestures">
                            <span class="mouse"
                                ><Mouse aria-hidden="true" />左键平移 · 右键旋转</span
                            >
                            <span class="touch"
                                ><Pointer aria-hidden="true" />单指旋转 · 双指平移</span
                            >
                        </div>
                    </div>

                    <!-- 材质、种花或灯光试验与当前展品的操作 -->
                    <div v-if="!failed" class="workbench">
                        <ExhibitBench
                            :kind="section.kind"
                            :active="active === i"
                            :cue="benchCue"
                            :paint="effects?.paintBench"
                            :loading="!ready"
                            @project="hallAction.illuminate('projection')"
                            @use="hallAction.activate(i, $event)"
                        />
                        <div class="controls" role="group" aria-label="展品操作">
                            <button
                                v-for="[action, label, icon] in section.actions"
                                :key="action"
                                :disabled="!ready"
                                :aria-pressed="action === 'wire' ? wireframe : undefined"
                                @click="hallAction.activate(i, action)"
                            >
                                <component :is="icon" aria-hidden="true" />{{ label }}
                            </button>
                            <button
                                class="zoom"
                                :disabled="!ready"
                                :aria-pressed="closeView[i]"
                                @click="hallAction.zoom(i)"
                            >
                                <ZoomOut v-if="closeView[i]" aria-hidden="true" /><ZoomIn
                                    v-else
                                    aria-hidden="true"
                                />{{ closeView[i] ? '全景' : '近看' }}
                            </button>
                            <button
                                :disabled="!ready"
                                aria-label="视角复位"
                                title="视角复位"
                                @click="hallAction.activate(i, 'reset')"
                                ><RefreshLeft aria-hidden="true" />复位</button
                            >
                        </div>
                    </div>
                </section>
            </div>
        </div>
    </div>
</template>

<script setup>
    import { ref, computed, nextTick, onMounted, shallowRef, onBeforeUnmount } from 'vue';
    import { useRouter } from 'vue-router';
    import { ElMessage } from 'element-plus';
    import {
        Box,
        Grid,
        Brush,
        Check,
        Mouse,
        Search,
        Switch,
        ZoomIn,
        EditPen,
        Pointer,
        Reading,
        ZoomOut,
        VideoPlay,
        ArrowRight,
        Connection,
        MagicStick,
        RefreshLeft
    } from '@element-plus/icons-vue';

    import DigitalClock from '@/components/DigitalClock.vue';
    import ExhibitBench from '@/components/ExhibitBench.vue';
    import ExhibitBrand from '@/components/ExhibitBrand.vue';
    import ExhibitTitle from '@/components/ExhibitTitle.vue';
    import ExhibitSignal from '@/components/ExhibitSignal.vue';
    import ExhibitEntrance from '@/components/ExhibitEntrance.vue';

    import { tools, toolSection } from '@/config/tools';
    import { lessons } from '@/config/learning';
    import tableArt from '@/assets/boardgames/table.webp';

    const props = defineProps({ returnTrip: { type: Object, default: null } });
    const sections = [
        {
            kind: 'tools',
            name: '工具',
            path: '/tools',
            title: '模型工坊',
            enter: '进入工具库',
            hue: '#97ede1',
            category: '3D 创作',
            unit: '款工具',
            icon: Box,
            description: '模型编辑 · 调色 · 格式转换',
            shortcuts: [
                ['模型编辑', '/model-editor/webgl'],
                ['颜色量化', '/color-quantization'],
                ['3MF 查看', '/3mf-viewer']
            ],
            hint: '给小狐狸换上喜欢的颜色。\n拖动耳尖的坐标轴，捏出新造型。',
            fallback: '/exhibits/fox.webp',
            actions: [
                ['color', '换色', Brush],
                ['reshape', '调整耳尖', EditPen],
                ['wire', '线框', Connection]
            ]
        },

        {
            kind: 'learn',
            name: '学习',
            path: '/learn',
            title: '绘本学园',
            enter: '进入学习馆',
            hue: '#ffbf52',
            category: '趣味学习',
            unit: '门课程',
            icon: Reading,
            description: '编程启蒙 · 趣味数学 · 绘画',
            shortcuts: [
                ['小兔编程', '/learn/coding'],
                ['数学启蒙', '/learn/numbers'],
                ['自由绘画', '/learn/painting']
            ],
            hint: '翻开字卡，认一认「鸟」。\n再点点蓝鸟，帮它拼好翅膀。',
            fallback: '/exhibits/bird.webp',
            actions: [
                ['word', '翻字卡', Reading],
                ['puzzle', '拼翅膀', Grid]
            ]
        },

        {
            kind: 'games',
            name: '游戏',
            path: '/games',
            title: '桌游馆',
            enter: '进入桌游馆',
            hue: '#d9a8ff',
            category: '益智对战',
            unit: '款游戏',
            icon: Grid,
            description: '武将卡牌 · 棋类对弈 · 桌游',
            shortcuts: [
                ['武将卡牌', '/games/kingdoms'],
                ['中国象棋', '/games/xiangqi'],
                ['五子棋', '/games/gomoku']
            ],
            hint: '点骰子换游戏，点棋子调灯光。\n选好喜欢的游戏，来一局吧！',
            fallback: tableArt,
            actions: [
                ['swap', '换游戏', Switch],
                ['play', '启动游戏', VideoPlay]
            ]
        }
    ];
    const entries = [
        ...tools.map((tool) => ({
            ...tool,
            group: toolSection(tool) === 'games' ? '游戏' : '工具'
        })),
        ...lessons.map((lesson) => ({ ...lesson, group: '学习' }))
    ];
    const areas = [];
    const counts = sections.map(
        (section) => entries.filter((entry) => entry.group === section.name).length
    );
    const effects = shallowRef(null);
    const loadingEffects = ref(false);
    const active = ref(
            Math.max(
                0,
                sections.findIndex((section) => section.kind === props.returnTrip?.kind)
            )
        ),
        pulse = shallowRef(null),
        benchCue = shallowRef(null),
        signal = shallowRef(null),
        wireframe = ref(false),
        closeView = ref(sections.map(() => false)),
        stage = ref(null),
        query = ref(''),
        ready = ref(false),
        failed = ref(false);
    const router = useRouter();
    let selectionId = 0;
    let swipe = null,
        swiped = false;
    let hall,
        disposed = false;

    const current = computed(() => sections[active.value]);
    const matches = computed(() => {
        const term = query.value.toLowerCase();
        return entries.filter((item) =>
            [
                item.name,
                item.group,
                item.category,
                item.description,
                item.keywords,
                item.platform,
                item.format
            ].some((field) => field?.toLowerCase().includes(term))
        );
    });

    onMounted(async () => {
        try {
            const { createHall } = await import('@/services/hall/createHall');
            if (disposed) return;
            const games = entries.filter((item) => item.group === '游戏');
            games.sort(
                (a, b) =>
                    Number(b.path === '/games/kingdoms') - Number(a.path === '/games/kingdoms')
            );
            const exhibits = sections.map((section, index) => ({
                area: areas[index],
                hue: section.hue
            }));
            hall = createHall(stage.value, exhibits, games, hallAction.fallback);
            hall.present(active.value);
            ready.value = true;
        } catch (error) {
            console.warn('展馆切换到静态入口', error);
            hallAction.fallback();
        }
    });
    onBeforeUnmount(() => {
        disposed = true;
        hall?.dispose();
    });

    const hallAction = {
        async toggleEffects() {
            if (effects.value) {
                effects.value = null;
                pulse.value = null;
                benchCue.value = null;
                return;
            }
            loadingEffects.value = true;
            try {
                // 顶栏、侧轨和页脚必须同时就位，转角才能量取连接点。
                const [frieze, corners, art] = await Promise.all([
                    import('@/components/ExhibitFrieze.vue'),
                    import('@/components/ExhibitCorners.vue'),
                    import('@/services/hall/benchArt')
                ]);
                if (!disposed) {
                    effects.value = {
                        frieze: frieze.default,
                        corners: corners.default,
                        paintBench: art.paintBench
                    };
                }
            } catch (error) {
                console.warn('展厅特效加载失败', error);
                if (!disposed) ElMessage.warning('未能加载展厅特效，请稍后重试');
            } finally {
                loadingEffects.value = false;
            }
        },

        openFirst(event) {
            if (event.isComposing || !query.value) return;
            const first = matches.value[0];
            if (first) router.push(first.path);
        },

        async select(index) {
            const id = ++selectionId;
            hallAction.pulse();
            const changed = active.value !== index;
            if (changed) benchCue.value = null;
            signal.value = null;
            active.value = index;
            await nextTick();
            if (disposed || selectionId !== id) return;
            if (changed) hall?.present(index);
            const source = document.getElementById('pick-' + sections[index].kind);
            signal.value = { id, source };
        },

        port() {
            return hall?.signalPort(active.value);
        },

        accent(event) {
            if (event.target.closest('button:enabled, .exhibit.can-activate')) hallAction.pulse();
        },

        pulse(origin = null) {
            if (!effects.value) return;
            pulse.value = { at: performance.now(), origin };
        },

        illuminate(source) {
            if (!effects.value) hall?.receive(active.value);
            benchCue.value = { kind: sections[active.value].kind, source, at: performance.now() };
        },

        receive(id) {
            if (id === selectionId) hall?.receive(active.value);
        },

        swipeStart(event) {
            swiped = false;
            swipe =
                event.isPrimary && event.pointerType === 'touch'
                    ? { id: event.pointerId, x: event.clientX, y: event.clientY }
                    : null;
        },

        swipeEnd(event) {
            if (swipe?.id !== event.pointerId) return;
            const dx = event.clientX - swipe.x,
                dy = event.clientY - swipe.y;
            swipe = null;
            if (Math.abs(dx) < 42 || Math.abs(dx) < Math.abs(dy) * 1.5) return;
            swiped = true;
            hallAction.select((active.value + sections.length - Math.sign(dx)) % sections.length);
        },

        skipSwipeClick(event) {
            if (!swiped || !event.detail) return;
            swiped = false;
            event.preventDefault();
            event.stopPropagation();
        },

        navigate(event, index) {
            const last = sections.length - 1;
            const destinations = {
                ArrowLeft: (index + last) % sections.length,
                ArrowRight: (index + 1) % sections.length,
                Home: 0,
                End: last
            };
            if (!Object.hasOwn(destinations, event.key)) return;
            event.preventDefault();
            const next = destinations[event.key];
            hallAction.select(next);
            document.getElementById('pick-' + sections[next].kind)?.focus();
        },

        zoom(index) {
            closeView.value[index] = !closeView.value[index];
            hall?.zoom(index, closeView.value[index]);
        },

        fallback() {
            hall?.dispose();
            hall = null;
            failed.value = true;
            ready.value = false;
        },

        activate(index, action) {
            if (!hall) return;
            if (action === 'play') {
                const path = hall.selectedGame();
                if (path) router.push(path);
                return;
            }
            if (action === 'reset') closeView.value[index] = false;
            if (action === 'wire') wireframe.value = !wireframe.value;
            if (action === 'bloom') {
                hall.receive(index);
                return;
            }
            hall.act(index, action);
        }
    };
</script>
<style scoped lang="scss">
    @use '@/styles/hallLayout';
</style>
