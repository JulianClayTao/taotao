<template>
    <LessonFrame title="学习馆" directory>
        <!-- 搜索固定在书架上方 -->
        <template #settings>
            <label class="lesson-search">
                <el-icon aria-hidden="true"><Search /></el-icon>
                <input
                    v-model="keyword"
                    type="search"
                    placeholder="搜索课程"
                    aria-label="搜索学习活动"
                    @input="results.scrollTop = 0"
                />
            </label>
        </template>

        <template #default>
            <section ref="results" class="lesson-results" tabindex="0" aria-label="学习活动">
                <!-- 同一份今日练习可以多次返回，搜索时让出空间 -->
                <StudyDesk v-if="!keyword.trim()" />
                <YearShelf v-if="!keyword.trim()" @open="catalogAction.open" />
                <div class="chapter">
                    <h2>{{ keyword.trim() ? '搜索结果' : '探索课程' }}</h2>
                    <span v-if="!keyword.trim()" aria-live="polite"
                        >{{ visibleLessons.length }} 门</span
                    >
                    <button
                        v-if="showPassport"
                        class="passport-entry"
                        aria-haspopup="dialog"
                        @click="passport = true"
                        ><el-icon><Compass /></el-icon>探险家护照 <b>· 收藏图鉴</b></button
                    >
                    <button v-if="keyword.trim()" @click="keyword = ''">全部课程</button>
                </div>

                <!-- 需要搜索具体课题时再加载教材，首屏保留原有书架 -->
                <TopicResults
                    v-if="keyword.trim()"
                    :keyword="keyword"
                    :saved="saved"
                    :has-courses="showPassport || !!visibleLessons.length"
                    @open="catalogAction.open"
                    @ready="catalogAction.restore"
                    @search="keyword = $event"
                />
                <h3 v-if="keyword.trim() && visibleLessons.length" class="related"
                    >相关课程 · {{ visibleLessons.length }} 门</h3
                >
                <div v-if="visibleLessons.length" class="books shelf">
                    <RouterLink
                        v-for="lesson in visibleLessons"
                        :key="lesson.id"
                        :data-lesson="lesson.id"
                        :to="lesson.path"
                        class="book"
                        :style="{
                            '--tint': lesson.artwork.tint,
                            '--ink': lesson.artwork.ink
                        }"
                        @click.capture="catalogAction.open($event, lesson.path)"
                    >
                        <div class="art" aria-hidden="true">
                            <img v-if="lesson.artwork.cover" :src="lesson.artwork.cover" alt="" />
                            <LessonToy v-else :index="lesson.artwork.toy" />
                        </div>
                        <div class="copy">
                            <h3>{{ lesson.name }}</h3>
                            <span class="focus">{{ lesson.focus }}</span>
                        </div>
                        <small v-if="lesson.platform" class="platform">{{ lesson.platform }}</small>
                        <span class="entry" data-entry-point aria-hidden="true"
                            ><el-icon><Right /></el-icon
                        ></span>
                    </RouterLink>
                </div>
            </section>
        </template>
    </LessonFrame>
    <!-- 打开护照时才加载六馆收藏 -->
    <ExplorerBook v-if="passport" @close="passport = false" />
</template>
<script setup>
    import { ref, computed, onMounted, defineAsyncComponent } from 'vue';
    import { useRouter } from 'vue-router';
    import { Right, Search, Compass } from '@element-plus/icons-vue';

    import LessonToy from '@/components/learning/LessonToy.vue';
    import StudyDesk from '@/components/learning/StudyDesk.vue';
    import LessonFrame from '@/components/learning/LessonFrame.vue';
    import YearShelf from '@/components/learning/curriculum/YearShelf.vue';

    import { lessons } from '@/config/learning';
    import { useEntryPassage } from '@/hooks/useEntryPassage';
    import { paths } from '@/config/curriculum/paths';

    const ExplorerBook = defineAsyncComponent(
        () => import('@/components/learning/explore/ExplorerBook.vue')
    );
    const passport = ref(false);
    const TopicResults = defineAsyncComponent(
        () => import('@/components/learning/curriculum/TopicResults.vue')
    );
    const router = useRouter();
    const history = router.options.history;
    const saved = history.state.learnPosition;
    const keyword = ref(saved?.keyword ?? '');
    const results = ref(null);
    const entryAction = useEntryPassage();

    const showPassport = computed(() =>
        ['探险家护照', '收藏图鉴', '我的展柜'].some((label) => label.includes(keyword.value.trim()))
    );
    const visibleLessons = computed(() => {
        const query = keyword.value.trim().toLowerCase();
        if (!query) return lessons.filter((lesson) => !paths.some((item) => item.id === lesson.id));
        return lessons.filter((lesson) =>
            [lesson.name, lesson.description, lesson.keywords, lesson.platform, lesson.focus]
                .join(' ')
                .toLowerCase()
                .includes(query)
        );
    });

    onMounted(() => {
        if (!keyword.value.trim()) catalogAction.restore();
    });

    const catalogAction = {
        restore() {
            if (!saved || saved.keyword !== keyword.value) return;
            results.value.scrollTop = saved.top;
            const links = results.value.querySelectorAll('.book,.subject,.subject-link,.topic');
            const link = Array.from(links).find((item) => item.getAttribute('href') === saved.path);
            link?.focus({ preventScroll: true });
        },
        open(event, path, filters) {
            if (event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey)
                return;
            history.replace(history.location, {
                ...history.state,
                learnPosition: {
                    ...filters,
                    path,
                    top: results.value.scrollTop,
                    keyword: keyword.value
                }
            });
            entryAction.open(event, path, 'learn');
        }
    };
