<template>
    <!-- 大厅顶栏与跨分区搜索 -->
    <div
        class="museum"
        :data-kind="sections[active].kind"
        :style="{ '--hue': sections[active].hue }"
    >
        <header class="mast">
            <ExhibitBrand
                :key="sections[active].kind"
                :kind="sections[active].kind"
                :hue="sections[active].hue"
                @ignite="hallAction.pulse(0)"
            />
            <ExhibitFrieze :kind="sections[active].kind" :pulse="pulse" @relay="hallAction.pulse" />
            <div class="search" @keydown.esc="query = ''"
                ><label
                    ><span aria-hidden="true">⌕</span
                    ><input
                        v-model.trim="query"
                        type="search"
                        placeholder="全站搜索"
                        aria-label="搜索工具、学习活动或游戏"
                /></label>
                <div v-if="query" class="matches"
                    ><RouterLink v-for="entry in matches" :key="entry.path" :to="entry.path"
                        ><span>{{ entry.name }}</span
                        ><small>{{ entry.group }} {{ entry.platform }}</small></RouterLink
                    ><p v-if="!matches.length" role="status">没有找到匹配的内容</p></div
                >
            </div>
        </header>

        <!-- 展区选择、可试玩的主展台与目录入口 -->
        <main class="exhibition">
            <!-- 接合顶栏、两翼与地景的四段转角 -->
            <ExhibitCorners :kind="sections[active].kind" :pulse="pulse" />

            <!-- 从分区卡片发出的信号抵达展品后触发模型反馈 -->
            <ExhibitSignal
                v-if="signal"
                :key="signal.id"
                :source="signal.source"
                :area="areas[active]"
                :kind="sections[active].kind"
                :hue="sections[active].hue"
                :port="hallAction.port"
                @arrived="hallAction.receive(signal.id)"
                @complete="signal = null"
            />

            <!-- 用鼠标、触摸或方向键切换主展品 -->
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
                    :style="{ '--tint': section.hue }"
                    @click="hallAction.select(i)"
                    @keydown="hallAction.navigate($event, i)"
                >
                    <img :src="section.fallback" alt="" />
                    <span class="dock-copy"
                        ><strong>{{ section.name }}</strong
                        ><small>{{ section.description }}</small></span
                    >
                    <i aria-hidden="true"></i>
                </button>
            </div>

            <!-- 两翼沿展台一直延伸到页脚，窄屏收为细轨 -->
            <ExhibitFrieze
                v-for="side in ['left', 'right']"
                :key="side"
                :kind="sections[active].kind"
                :pulse="pulse"
                :side="side"
            />

            <div class="gallery">
                <!-- 展台上方的本地时间随当前展区换肤 -->
                <DigitalClock class="exhibit-clock" :variant="sections[active].kind" />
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
                    :style="{ '--hue': section.hue }"
                >
                    <!-- 三维展品与环形灯轨 -->
                    <div class="chamber">
                        <div class="orbit-rings" aria-hidden="true"><i></i></div>
                        <div class="light-floor" aria-hidden="true"></div>
                        <div
                            :ref="(el) => (areas[i] = el)"
                            class="exhibit"
                            :aria-label="section.hint"
                        >
                            <div v-if="!ready" class="fallback"
                                ><img :src="section.fallback" :alt="section.name + '展品'"
                            /></div>
                        </div>
                        <button
                            v-if="ready"
                            class="close-view"
                            :aria-pressed="closeView[i]"
                            @click="hallAction.zoom(i)"
                        >
                            <span aria-hidden="true">⛶</span>{{ closeView[i] ? '全景' : '近看' }}
                        </button>
                    </div>
                    <!-- 聚光展台旁的实体铭牌，操作热区与模型对应 -->
                    <div class="workbench">
                        <div
                            :ref="(el) => (plaques[i] = el)"
                            class="legend"
                            :data-finish="section.kind"
                            :class="{ modeled: ready }"
                        >
                            <ExhibitTitle
                                :kind="section.kind"
                                :title="section.title"
                                :cue="benchCue"
                                @activate="hallAction.illuminate('title')"
                            />
                            <p>{{ section.hint }}</p>
                            <ExhibitEntrance
                                :to="section.path"
                                :label="section.enter"
                                :kind="section.kind"
                                :active="active === i"
                                :return-trip="active === i ? returnTrip : null"
                                :modeled="ready"
                            />
                            <div v-if="!failed" class="controls">
                                <button
                                    v-for="control in section.actions"
                                    :key="control[0]"
                                    :disabled="!ready"
                                    :aria-pressed="control[0] === 'wire' ? wireframe : undefined"
                                    @click="hallAction.activate(i, control[0])"
                                    ><span>{{ control[1] }}</span></button
                                >
                                <button :disabled="!ready" @click="hallAction.activate(i, 'reset')"
                                    ><span>视角复位</span></button
                                >
                            </div>
                        </div>
                        <ExhibitBench
                            :kind="section.kind"
                            :active="active === i"
                            :cue="benchCue"
                            :loading="!ready && !failed"
                            @project="hallAction.illuminate('projection')"
                            @use="hallAction.activate(i, $event)"
                        />
                    </div>
                </section>
            </div>

            <ExhibitFrieze footer :kind="sections[active].kind" :pulse="pulse" :show-hint="ready" />
        </main>
    </div>
