<template>
    <LessonFrame title="学习馆" directory>
        <!-- 固定搜索与布局切换，学习活动单独滚动 -->
        <template #settings>
            <label class="lesson-search">
                <el-icon aria-hidden="true"><Search /></el-icon>
                <input
                    v-model="keyword"
                    type="search"
                    placeholder="搜索课程"
                    aria-label="搜索学习活动"
                />
            </label>
        </template>

        <template #default="{ layout }">
            <section ref="results" class="lesson-results" tabindex="0" aria-label="学习活动">
                <!-- 同一份今日练习可以多次返回，搜索时让出空间 -->
                <StudyDesk v-if="!keyword.trim()" />
                <div v-if="visibleLessons.length" class="books" :class="layout">
                    <RouterLink
                        v-for="lesson in visibleLessons"
                        :key="lesson.id"
                        :data-lesson="lesson.id"
                        :to="lesson.path"
                        class="book"
                        :style="{
                            '--paper': lesson.artwork?.paper,
                            '--spine': lesson.artwork?.spine
                        }"
                        @click.capture="catalogAction.open($event, lesson.path)"
                    >
                        <div class="art" aria-hidden="true">
                            <img
                                v-if="lesson.artwork"
                                :src="
                                    layout === 'shelf' ? lesson.artwork.cover : lesson.artwork.icon
                                "
                                alt=""
                            />
                            <el-icon v-else><Reading /></el-icon>
                            <i class="effect"></i>
                        </div>
                        <div class="copy">
                            <h3
                                >{{ lesson.name
                                }}<small v-if="lesson.platform">{{ lesson.platform }}</small></h3
                            >
                            <p>{{ lesson.description }}</p>
                        </div>
                        <span class="entry" data-entry-point aria-hidden="true"></span>
                    </RouterLink>
                </div>
                <div v-else class="empty"
                    ><p role="status">没有找到匹配的学习活动</p
                    ><button @click="keyword = ''">清除搜索</button></div
                >
            </section>
        </template>
    </LessonFrame>
</template>
<script setup>
    import { ref, computed, onMounted } from 'vue';
    import { useRouter } from 'vue-router';
    import { Search, Reading } from '@element-plus/icons-vue';

    import StudyDesk from '@/components/learning/StudyDesk.vue';
    import LessonFrame from '@/components/learning/LessonFrame.vue';

    import { lessons } from '@/config/learning';
    import { useEntryPassage } from '@/hooks/useEntryPassage';

    const router = useRouter();
    const history = router.options.history;
    const saved = history.state.learnPosition;
    const keyword = ref(saved?.keyword ?? '');
    const results = ref(null);
    const entryAction = useEntryPassage();

    const visibleLessons = computed(() => {
        const query = keyword.value.trim().toLowerCase();
        return lessons.filter((lesson) =>
            [lesson.name, lesson.description, lesson.keywords, lesson.platform]
                .join(' ')
                .toLowerCase()
                .includes(query)
        );
    });

    onMounted(() => {
        if (!saved) return;
        results.value.scrollTop = saved.top;
        const link = Array.from(results.value.querySelectorAll('.book')).find(
            (item) => item.getAttribute('href') === saved.path
        );
        link?.focus({ preventScroll: true });
    });

    const catalogAction = {
        open(event, path) {
            if (event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey)
                return;
            history.replace(history.location, {
                ...history.state,
                learnPosition: { path, top: results.value.scrollTop, keyword: keyword.value }
            });
            entryAction.open(event, path, 'learn');
        }
    };
