<template>
    <!-- 两个入口共用主题目录，跨页时按题目标识接续 -->
    <LessonFrame
        :title="why ? '十万个为什么' : '小小创造家'"
        class="maker"
        :style="colors"
        :bookmark="bookmark"
        :temporary="temporary"
        tools-label="选择探索主题"
    >
        <template #settings>
            <nav class="routes" aria-label="选择工坊">
                <button
                    v-for="(shop, n) in workshops.slice(0, 3)"
                    :key="shop.title"
                    :aria-pressed="n === current.section"
                    @click="hallAction.workshop(n)"
                    >{{ shop.label }}</button
                >
                <button
                    class="island"
                    :aria-pressed="!!current.group.tip"
                    aria-haspopup="dialog"
                    @click="mapOpen = true"
                    >探索岛</button
                >
                <button @click="hallAction.other">{{ why ? '去实践' : '问一问' }} ↗</button>
            </nav>
        </template>

        <!-- 课堂与科普问题保留独立的进度 -->
        <article class="lesson">
            <div class="headline">
                <div>
                    <b
                        >{{ current.group.name }}　·　{{ levels[current.level]
                        }}<template v-if="!why">　·　约 {{ current.minutes }} 分钟</template></b
                    >
                    <h2>{{ current.title }}</h2>
                </div>
                <button
                    v-if="canSpeak"
                    aria-label="朗读本页"
                    title="朗读本页"
                    @click="hallAction.listen"
                    ><el-icon><Headset /></el-icon
                ></button>
                <button
                    v-if="!why"
                    class="paper"
                    aria-label="实验单"
                    title="预览和打印实验单"
                    @click="sheetOpen = true"
                    ><el-icon><Printer /></el-icon><span>实验单</span></button
                >
                <button v-if="!why" class="notes" @click="notebook = true"
                    ><el-icon><Notebook /></el-icon>笔记</button
                >
            </div>
            <div v-if="speechError" role="status">{{ speechError }}</div>

            <WhyPage
                v-if="why"
                :key="current.id"
                ref="page"
                :question="current"
                @done="hallAction.complete"
                @next="hallAction.next"
                @star="hallAction.star"
                @advance="hallAction.advance"
                @open="hallAction.practice"
                @stop="voiceAction.stop"
            />
            <ProjectPage
                v-else
                :key="current.id"
                ref="page"
                :project="current"
                @done="hallAction.complete"
                @next="hallAction.next"
                @star="hallAction.star"
                @advance="hallAction.advance"
                @question="hallAction.question"
                @stop="voiceAction.stop"
                @temporary="temporary = true"
            />
        </article>

        <!-- 大屏显示当前主题目录，手机改为同一份列表的弹窗 -->
        <template #tools>
            <div class="finder" :class="{ expanded }">
                <div class="total">
                    <img :src="lesson.artwork.cover" alt="" />
                    <div
                        ><b>{{ why ? '好奇心图鉴' : '实践手册' }}</b
                        ><span
                            >{{ why ? '已探索' : '已完成' }} {{ shelf.done.length }} /
                            {{ items.length }}</span
                        ></div
                    >
                    <button v-if="expanded" aria-label="收起目录" @click="expanded = false"
                        >×</button
                    >
                </div>
                <div class="filters">
                    <input
                        type="search"
                        v-model="search"
                        :placeholder="why ? '搜问题或主题' : '搜项目或材料'"
                        aria-label="搜索活动"
                        @input="hallAction.search"
                    />
                    <select v-model="theme" aria-label="筛选主题" @change="hallAction.filter">
                        <option value="">全部主题</option>
                        <optgroup v-for="shop in workshops" :key="shop.title" :label="shop.title">
                            <option
                                v-for="group in shop.groups"
                                :key="group.id"
                                :value="group.id"
                                >{{ group.name }}</option
                            >
                        </optgroup>
                    </select>
                    <select
                        v-model.number="level"
                        aria-label="筛选难度"
                        @change="hallAction.filter"
                    >
                        <option :value="-1">所有难度</option>
                        <option v-for="(name, i) in levels" :key="i" :value="i">{{ name }}</option>
                    </select>
                </div>
                <div class="catalog-line">
                    <b>{{ matches.length }} {{ why ? '问' : '项' }}</b>
                    <button :aria-pressed="onlyDone" @click="hallAction.finished"
                        >{{ why ? '已探索' : '已完成' }} ✓</button
                    >
                    <button @click="hallAction.clear">看全部</button>
                </div>
                <div class="results" ref="list">
                    <button
                        v-for="row in visible"
                        :key="row.id"
                        :aria-pressed="row.id === current.id"
                        @click="hallAction.open(row)"
                    >
                        <small>{{ levels[row.level] }}</small>
                        <span>{{ row.title }}</span>
                        <b>{{ shelf.done.includes(row.id) ? '★' : '›' }}</b>
                    </button>
                    <p v-if="!matches.length"
                        >这里还没有{{ why ? '问题' : '项目' }}，试试「看全部」。</p
                    >
                </div>
                <div class="pages">
                    <button aria-label="上一页" :disabled="!offset" @click="hallAction.more(-1)"
                        >‹</button
                    >
                    <span>{{ offset + 1 }} / {{ pages }}</span>
                    <button
                        aria-label="下一页"
                        :disabled="offset + 1 >= pages"
                        @click="hallAction.more(1)"
                        >›</button
                    >
                    <button :disabled="!matches.length" @click="hallAction.random">抽一个</button>
                </div>
            </div>
            <div class="mobile-menu">
                <button @click="expanded = !expanded"
                    >{{ expanded ? '收起' : '选主题' }} · {{ matches.length }}</button
                >
                <span>{{ why ? '读过' : '实践' }} {{ shelf.done.length }}/{{ items.length }}</span>
                <button @click="hallAction.random" :disabled="!matches.length">抽一个</button>
            </div>
        </template>
    </LessonFrame>
    <!-- 探索岛的星星只反映屏幕任务，独立于实测记录 -->
    <TrialMap
        v-if="mapOpen"
        :initial="current.group"
        :stars="stars.done"
        @close="mapOpen = false"
        @choose="hallAction.choose"
    />
    <LabSheet
        v-if="sheetOpen"
        :project="current"
        :rounds="page?.rounds"
        :sketch="page?.sketch"
        @close="sheetOpen = false"
    />
    <FieldJournal
        v-if="notebook"
        :completed="shelf.done"
        :initial="current"
        :live="page?.rounds"
        @close="notebook = false"
        @open="hallAction.backToActivity"
    />