</template>
<script setup>
    import { ref, computed, nextTick, onMounted, shallowRef, onBeforeUnmount } from 'vue';
    import { useRouter } from 'vue-router';

    import DigitalClock from '@/components/DigitalClock.vue';
    import ExhibitBench from '@/components/ExhibitBench.vue';
    import ExhibitBrand from '@/components/ExhibitBrand.vue';
    import ExhibitTitle from '@/components/ExhibitTitle.vue';
    import ExhibitFrieze from '@/components/ExhibitFrieze.vue';
    import ExhibitSignal from '@/components/ExhibitSignal.vue';
    import ExhibitCorners from '@/components/ExhibitCorners.vue';
    import ExhibitEntrance from '@/components/ExhibitEntrance.vue';

    import { tools, toolSection } from '@/config/tools';
    import { lessons } from '@/config/learning';

    const props = defineProps({ returnTrip: { type: Object, default: null } });
    const sections = [
        {
            kind: 'tools',
            name: '工具',
            path: '/tools',
            title: '模型工坊',
            enter: '进入工具库',
            hue: '#97ede1',
            description: '编辑模型 · 颜色量化 · 格式转换',
            hint: '给狐狸换一身颜色，拖动耳尖的坐标轴，试着捏出自己的造型。',
            fallback: '/exhibits/fox.webp',
            actions: [
                ['color', '换色'],
                ['reshape', '调整耳尖'],
                ['wire', '线框']
            ]
        },
        {
            kind: 'learn',
            name: '学习',
            path: '/learn',
            title: '像素学园',
            enter: '进入学习馆',
            hue: '#ffce86',
            description: '古诗启蒙 · 趣味数学 · 像素绘画',
            hint: '翻开字卡认一认「鸟」，再点燕子，帮它拼好像素翅膀。',
            fallback: '/exhibits/bird.webp',
            actions: [
                ['word', '翻字卡'],
                ['puzzle', '拼翅膀']
            ]
        },
        {
            kind: 'games',
            name: '游戏',
            path: '/games',
            title: '卡带街机',
            enter: '进入游戏厅',
            hue: '#d9a8ff',
            description: '武将卡牌 · 棋类对弈 · 桌游',
            hint: '拨动摇杆换一张卡带，按红键开关屏幕，选好游戏就能开局。',
            fallback: '/exhibits/arcade.webp',
            actions: [
                ['swap', '换卡带'],
                ['play', '启动游戏']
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
    const areas = [],
        plaques = [];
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
                legend: plaques[index],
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
            pulse.value = { at: performance.now(), origin };
        },
        illuminate(source) {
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
    .museum {
        display: flex;
        flex-direction: column;
        height: 100%;
        overflow: auto;
        color: #eaf4f5;
        background: radial-gradient(ellipse at 76% 18%, #15232f, transparent 64%), #0a1119;
        font-family: 'Microsoft YaHei', sans-serif;
        button,
        a {
            -webkit-tap-highlight-color: transparent;
        }
        :is(button, a):focus-visible {
            outline: 2px solid var(--hue);
            outline-offset: 3px;
        }
    }
    .mast,
    .exhibition {
        --hall-padding: 16px;
        --sill-height: clamp(48px, 7vh, 78px);
        width: min(89%, 1600px);
        margin-inline: auto;
    }
    .mast {
        flex-shrink: 0;
        height: clamp(64px, 8vh, 86px);
        display: flex;
        align-items: center;
        gap: 20px;
        border-bottom: 1px solid #abc8d530;
        position: relative;
        z-index: 5;
        .search {
            position: relative;
            width: min(228px, 39%);
            margin-left: auto;
            label {
                display: flex;
                align-items: center;
                gap: 10px;
                color: #b8cbcf;
                background: linear-gradient(
                    110deg,
                    color-mix(in srgb, var(--hue) 9%, #09111a),
                    #09111a 60%
                );
                border: 1px solid color-mix(in srgb, var(--hue) 33%, #273540);
                box-shadow: inset 2px 0 color-mix(in srgb, var(--hue) 68%, transparent);
                padding: 8px 14px;
                border-radius: 8px;
            }
            input {
                width: 100%;
                border: 0;
                background: none;
                outline: 0;
                color: #f8fbfa;
                font-family: inherit;
                font-size: 14px;
            }
            label:focus-within {
                border-color: var(--hue);
                box-shadow: 0 0 12px color-mix(in srgb, var(--hue) 16%, transparent);
            }
            input::placeholder {
                color: #aebec7;
            }
        }
        .matches {
            position: absolute;
            right: 0;
            top: calc(100% + 7px);
            width: min(325px, 86vw);
            max-height: 50vh;
            overflow: auto;
            background: #12212e;
            border: 1px solid #516676;
            box-shadow: 0 10px 36px #0007;
            border-radius: 8px;
            a,
            p {
                display: flex;
                gap: 12px;
                justify-content: space-between;
                padding: 14px;
                font-size: 14px;
            }
            a:hover,
            a:focus-visible {
                background: #263c47;
            }
            small {
                color: #b5cdd2;
                flex: none;
            }
        }
    }
    .exhibition {
        flex: 1 0 auto;
        position: relative;
        display: flex;
        flex-direction: column;
        padding: clamp(22px, 4vh, 46px) 0 var(--hall-padding);
    }
    .gallery {
        position: relative;
        isolation: isolate;
        overflow: hidden;
        border: 1px solid #7fa3b636;
        border-radius: 18px;
        .exhibit-clock {
            position: absolute;
            z-index: 3;
            left: 30.5%;
            top: clamp(12px, 2.4vh, 26px);
            width: min(19%, 34vh, 304px);
            @media (max-width: 1000px) {
                position: relative;
                inset: auto;
                width: clamp(150px, 24vw, 200px);
                margin: 9px auto 2px;
            }
        }
        background: #0b1721;
        &::before {
            content: '';
            position: absolute;
            inset: 0;
            background:
                radial-gradient(
                    ellipse at 72% 48%,
                    color-mix(in srgb, var(--hue) 20%, transparent),
                    transparent 55%
                ),
                linear-gradient(112deg, #08131b 12%, #14202a 65%, #0a131f);
        }
        .renderer {
            position: absolute;
            inset: 0;
            pointer-events: none;
            z-index: 1;
            :deep(canvas) {
                display: block;
                width: 100%;
                height: 100%;
            }
        }
    }
    .bay {
        position: relative;
        display: grid;
        grid-template-columns: 43% 57%;
        align-items: center;
        min-height: clamp(410px, 59vh, 680px);
        &::before {
            content: '';
            position: absolute;
            inset: 0 47% 0 0;
            pointer-events: none;
            --grain: color-mix(in srgb, var(--hue) 11%, transparent);
            background: radial-gradient(circle at 1px 1px, var(--grain) 1px, transparent 1.3px) 0
                0 / 16px 16px;
            mask-image: linear-gradient(120deg, #000, transparent 43%, #000 96%);
        }
        &.learn::before {
            background:
                repeating-linear-gradient(0deg, transparent 0 21px, var(--grain) 21px 22px),
                repeating-linear-gradient(90deg, transparent 0 21px, var(--grain) 21px 22px);
        }
        &.games::before {
            background: repeating-linear-gradient(
                -48deg,
                transparent 0 13px,
                var(--grain) 14px,
                transparent 15px 27px
            );
        }
    }
    .chamber {
        grid-area: 1/2;
        align-self: stretch;
        position: relative;
        min-width: 0;
        display: grid;
        align-items: stretch;
        &::before {
            content: '';
            position: absolute;
            inset: 0;
            background:
                radial-gradient(
                    ellipse at 52% 43%,
                    color-mix(in srgb, var(--hue) 13%, transparent),
                    transparent 55%
                ),
                repeating-linear-gradient(
                    90deg,
                    transparent 0 64px,
                    #99d7e30b 65px,
                    transparent 66px
                );
            mask-image: linear-gradient(90deg, transparent, #000 28%, #000 80%, transparent);
        }
        .orbit-rings {
            position: absolute;
            top: 45%;
            left: 50%;
            width: min(82%, 48vh);
            aspect-ratio: 1;
            transform: translate(-50%, -50%) rotate(-23deg);
            border-radius: 50%;
            border: 1px solid color-mix(in srgb, var(--hue) 38%, transparent);
            box-shadow:
                0 0 36px color-mix(in srgb, var(--hue) 9%, transparent),
                inset 0 0 35px color-mix(in srgb, var(--hue) 9%, transparent);
            &::before,
            &::after,
            i {
                content: '';
                position: absolute;
                border-radius: 50%;
                pointer-events: none;
            }
            &::before {
                inset: -13px;
                border: 1px dashed color-mix(in srgb, var(--hue) 25%, transparent);
            }
            &::after {
                inset: -22px;
                border: 2px solid transparent;
                border-top-color: var(--hue);
                border-bottom-color: color-mix(in srgb, var(--hue) 40%, transparent);
                clip-path: polygon(0 0, 75% 0, 65% 50%, 100% 100%, 34% 100%, 45% 50%);
            }
            i {
                inset: 6%;
                border: 1px solid #a7c3c41a;
            }
        }
        .light-floor {
            position: absolute;
            inset: 72% -8% -30%;
            opacity: 0.65;
            transform: perspective(180px) rotateX(51deg);
            background:
                repeating-linear-gradient(
                    90deg,
                    transparent 0 45px,
                    #a6e4ed27 46px,
                    transparent 47px
                ),
                repeating-linear-gradient(
                    0deg,
                    transparent 0 24px,
                    #a6e4ed27 25px,
                    transparent 26px
                );
            mask-image: radial-gradient(ellipse, #000 18%, transparent 69%);
        }
        .exhibit {
            position: relative;
            z-index: 2;
            touch-action: none;
            margin: 3% 3% 4%;
            cursor: grab;
            &.can-activate {
                cursor: pointer;
            }
            &:active,
            &.is-dragging {
                cursor: grabbing;
            }
        }
        .close-view {
            position: absolute;
            z-index: 3;
            right: 18px;
            top: 18px;
            display: flex;
            align-items: center;
            gap: 7px;
            border: 1px solid #61768270;
            background: #0d1c27d9;
            border-radius: 20px;
            color: #dce8e9;
            padding: 7px 13px;
            cursor: pointer;
            font: inherit;
            font-size: 13px;
            &:hover,
            &[aria-pressed='true'] {
                color: var(--hue);
                border-color: var(--hue);
            }
        }
        .fallback {
            position: absolute;
            inset: 0;
            display: grid;
            place-items: center;
            img {
                width: 100%;
                height: 100%;
                object-fit: contain;
            }
        }
    }
    .learn .chamber .orbit-rings {
        border-radius: 3%;
        transform: translate(-50%, -50%) rotate(-8deg) scale(0.85);
        &::before,
        &::after,
        i {
            border-radius: 3%;
        }
        &::before {
            border-style: dashed;
            border-width: 2px;
        }
    }
    .games .chamber .orbit-rings {
        border-radius: 28% 28% 8% 8%;
        transform: translate(-50%, -50%) skewY(-4deg) scale(0.93);
        box-shadow:
            0 0 18px #d793ff26,
            inset 0 0 24px #b97cff1a;
        &::before,
        &::after,
        i {
            border-radius: inherit;
        }
        &::before {
            border-style: solid;
            border-color: #e6aafc5c;
        }
    }
    .workbench {
        grid-area: 1/1;
        margin-left: clamp(20px, 4vw, 70px);
        padding: 22px 0;
        min-width: 0;
    }
    .legend {
        z-index: 2;
        position: relative;
        padding: 22px 8px;
        min-width: 0;
        h2 {
            width: fit-content;
            max-width: 100%;
            font:
                900 clamp(40px, 4.6vw, 78px)/1.28 'Microsoft YaHei',
                sans-serif;
            letter-spacing: 0;
            margin: 0;
        }
        p {
            max-width: 31em;
            color: #c1d2d6;
            font-size: clamp(14px, 1.16vw, 18px);
            line-height: 1.7;
            margin: 12px 0 26px;
        }
        .controls {
            display: flex;
            flex-wrap: wrap;
            gap: 8px;
            margin-top: 20px;
            button {
                border: 0;
                border-radius: 5px;
                background: #21333e;
                color: #dce7e8;
                font:
                    600 14px/1.5 'Microsoft YaHei',
                    sans-serif;
                min-height: 38px;
                padding: 7px 13px;
                flex: none;
                white-space: nowrap;
                cursor: pointer;
            }
        }
        &.modeled {
            h2,
            p {
                color: transparent;
                background: transparent;
            }
            .controls button {
                background: transparent;
                color: #f2f6f5;
                span {
                    display: inline-block;
                    transform: translate(-1px, -2px);
                }
                &:active span {
                    transform: translateY(0);
                }
            }
        }
    }
    .dock {
        order: 1;
        touch-action: pan-y;
        display: grid;
        grid-template-columns: repeat(3, minmax(0, 1fr));
        gap: 14px;
        margin: clamp(16px, 2.6vh, 28px) 0 12px;
        button {
            position: relative;
            overflow: hidden;
            display: flex;
            align-items: center;
            gap: 14px;
            text-align: left;
            color: #e4eeec;
            border: 1px solid #304450;
            border-radius: 10px;
            background: #101d27;
            min-height: 88px;
            padding: 0 18px 0 0;
            cursor: pointer;
            font-family: inherit;
            img {
                width: clamp(60px, 7vw, 108px);
                height: 88px;
                object-fit: contain;
                padding: 5px 1px 3px 8px;
            }
            .dock-copy {
                flex: 1;
                min-width: 0;
            }
            strong,
            small {
                display: block;
            }
            strong {
                font-size: clamp(17px, 1.55vw, 24px);
                margin-bottom: 4px;
            }
            small {
                color: #aebfc7;
                font-size: 12px;
            }
            i {
                width: 8px;
                height: 8px;
                border-radius: 50%;
                border: 1px solid #768997;
            }
            &:hover,
            &[aria-selected='true'] {
                border-color: color-mix(in srgb, var(--tint) 72%, #243341);
                background: linear-gradient(
                    115deg,
                    color-mix(in srgb, var(--tint) 13%, #101b26),
                    #0f1a24
                );
            }
            &[aria-selected='true'] i {
                background: var(--tint);
                box-shadow: 0 0 11px var(--tint);
            }
        }
    }
    @media (prefers-reduced-motion: no-preference) {
        .bay .orbit-rings::after {
            animation: orbit-arrive 1s cubic-bezier(0.16, 1, 0.3, 1) both;
        }
        .bay .light-floor {
            animation: floor-on 0.7s ease-out both;
        }
        .dock button {
            transition:
                transform 0.18s ease,
                border-color 0.18s ease;
            &:hover {
                transform: translateY(-3px);
            }
            &:active {
                transform: translateY(1px);
            }
        }
        @keyframes orbit-arrive {
            from {
                transform: rotate(-68deg);
                opacity: 0.15;
            }
            to {
                transform: rotate(0);
                opacity: 1;
            }
        }
        @keyframes floor-on {
            from {
                opacity: 0;
            }
            to {
                opacity: 0.65;
            }
        }
    }
    @media (max-width: 760px) {
        .mast,
        .exhibition {
            width: 94%;
        }
        .mast {
            height: 84px;
            box-sizing: border-box;
            padding-bottom: 27px;
            gap: 10px;
        }
        .exhibition {
            display: flex;
            flex-direction: column;
            --hall-padding: 12px;
            --sill-height: 42px;
            padding: 12px 0 var(--hall-padding);
        }
        .dock {
            order: -1;
            gap: 6px;
            margin: 0 0 10px;
            button {
                min-height: 46px;
                gap: 4px;
                padding: 0 8px 0 0;
                border-radius: 7px;
                img {
                    width: 35%;
                    height: 46px;
                }
                strong {
                    font-size: 16px;
                    margin: 0;
                }
                small,
                i {
                    display: none;
                }
            }
        }
        .bay {
            grid-template-columns: minmax(0, 1fr);
            grid-template-rows: clamp(210px, 35svh, 345px) auto;
            min-height: 0;
        }
        .chamber {
            grid-area: 1/1;
            .exhibit {
                margin: 4px 12px 0;
            }
            .orbit-rings {
                width: min(55%, 25vh);
            }
            .close-view {
                top: 10px;
                right: 10px;
            }
        }
        .workbench {
            grid-area: 2/1;
            margin: 0 16px;
            padding: 0 0 18px;
        }
        .legend {
            padding: 12px 4px 21px;
            h2 {
                font-size: clamp(32px, 6vw, 45px);
            }
            p {
                margin: 3px 0 12px;
                font-size: 14px;
            }
            .controls {
                margin-top: 10px;
                gap: 6px;
                button {
                    min-height: 32px;
                }
            }
        }
    }
</style>