</script>
<style scoped lang="scss">
    @use '@/styles/pixelFont';
    .lesson-search {
        display: flex;
        align-items: center;
        gap: 10px;
        width: min(100%, 308px);
        padding-inline: 12px;
        color: #ffe0a6;
        background: #15203ae8;
        border: 2px solid #cbbd9a;
        box-shadow: 3px 3px #101528;
        &:focus-within {
            outline: 2px solid #ffd27c;
            outline-offset: 2px;
        }
        input {
            min-width: 0;
            width: 100%;
            height: 36px;
            color: #fff7dc;
            &::placeholder {
                color: #d6d9dd;
            }
            border: 0;
            outline: none;
            background: transparent;
            font: inherit;
        }
    }
    .lesson-results {
        flex: 1;
        min-height: 0;
        overflow-y: auto;
        scrollbar-width: none;
        overscroll-behavior: contain;
        margin: 0 -6px;
        padding: 6px 6px 32px;
        .empty {
            margin-block: 20px;
            [role='status'] {
                color: #f7ebd3;
            }
            button {
                margin-top: 12px;
            }
        }
    }
    .books {
        display: grid;
        align-content: start;
        grid-template-columns: minmax(0, 1fr);
        gap: clamp(14px, 1.4vw, 22px);
        margin: 10px 0 26px;
        .book {
            --spine: #648c79;
            --paper: #e0e8ca;
            position: relative;
            display: grid;
            min-width: 0;
            align-items: center;
            isolation: isolate;
            color: #fff5dc;
            text-decoration: none;
            background-color: #253043;
            overflow-wrap: anywhere;
            .copy,
            .entry {
                position: relative;
            }
            &:focus-visible {
                outline: 3px solid #ffd682;
                outline-offset: 2px;
                z-index: 1;
            }
            &:is(:hover, :focus-visible) .entry {
                color: #1d2634;
                background: #ffe7a1;
                transform: translate(1px, -1px);
            }
            .art {
                position: relative;
                overflow: hidden;
                .effect {
                    pointer-events: none;
                    position: absolute;
                    left: 20%;
                    top: 35%;
                    opacity: 0;
                    width: 4px;
                    height: 4px;
                    background: #ffedac;
                    box-shadow:
                        -4px 0 #ffcf7a,
                        4px 0 #fff6d4,
                        0 -4px #fff6d4,
                        0 4px #ffcf7a;
                }
                display: grid;
                place-items: center;
                min-width: 0;
                color: #396956;
                background-color: var(--paper);
                font-size: 35px;
                img {
                    display: block;
                    object-fit: contain;
                    image-rendering: pixelated;
                }
            }
            &[data-lesson='adventure'] .art img {
                image-rendering: auto;
            }
            &[data-lesson='numbers'] .effect {
                left: 29%;
                top: 75%;
                width: 8px;
                height: 8px;
                background: #f9c058;
                box-shadow:
                    9px -4px #77e3b2,
                    18px 0 #f59c78;
            }
            &[data-lesson='painting'] .effect {
                left: 49%;
                top: 32%;
                width: 5px;
                height: 5px;
                background: #ffd063;
                box-shadow:
                    -5px 5px #ffb268,
                    -10px 5px #ff9b99,
                    -15px 10px #ba99e7,
                    -20px 10px #8fc9e5;
            }
            &:is(:hover, :focus-visible, :active) {
                .effect {
                    opacity: 1;
                }
                @media (prefers-reduced-motion: no-preference) {
                    .effect {
                        animation: paper-star 950ms steps(8, end) both;
                    }
                    &[data-lesson='numbers'] .effect {
                        animation-name: counting-hop;
                    }
                    &[data-lesson='painting'] .effect {
                        animation-name: paint-trail;
                    }
                }
            }
            .copy {
                min-width: 0;
                h3 {
                    font:
                        400 24px / 1.25 'Fusion Pixel',
                        sans-serif;
                    letter-spacing: 0.04em;
                    text-wrap: balance;
                    small {
                        display: inline-block;
                        margin-inline: 5px;
                        padding: 4px 6px;
                        white-space: nowrap;
                        vertical-align: middle;
                        font: bold 12px/1.2 sans-serif;
                        color: #472e18;
                        background: #ffda86;
                        text-shadow: none;
                        letter-spacing: normal;
                        border: 1px solid #76472b;
                        box-shadow: 1px 2px #593920;
                    }
                }
                p {
                    margin-top: 5px;
                    color: #d2dbdf;
                    font-size: 14px;
                    line-height: 1.6;
                }
            }
            .entry {
                display: grid;
                place-items: center;
                width: 28px;
                height: 28px;
                color: #28323e;
                background: var(--paper);
                border: 2px solid #2c3540;
                box-shadow:
                    inset 2px 2px #fffa,
                    2px 2px #101726;
                transition: transform 140ms steps(2, end);
                &::before {
                    content: '';
                    width: 12px;
                    height: 10px;
                    background: currentColor;
                    clip-path: polygon(
                        0 40%,
                        55% 40%,
                        55% 0,
                        72% 0,
                        72% 20%,
                        88% 20%,
                        88% 40%,
                        100% 40%,
                        100% 60%,
                        88% 60%,
                        88% 80%,
                        72% 80%,
                        72% 100%,
                        55% 100%,
                        55% 60%,
                        0 60%
                    );
                }
            }
        }
        &.shelf {
            padding: 6px 6px 12px;
            row-gap: 26px;
            @media (min-width: 650px) {
                grid-template-columns: repeat(2, minmax(0, 1fr));
            }
            @media (min-width: 1150px) {
                grid-template-columns: repeat(4, minmax(0, 1fr));
            }
            .book {
                grid-template-columns: minmax(0, 1fr) auto;
                grid-template-rows: auto 1fr;
                align-items: start;
                padding: 8px 8px 0 16px;
                color: #292b34;
                background:
                    repeating-linear-gradient(
                            0deg,
                            transparent 0 15px,
                            #ffffff42 15px 17px,
                            #342f4452 17px 19px,
                            transparent 19px 44px
                        )
                        left / 9px 100% no-repeat,
                    linear-gradient(
                        90deg,
                        var(--spine) 9px,
                        #433d46 9px 11px,
                        #fff7dc 11px 13px,
                        transparent 13px
                    ),
                    var(--paper);
                border: 2px solid #191e30;
                box-shadow:
                    inset -2px 2px #fff6,
                    0 2px #e8dab5,
                    0 4px #a99b86,
                    0 6px #eadbbb,
                    2px 8px #0d1526;
                transition: transform 150ms steps(3, end);
                &::after {
                    content: '';
                    pointer-events: none;
                    position: absolute;
                    bottom: -12px;
                    inset-inline: 0;
                    height: 4px;
                    background: #a27c5b;
                    box-shadow: 0 2px #51474b;
                }
                &:is(:hover, :focus-visible) {
                    transform: translateY(-3px);
                }
                &:active {
                    transform: translateY(1px);
                }
            }
            .art {
                grid-column: 1 / -1;
                aspect-ratio: 2.08;
                width: 100%;
                border: 2px solid #333441;
                img {
                    width: 100%;
                    height: 100%;
                    object-fit: cover;
                }
                &::after {
                    content: '';
                    position: absolute;
                    inset: 0;
                    pointer-events: none;
                    box-shadow:
                        inset 2px 2px #ffedbc54,
                        inset -2px -2px #17243970;
                }
            }
            .copy {
                padding: 12px 8px 15px 3px;
                h3 {
                    text-shadow: 1px 1px #fff9;
                }
                p {
                    color: #354047;
                }
            }
            .entry {
                margin: 13px 2px 0 0;
            }
            @media (max-width: 649px) {
                .art {
                    aspect-ratio: 2.8;
                }
            }
        }
        &.grid {
            @media (min-width: 740px) {
                grid-template-columns: repeat(2, minmax(0, 1fr));
            }
            @media (min-width: 1150px) {
                grid-template-columns: repeat(12, minmax(0, 1fr));
                .book {
                    grid-column: span 5;
                    &:nth-child(4n + 1),
                    &:nth-child(4n) {
                        grid-column: span 7;
                    }
                }
            }
            .book {
                grid-template-columns: clamp(76px, 9vw, 132px) minmax(0, 1fr) auto;
                gap: clamp(9px, 1.3vw, 20px);
                padding: 12px clamp(10px, 1.5vw, 22px) 12px 12px;
                border: 2px solid #141c30;
                background:
                    repeating-linear-gradient(0deg, var(--spine) 0 6px, transparent 6px 12px) right
                        5px center / 3px calc(100% - 16px) no-repeat,
                    linear-gradient(
                        100deg,
                        color-mix(in srgb, var(--spine) 27%, #263044),
                        #202a3b 80%
                    );
                box-shadow:
                    inset 0 2px var(--spine),
                    inset 0 -2px #111d30,
                    3px 4px #101827;
                &:is(:hover, :focus-visible) img {
                    transform: translateY(-3px);
                }
            }
            .art {
                aspect-ratio: 1.14;
                border: 4px solid #efe3c7;
                outline: 2px dashed var(--spine);
                outline-offset: -2px;
                background-image: repeating-conic-gradient(transparent 0 25%, #fff4 0 50%);
                background-size: 12px 12px;
                img {
                    width: 72%;
                    transition: transform 150ms steps(2, end);
                }
            }
            .copy h3 {
                color: var(--paper);
                text-shadow: 2px 2px #182031;
            }
            .entry {
                margin-right: 5px;
            }
        }
        &.list {
            gap: 8px;
            .book {
                grid-template-columns: 58px minmax(0, 1fr) auto;
                gap: clamp(12px, 1.6vw, 24px);
                padding: 7px clamp(10px, 1.6vw, 24px) 7px 12px;
                border: 2px solid #48556b;
                border-left: 5px solid var(--spine);
                box-shadow:
                    inset 3px 0 #172336,
                    2px 2px #131b2a;
                &:is(:hover, :focus-visible) {
                    background: #303e50;
                }
            }
            .art {
                width: 54px;
                height: 48px;
                clip-path: polygon(
                    0 4px,
                    4px 4px,
                    4px 0,
                    100% 0,
                    100% calc(100% - 4px),
                    calc(100% - 4px) calc(100% - 4px),
                    calc(100% - 4px) 100%,
                    0 100%
                );
                img {
                    width: 44px;
                    height: 44px;
                }
            }
            .copy {
                h3 {
                    color: var(--paper);
                }
                p {
                    margin-top: 2px;
                }
            }
            @media (min-width: 850px) {
                .copy {
                    display: grid;
                    align-items: center;
                    grid-template-columns: minmax(145px, 24%) 1fr;
                    gap: 16px;
                }
            }
        }
    }
    @media (prefers-reduced-motion: reduce) {
        .books .book,
        .books .book .entry,
        .books.grid .art img {
            transition: none;
            transform: none !important;
        }
    }
    @keyframes paper-star {
        0% {
            opacity: 0;
            transform: translate(-8px, 6px) scale(0.4);
        }
        35% {
            opacity: 1;
            transform: translate(6px, 0) scale(1.3);
        }
        100% {
            opacity: 0;
            transform: translate(30px, -15px) scale(0.6);
        }
    }
    @keyframes counting-hop {
        0%,
        100% {
            opacity: 0;
            transform: translateY(0);
        }
        20%,
        65% {
            opacity: 1;
            transform: translateY(-13px);
        }
        45%,
        85% {
            opacity: 1;
            transform: translateY(-2px);
        }
    }
    @keyframes paint-trail {
        0% {
            opacity: 0;
            transform: translate(-14px, 10px) scaleX(0.3);
        }
        55% {
            opacity: 1;
            transform: translate(4px, 0) scaleX(1);
        }
        100% {
            opacity: 0;
            transform: translate(17px, -7px) scaleX(1.3);
        }
    }
</style>