</script>
<style scoped lang="scss">
    .lesson-search {
        display: flex;
        align-items: center;
        gap: 10px;
        border: 1px solid #d2e5dd;
        background: #ffffffef;
        border-radius: var(--control-radius);
        padding: 0 17px;
        color: #426b69;
        font-size: 20px;
        &:focus-within {
            outline: 3px solid #3a937948;
            border-color: #368d7b;
        }
        input {
            width: 100%;
            min-width: 0;
            color: #183f44;
            background: transparent;
            outline: 0;
            border: 0;
            line-height: 1.3;
            font-family: inherit;
            font-size: 16px;
            height: 44px;
            &::placeholder {
                color: #627d7c;
            }
        }
        @media (max-width: 620px), (max-height: 500px) {
            padding: 0 10px;
            gap: 5px;
            input {
                font-size: 14px;
                height: 36px;
            }
        }
    }
    .lesson-results {
        min-height: 0;
        overflow: auto;
        padding: 4px var(--catalog-gutter) 13px;
        margin-inline: calc(-1 * var(--catalog-gutter));
        scroll-padding-block: 10px;
        scrollbar-width: thin;
        scrollbar-color: #bad4c9 transparent;
        &:focus-visible {
            outline: 2px solid #8db9ad;
            outline-offset: -3px;
        }
        .chapter {
            .passport-entry {
                display: inline-flex;
                align-items: center;
                gap: 5px;
                padding: 8px 12px;
                color: #7a4716;
                border: 1px solid #eed18c;
                background: linear-gradient(145deg, #fff7da, #ffeaa7);
                font-size: 15px;
                font-weight: 800;
                border-radius: 10px;
                box-shadow: 0 2px 0 #e4c993;
                white-space: nowrap;
                .el-icon {
                    font-size: 20px;
                }
                &:hover {
                    background: #ffdf88;
                }
                @media (max-width: 650px) {
                    font-size: 13px;
                    padding: 6px 7px;
                    b {
                        display: none;
                    }
                }
            }
            display: flex;
            align-items: center;
            gap: 10px;
            margin: clamp(12px, 2.2vh, 26px) 0 clamp(10px, 1.6vh, 20px);
            h2 {
                font-size: clamp(20px, 1.65vw, 26px);
                line-height: 1.25;
            }
            span {
                color: #396962;
                background: #dfefe6;
                padding: 4px 10px;
                border-radius: 7px;
                font-size: 14px;
                font-weight: 700;
            }
            &:first-child {
                margin-top: 0;
            }
            button {
                margin-left: auto;
            }
        }
        .related {
            margin-bottom: 12px;
        }
        .chapter {
            button {
                min-height: 38px;
                padding: 8px 17px;
                border-radius: var(--control-radius);
                color: white;
                background: var(--accent);
                border: 0;
                font-size: 14px;
                font-weight: bold;
                cursor: pointer;
                &:hover {
                    background: #095948;
                }
            }
        }
    }
    .books {
        display: grid;
        grid-template-columns: repeat(5, minmax(0, 1fr));
        gap: clamp(14px, 1.6vw, 24px);
        align-content: start;
        .book {
            display: grid;
            grid-template-columns: minmax(0, 1fr) auto;
            grid-template-rows: auto 1fr;
            gap: 13px 6px;
            padding: 9px 9px 15px;
            position: relative;
            min-width: 0;
            align-items: center;
            background: #fff;
            border-radius: var(--curve);
            box-shadow:
                0 3px 0 #214f4410,
                0 7px 18px #334e3d09;
            color: var(--ink);
            border: 1px solid #244a3b0e;
            .art {
                display: grid;
                place-items: center;
                grid-column: span 2;
                height: clamp(106px, 15vh, 210px);
                border-radius: 11px;
                background:
                    radial-gradient(ellipse at 50% 85%, #ffffffb8, transparent 65%), var(--tint);
                position: relative;
                isolation: isolate;
                &::before,
                &::after {
                    content: '';
                    position: absolute;
                    border-radius: 50%;
                    background: #fff8;
                    width: 7px;
                    height: 7px;
                }
                &::before {
                    left: 11%;
                    top: 21%;
                    box-shadow: 9px 12px #fff6;
                }
                &::after {
                    right: 10%;
                    bottom: 22%;
                    width: 11px;
                    height: 11px;
                }
                img,
                svg {
                    object-fit: contain;
                    width: 88%;
                    height: 86%;
                    position: absolute;
                    filter: drop-shadow(0 4px 4px #513e2414);
                }
            }
            .copy {
                min-width: 0;
                padding-left: 8px;
                h3 {
                    margin-bottom: 5px;
                    color: #213f46;
                    font-size: clamp(19px, 1.65vw, 25px);
                    line-height: 1.3;
                    font-weight: 800;
                }
                .focus {
                    font-size: clamp(13px, 1vw, 16px);
                    font-weight: 700;
                    line-height: 1.4;
                }
            }
            .entry {
                display: grid;
                place-items: center;
                border-radius: 50%;
                width: 38px;
                aspect-ratio: 1;
                color: var(--ink);
                font-size: 21px;
                background: var(--tint);
                justify-self: end;
                margin-right: 6px;
            }
            .platform {
                position: absolute;
                top: 15px;
                left: 15px;
                padding: 4px 10px;
                background: #fff6d8;
                color: #753910;
                font: bold 13px/1.35 sans-serif;
                border-radius: 7px;
                white-space: nowrap;
                border: 1px solid #efc27a;
            }
            &:is(:hover, :focus-visible) {
                outline: 2px solid color-mix(in srgb, var(--ink) 60%, white);
                outline-offset: 1px;
                .entry {
                    color: white;
                    background: var(--ink);
                }
            }
            @media (prefers-reduced-motion: no-preference) {
                transition:
                    box-shadow 0.22s ease,
                    transform 0.22s ease;
                .art :is(svg, img) {
                    transition: transform 0.3s cubic-bezier(0.25, 0.95, 0.5, 1.45);
                }
                &:is(:hover, :focus-visible) {
                    transform: translateY(-3px);
                    box-shadow: 0 10px 24px #2844391c;
                    .art :is(svg, img) {
                        transform: translateY(-3%) rotate(-5deg) scale(1.04);
                    }
                }
                &:active {
                    transform: scale(0.986);
                }
            }
        }
        @media (min-width: 1200px) and (max-height: 930px) {
            gap: 14px 18px;
            .book {
                gap: 9px 3px;
                padding: 8px 8px 12px;
                .copy h3 {
                    font-size: 20px;
                    margin-bottom: 3px;
                }
                .art {
                    height: clamp(86px, 35vh - 165px, 15vh);
                }
            }
        }
        @media (max-width: 1199px) {
            grid-template-columns: repeat(4, minmax(0, 1fr));
        }
        @media (max-width: 930px) {
            grid-template-columns: repeat(3, minmax(0, 1fr));
        }
        @media (max-width: 690px) {
            grid-template-columns: repeat(2, minmax(0, 1fr));
            gap: 12px;
            .book {
                gap: 10px 1px;
                padding: 6px 6px 11px;
                .art {
                    height: clamp(102px, 30vw, 154px);
                    border-radius: 9px;
                }
                .copy {
                    padding-left: 4px;
                    h3 {
                        font-size: clamp(16px, 4.4vw, 21px);
                    }
                    .focus {
                        font-size: 12px;
                    }
                }
                .entry {
                    margin-right: 2px;
                    width: 25px;
                    font-size: 16px;
                }
                .platform {
                    top: 9px;
                    left: 9px;
                    padding: 2px 6px;
                    font-size: 11px;
                }
            }
        }
        @media (max-width: 385px) {
            .book {
                grid-template-columns: minmax(0, 1fr);
                .art {
                    grid-column: 1;
                }
                .entry {
                    position: absolute;
                    right: 7px;
                    top: 78px;
                    background: #fffc;
                }
            }
        }
    }
</style>