</template>

<script setup>
    import { ref, watch, computed, onMounted, shallowRef, defineAsyncComponent } from 'vue';
    import { useRoute, useRouter } from 'vue-router';
    import { Headset, Printer, Notebook } from '@element-plus/icons-vue';

    import WhyPage from './WhyPage.vue';
    import ProjectPage from './ProjectPage.vue';
    import LessonFrame from '../LessonFrame.vue';

    import { lessons } from '@/config/learning';
    import {
        levels,
        questions,
        workshops,
        activities,
        challenges,
        topicMatcher,
        projectQuestions
    } from '@/config/maker/catalog';
    import { useLessonVoice } from '@/hooks/useLessonVoice';
    import { selectedYear } from '@/services/learning/years';
    import { readShelf, saveShelf } from '@/services/learning/makerLog';
    import { recordStudy } from '@/services/learning/studyLog';

    const portion = 10;
    const LabSheet = defineAsyncComponent(() => import('./LabSheet.vue'));
    const TrialMap = defineAsyncComponent(() => import('./TrialMap.vue'));
    const FieldJournal = defineAsyncComponent(() => import('./FieldJournal.vue'));
    const route = useRoute();
    const router = useRouter();
    const course = route.name;
    const why = course === 'why';
    const lesson = lessons.find((v) => v.id === course);
    const items = why ? questions : activities;
    const stars = ref(readShelf('trials', challenges));
    const mapOpen = ref(false);
    const sheetOpen = ref(false);
    const shelf = ref(readShelf(course, items));
    const year = Number(selectedYear());
    const first =
        items.find((v) => v.id === route.query.topic) ||
        items.find((v) => v.id === shelf.value.last) ||
        items.find((v) => v.year === year) ||
        items[0];
    const current = shallowRef(first);
    const level = ref(-1);
    const theme = ref(first.group.id);
    const search = ref('');
    const onlyDone = ref(false);
    const notebook = ref(false);
    const expanded = ref(false);
    const temporary = ref(false);
    const offset = ref(
        Math.floor(items.filter((v) => v.group === first.group).indexOf(first) / portion)
    );
    const list = ref(null);
    const page = ref(null);
    const { canSpeak, voiceAction, speechError } = useLessonVoice();

    const colors = computed(() => {
        const w = workshops[current.value.section];
        return {
            '--accent': w.ink,
            '--tint': w.tint,
            '--cover': 'url("' + lesson.artwork.cover + '")'
        };
    });
    const bookmark = computed(() => ({
        year: String(current.value.year),
        topic: current.value.id,
        title: current.value.title
    }));
    const matches = computed(() => {
        const matchesSearch = topicMatcher(search.value);
        return items.filter((row) => {
            if (theme.value && row.group.id !== theme.value) return false;
            if (level.value !== -1 && level.value !== row.level) return false;
            if (onlyDone.value && !shelf.value.done.includes(row.id)) return false;
            return matchesSearch(row);
        });
    });
    const visible = computed(() =>
        matches.value.slice(offset.value * portion, (offset.value + 1) * portion)
    );
    const pages = computed(() => Math.max(1, Math.ceil(matches.value.length / portion)));

    watch(
        () => route.query.topic,
        (id) => {
            if (route.name !== course || id === current.value.id) return;
            const row = items.find((v) => v.id === id);
            if (row) hallAction.backToActivity(row);
        }
    );

    watch([expanded, notebook, mapOpen], () => voiceAction.stop());

    onMounted(() => {
        if (route.query.topic === current.value.id) hallAction.save();
    });

    const hallAction = {
        star(project) {
            const id = project.id;
            if (stars.value.done.includes(id)) return;
            stars.value.done.push(id);
            if (!saveShelf('trials', stars.value)) temporary.value = true;
            recordStudy('maker', 'trial.' + id, 'completed');
        },

        advance(project) {
            const index = challenges.indexOf(project);
            const later = [...challenges.slice(index + 1), ...challenges.slice(0, index)];
            const pool = later.filter((item) => level.value === -1 || item.level === level.value);
            const next = pool.find((item) => !stars.value.done.includes(item.id)) || pool[0];
            hallAction.backToActivity(why ? projectQuestions(next)[0] : next, level.value);
        },

        choose(project) {
            mapOpen.value = false;
            hallAction.backToActivity(why ? projectQuestions(project)[0] : project);
        },

        save() {
            shelf.value.last = current.value.id;
            if (!saveShelf(course, shelf.value)) temporary.value = true;
        },

        filter() {
            offset.value = 0;
            if (list.value) list.value.scrollTop = 0;
        },

        search() {
            theme.value = '';
            hallAction.filter();
        },

        clear() {
            level.value = -1;
            search.value = '';
            theme.value = '';
            onlyDone.value = false;
            hallAction.filter();
        },

        finished() {
            onlyDone.value = !onlyDone.value;
            hallAction.filter();
        },

        more(n) {
            offset.value += n;
            list.value.scrollTop = 0;
        },

        open(row) {
            voiceAction.stop();
            expanded.value = false;
            current.value = row;
            const index = matches.value.indexOf(row);
            offset.value = Math.max(0, Math.floor(index / portion));
            hallAction.save();
            if (route.query.topic !== row.id)
                router.replace({ name: course, query: { topic: row.id } });
        },

        backToActivity(row, difficulty = -1) {
            notebook.value = false;
            hallAction.clear();
            level.value = difficulty;
            theme.value = row.group.id;
            hallAction.open(row);
        },

        workshop(n) {
            const group = workshops[n].groups[0];
            const target = level.value < 0 ? current.value.level : level.value;
            const row = items.find((v) => v.group === group && v.level === target);
            hallAction.backToActivity(row, level.value);
        },

        next() {
            const scope = matches.value;
            const single = scope.length === 1 && scope[0].id !== current.value.id;
            const rows = scope.length > 1 || single ? scope : items;
            const index = rows.indexOf(current.value);
            const ordered = [...rows.slice(index + 1), ...rows.slice(0, index + 1)];
            const fresh = ordered.find((v) => !shelf.value.done.includes(v.id));
            if (!fresh && theme.value && !onlyDone.value && !search.value && !single) {
                const remaining = items.find(
                    (v) =>
                        v.section === current.value.section &&
                        !shelf.value.done.includes(v.id) &&
                        (level.value < 0 || v.level === level.value)
                );
                if (remaining) {
                    theme.value = remaining.group.id;
                    hallAction.filter();
                    return hallAction.open(remaining);
                }
            }
            const row = fresh || ordered[0];
            if (rows === items) hallAction.backToActivity(row);
            else hallAction.open(row);
        },

        random() {
            const pool = matches.value.filter((row) => row !== current.value);
            const fresh = pool.filter((row) => !shelf.value.done.includes(row.id));
            const options = fresh.length ? fresh : pool;
            const pick = options[Math.floor(Math.random() * options.length)] || matches.value[0];
            if (pick) hallAction.open(pick);
        },

        complete() {
            const id = current.value.id;
            if (!shelf.value.done.includes(id)) shelf.value.done.push(id);
            hallAction.save();
            recordStudy(course, id, 'completed');
        },

        question(q) {
            router.push({ name: 'why', query: { topic: q.id } });
        },

        practice(project) {
            router.push({ name: 'maker', query: { topic: project.id } });
        },

        other() {
            if (why) hallAction.practice(current.value.project);
            else hallAction.question(projectQuestions(current.value)[0]);
        },

        listen() {
            voiceAction.play([current.value.title, page.value?.reading].join('。'));
        }
    };
</script>

<style scoped lang="scss">
    .maker.school.activity {
        --wash: #fff7e5;
        --side: clamp(277px, 24vw, 350px);
        --gap: clamp(9px, 1.6vh, 17px);
        --pad: clamp(10px, 1.65vh, 18px);
        --control-radius: 10px;
        --tap: clamp(39px, 5.3vh, 47px);
        --paper: color-mix(in srgb, var(--tint) 46%, white);
        :deep(.routes) {
            button.island:not([aria-pressed='true']) {
                background: #dcf6d2;
                color: #25654e;
                border: 1px solid #b2dbab;
            }
            @media (min-width: 761px) and (max-width: 1050px), (max-height: 520px) {
                button {
                    font-size: 14px;
                    padding-inline: 6px;
                }
            }
            @media (max-width: 495px) {
                button {
                    font-size: clamp(12px, 3.45vw, 14px);
                    padding-inline: 1px;
                }
            }
        }
        :deep(.lesson-heading h1::before) {
            background-image: var(--cover);
        }
        :deep(.lesson-side) {
            display: flex;
            flex-direction: column;
            min-height: 0;
        }
        .lesson {
            position: relative;
            height: 100%;
            display: flex;
            flex-direction: column;
            gap: var(--gap);
            min-height: 0;
        }
        .headline {
            display: flex;
            gap: 9px;
            align-items: center;
            div {
                flex: 1;
                b {
                    color: var(--accent);
                    font-size: 14px;
                }
                h2 {
                    font-size: clamp(20px, 2vw, 32px);
                    line-height: 1.25;
                    margin: 4px 0 0;
                }
            }
            button {
                display: flex;
                align-items: center;
                gap: 5px;
                padding-inline: 10px;
                font-size: 16px;
                .el-icon {
                    font-size: 20px;
                }
            }
            .paper {
                background: white;
                color: var(--accent);
                @media (max-width: 1050px) {
                    span {
                        display: none;
                    }
                }
            }
            .notes {
                background: #fff1ca;
                color: #81451c;
                border-color: #f8d78c;
            }
        }
        .finder {
            display: grid;
            grid-template: auto auto auto minmax(0, 1fr) auto/minmax(0, 1fr);
            gap: 9px;
            min-height: 0;
            height: 100%;
            .total,
            .pages,
            .catalog-line {
                display: flex;
                align-items: center;
                gap: 7px;
                justify-content: space-between;
            }
            .total {
                background: var(--tint);
                border-radius: 12px;
                padding: 6px 11px;
                justify-content: start;
                img {
                    width: clamp(46px, 7vh, 76px);
                }
                b,
                span {
                    display: block;
                }
                b {
                    font-size: 19px;
                    color: var(--accent);
                }
                span {
                    font-size: 14px;
                    font-weight: bold;
                }
                button {
                    margin-left: auto;
                }
            }
            .filters {
                display: grid;
                grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
                gap: 7px;
                select {
                    --arrow-inset: 8px;
                    --text-inset: 8px;
                    --arrow-size: 13px;
                    min-width: 0;
                    font-size: 14px;
                }
                input {
                    grid-column: 1/-1;
                    min-width: 0;
                    width: 100%;
                    background: white;
                    border-radius: 10px;
                    border: 1px solid var(--edge);
                    font: inherit;
                    padding: 9px 12px;
                    color: var(--ink);
                }
            }
            .catalog-line,
            .pages {
                font-size: 14px;
                font-weight: 700;
                button {
                    min-height: 35px;
                    font-size: 14px;
                    padding: 5px 10px;
                }
            }
            .catalog-line b {
                flex: 1;
            }
            .pages button:not(:last-child) {
                font-size: 22px;
                flex: 1;
            }
            .results {
                min-height: 0;
                overflow-y: auto;
                display: flex;
                flex-direction: column;
                gap: 6px;
                padding: 3px;
                scrollbar-width: thin;
                button {
                    font-size: 15px;
                    text-align: left;
                    display: flex;
                    align-items: center;
                    gap: 7px;
                    padding: 8px;
                    min-height: 42px;
                    flex-shrink: 0;
                    small {
                        white-space: nowrap;
                        font-size: 12px;
                        padding: 4px;
                        background: var(--paper);
                        color: var(--accent);
                        border-radius: 5px;
                    }
                    b {
                        margin-left: auto;
                        font-size: 18px;
                    }
                }
            }
        }
        .mobile-menu {
            display: none;
        }
        @media (max-width: 1050px), (max-height: 670px) {
            --side: 255px;
            --gap: 7px;
            --pad: 9px;
            --tap: 38px;
            .finder {
                gap: 6px;
            }
        }
        @media (max-width: 910px), (max-height: 540px) {
            :deep(.lesson-spread) {
                position: relative;
                grid-template: minmax(0, 1fr) auto/minmax(0, 1fr);
                .lesson-side {
                    padding: 5px 10px;
                }
            }
            .finder {
                display: none;
                &.expanded {
                    display: grid;
                    position: absolute;
                    z-index: 10;
                    inset: 0 0 54px auto;
                    width: min(100%, 390px);
                    height: auto;
                    padding: 12px;
                    background: #fffdf6;
                    border-radius: 14px;
                    box-shadow: 0 4px 20px #23485e38;
                    .total button {
                        display: block;
                    }
                }
            }
            .mobile-menu {
                display: flex;
                align-items: center;
                justify-content: space-between;
                gap: 4px;
                font-weight: bold;
                span {
                    font-size: clamp(12px, 3.6vw, 16px);
                    white-space: nowrap;
                }
                button {
                    font-size: 14px;
                    padding: 4px 12px;
                    min-height: 35px;
                }
            }
        }
        @media (max-width: 780px), (max-height: 560px) {
            --pad: 7px;
            --gap: 6px;
            --tap: 36px;
            .headline {
                gap: 5px;
                div b {
                    font-size: 12px;
                }
                div h2 {
                    font-size: 18px;
                }
                button {
                    padding: 4px 8px;
                    font-size: 13px;
                    .el-icon {
                        font-size: 16px;
                    }
                }
            }
        }
        @media (max-width: 760px) and (min-height: 521px) {
            :deep(.routes) {
                min-width: 0;
            }
        }
        @media (max-height: 520px) and (min-width: 481px) and (max-width: 780px) {
            :deep(.lesson-heading h1) {
                display: none;
            }
        }
        @media (max-width: 580px) and (max-height: 520px) {
            :deep(.routes button) {
                font-size: 12px;
                padding-inline: 3px;
            }
        }
        @media (max-height: 700px) and (min-height: 521px) and (max-width: 720px) {
            :deep(.lesson-spread) {
                .lesson-side {
                    padding: 0 4px;
                }
            }
            .lesson {
                gap: 4px;
            }
        }
        // 小屏收起操作台后给实践步骤留出完整空间。
        @media (max-height: 445px) {
            .lesson :deep(:is(.work, .why-content):has(.trial.folded)) {
                grid-template-columns: 31% minmax(0, 1fr);
            }
        }
        @media (min-height: 521px) and (max-width: 720px) and (max-height: 825px) {
            .lesson :deep(:is(.work, .why-content):has(.trial.folded)) {
                grid-template: 64px minmax(0, 1fr) / minmax(0, 1fr);
                .response,
                .instruction {
                    max-height: none;
                }
            }
        }
        @media (max-height: 540px) {
            .finder.expanded {
                grid-template: auto auto minmax(0, 1fr) auto/minmax(0, 1fr);
                .total {
                    display: none;
                }
            }
        }
        @media (max-height: 695px) {
            .headline div {
                display: flex;
                gap: 10px;
                align-items: center;
                b {
                    display: none;
                }
                h2 {
                    margin: 0;
                }
            }
        }
    }
</style>
