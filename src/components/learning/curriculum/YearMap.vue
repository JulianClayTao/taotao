<template>
    <!-- 课程地图和分享会共用同一份年级进度 -->
    <CodeDialog :title="heading" class="year-map" @close="emit('close')">
        <StudyRoute v-if="tab === 'plan'" :map="map" @map="tab = 'courses'" />
        <JourneyShow
            v-else-if="tab === 'show'"
            :stations="map.stations"
            @back="tab = 'journey'"
            @finish="emit('close')"
        />
        <template v-else>
            <div class="summary">
                <LessonToy :index="10" />
                <div>
                    <b>已经探索 {{ map.done }} / {{ map.total }} 课</b>
                    <progress :value="map.done" :max="map.total" aria-label="完成课数"></progress>
                    <small>{{
                        map.available ? goals[year] : '部分记录无法读取，暂时只显示可用记录'
                    }}</small>
                </div>
                <RouterLink v-if="suggestion" :to="suggestion.link" class="go"
                    >{{ map.reviews.length ? '先复习' : '去探索' }} ›<span>{{
                        suggestion.title
                    }}</span></RouterLink
                >
            </div>
            <div class="views" role="group" aria-label="选择地图内容">
                <button
                    v-for="item in views"
                    :key="item.id"
                    :aria-pressed="tab === item.id"
                    @click="tab = item.id"
                >
                    {{ item.name }}<span v-if="item.count !== undefined"> {{ item.count }}</span>
                </button>
            </div>

            <!-- 全部课程可按课名查找，也可以只看未完成的课 -->
            <template v-if="tab === 'courses'">
                <div class="filter">
                    <input
                        type="search"
                        v-model="keyword"
                        aria-label="搜索本年级课题"
                        placeholder="搜课名、例句或关键词"
                    />
                    <button :aria-pressed="pending" @click="pending = !pending">只看未完成</button>
                </div>
                <div class="items" :key="keyword + pending">
                    <p v-if="!groups.length" class="blank">{{
                        keyword.trim()
                            ? '没找到这节课，换个关键词吧。'
                            : '这个年级都探索过啦！看看作品展吧。'
                    }}</p>
                    <section v-for="group in groups" :key="group.id">
                        <h3
                            >{{ group.name }}
                            <small>{{ group.done }} / {{ group.lessons.length }}</small></h3
                        >
                        <div class="topics">
                            <RouterLink
                                v-for="item in group.matches"
                                :key="item.title"
                                :to="item.link"
                                :class="{ done: item.done }"
                            >
                                <b>{{ item.title }}</b>
                                <small
                                    >{{ item.detail }}
                                    {{ item.review.length ? ' · 待复习' : '' }}</small
                                >
                            </RouterLink>
                        </div>
                    </section>
                </div>
                <small
                    >数学每课有三档难度，完成其中一档就计入探索进度。绘画与普通实践按自评记录，花园挑战需两版达标。</small
                >
            </template>

            <!-- 复习列表按到期日排序，数学保留原题号 -->
            <template v-else-if="tab === 'review'">
                <div class="items" v-if="map.reviews.length">
                    <RouterLink
                        class="row"
                        v-for="item in map.reviews"
                        :key="item.name + item.title + item.detail"
                        :to="item.link"
                    >
                        <em>{{ item.name }}</em>
                        <div
                            ><b>{{ item.title }}</b
                            ><small>{{ item.detail }}</small></div
                        ><span>再试试 ›</span>
                    </RouterLink>
                </div>
                <div class="blank" v-else>
                    <LessonToy :index="1" />
                    <h3>今天没有待复习的课啦</h3>
                    <p>可以挑一节新课，也可以邀请家人一起看作品。</p>
                    <button @click="tab = 'courses'">去选课</button>
                </div>
                <small
                    >这里收集本年级的数学错题，以及英语、阅读、科学、音乐、兴趣社中需要再练的课。独立完成后会移出今天的列表。</small
                >
            </template>

            <!-- 直接回到对应课的画纸、作品本或旋律编辑器 -->
            <template v-else-if="tab === 'works'">
                <div class="items gallery" v-if="map.works.length">
                    <RouterLink
                        v-for="item in map.works"
                        :key="item.name + item.title"
                        :to="item.link"
                    >
                        <small
                            >{{ item.name }}　{{
                                item.record.tune || item.record.draft || item.record.garden
                                    ? '继续创作'
                                    : '打开作品'
                            }}
                            ›</small
                        >
                        <b>{{ item.title }}</b>
                        <WorkPreview :record="item.record" />
                        <p v-if="item.record.writing">{{ item.record.writing }}</p>
                        <p v-if="item.record.note">{{ item.record.note }}</p>
                        <p v-if="item.record.evidence?.length">{{ item.record.evidence.at(-1) }}</p>
                    </RouterLink>
                </div>
                <div class="blank" v-else>
                    <LessonToy :index="7" />
                    <h3>把第一个发现留在这里吧</h3>
                    <p>画一幅画、编一段旋律，或在作品本里记下观察。</p>
                    <RouterLink class="go" :to="{ name: 'art', query: { year: String(year) } }"
                        >去画一画 ›</RouterLink
                    >
                </div>
                <small>只显示本机当前年级的作品，点开可以接着做。</small>
            </template>

            <!-- 走过的站点可以回看，也允许从感兴趣的环节开始 -->
            <template v-else>
                <div class="island">
                    <b>小岛双挑战</b>
                    <RouterLink v-for="(task, i) in map.island" :key="task.title" :to="task.link">
                        <strong
                            >{{ task.done ? '✓' : i + 1 }} {{ i ? '设计花园' : '供水实验' }}</strong
                        >
                        <small>{{ task.title.split('·').at(-1) }} ›</small>
                    </RouterLink>
                </div>
                <div class="show-heading">
                    <h3>{{ map.stations.at(-1).title }} · 五站一起做</h3>
                    <button class="go" @click="tab = 'show'">小小分享会 ›</button>
                </div>
                <div class="items">
                    <RouterLink
                        class="row station"
                        v-for="(item, i) in map.stations"
                        :key="item.title"
                        :to="item.link"
                    >
                        <em>{{ item.done ? '✓' : i + 1 }}</em
                        ><div
                            ><b>{{ item.name }} · {{ item.title }}</b
                            ><small>{{ item.tip }}</small></div
                        ><span>{{ item.done ? '回看' : '出发' }} ›</span>
                    </RouterLink>
                </div>
            </template>
        </template>
    </CodeDialog>
</template>
<script setup>
    import { ref, computed } from 'vue';

    import LessonToy from '../LessonToy.vue';
    import StudyRoute from './StudyRoute.vue';
    import JourneyShow from './JourneyShow.vue';
    import WorkPreview from './WorkPreview.vue';
    import CodeDialog from '../coding/CodeDialog.vue';

    import { calendarDay } from '@/utils/learning/coach';
    import { goals } from '@/config/curriculum/paths';
    import { yearMap } from '@/services/learning/yearMap';
    import { findTopics } from '@/utils/learning/topicSearch';

    const props = defineProps({ year: { type: Number, required: true }, initial: String });
    const tab = ref(props.initial || 'courses');
    const pending = ref(false);
    const keyword = ref('');
    const map = yearMap(props.year, calendarDay());
    const suggestion =
        map.reviews[0] ||
        map.stations.find((item) => !item.done) ||
        map.groups.flatMap((group) => group.lessons).find((item) => !item.done);
    const emit = defineEmits(['close']);
    const heading = computed(() => {
        if (tab.value === 'show') return '小小分享会 · ' + map.stations.at(-1).title;
        if (tab.value === 'plan') return map.name + ' · 我的路线';
        return map.name + ' · 学习地图';
    });
    const views = computed(() => [
        { id: 'courses', name: '选课' },
        { id: 'review', name: '复习', count: map.reviews.length },
        { id: 'works', name: '作品展', count: map.works.length },
        { id: 'journey', name: '闯关' }
    ]);
    const groups = computed(() => {
        const term = keyword.value.trim();
        const found = new Set(
            findTopics(term, props.year).map((item) => item.id + '/' + item.title)
        );
        const result = [];
        for (const group of map.groups) {
            const matches = group.lessons.filter((item) => {
                if (pending.value && item.done) return false;
                return !term || found.has(group.id + '/' + item.title);
            });
            if (matches.length) result.push({ ...group, matches });
        }
        return result;
    });
</script>
<style scoped lang="scss">
    .year-map.year-map {
        --ink: #234653;
        --gap: 12px;
        --tap: 38px;
        width: min(92vw, 780px);
        font:
            15px/1.4 'Microsoft YaHei',
            sans-serif;
        text-align: left;
        :deep(.inside) {
            box-sizing: border-box;
            max-height: 92dvh;
            display: flex;
            flex-direction: column;
            overflow: auto;
            > * {
                flex-shrink: 0;
            }
        }
        :deep(header button),
        button,
        .go {
            border-radius: var(--control-radius);
            min-height: 38px;
            cursor: pointer;
            color: #255e6c;
            border: 1px solid #cfdfdd;
            background: white;
            font: 700 15px/1.2 sans-serif;
            &:hover {
                border-color: #228479;
            }
            &[aria-pressed='true'] {
                background: #136f62;
                color: white;
                border-color: transparent;
            }
        }
        h3,
        p {
            margin: 0;
        }
        small {
            color: #4c6870;
            display: block;
            font-size: 13px;
        }
        a {
            display: block;
            color: #234653;
            text-decoration: none;
            border-radius: var(--control-radius);
            padding: 10px;
            background: #edf5fc;
            &:hover {
                outline: 2px solid #408b8b;
                outline-offset: -2px;
            }
        }
        .summary {
            display: flex;
            gap: 12px;
            align-items: center;
            padding: 10px 14px;
            background: linear-gradient(115deg, #d7f1ec, #fff0c9);
            border-radius: var(--curve);
            svg {
                width: 63px;
            }
            div {
                flex: 1;
                min-width: 0;
            }
            progress {
                width: 100%;
                height: 11px;
                display: block;
                accent-color: #21856d;
                margin: 4px 0;
            }
        }
        .go {
            display: inline-block;
            color: white;
            background: #136f62;
            text-align: center;
            span {
                display: block;
                font-size: 13px;
                margin-top: 3px;
            }
        }
        .island {
            display: grid;
            grid-template-columns: auto 1fr 1fr;
            gap: 6px;
            align-items: center;
            padding: 9px;
            background: #fff0c9;
            border-radius: 18px;
            a {
                padding: 7px 10px;
                background: #e2f2ff;
                &:last-child {
                    background: #d9f3db;
                }
            }
            @media (max-width: 560px) {
                grid-template-columns: 1fr 1fr;
                padding: 6px;
                b {
                    grid-column: span 2;
                }
                a {
                    padding: 6px;
                }
            }
        }
        .show-heading {
            display: flex;
            gap: 8px;
            justify-content: space-between;
            align-items: center;
            button {
                flex-shrink: 0;
                padding: 6px 12px;
            }
        }
        .views {
            display: grid;
            grid-template-columns: repeat(4, 1fr);
            gap: 5px;
            button {
                padding: 6px 10px;
                span {
                    margin-left: 4px;
                    font-size: 12px;
                }
            }
        }
        .filter {
            display: flex;
            gap: 8px;
            button {
                padding: 6px var(--control-inset);
            }
            input {
                border: 1px solid #c1d4d2;
                border-radius: var(--control-radius);
                flex: 1;
                min-width: 0;
                font-size: 16px;
                padding: 0 10px;
                background: white;
                color: var(--ink);
            }
        }
        .items {
            flex: 0 1 auto;
            overflow-y: auto;
            overscroll-behavior: contain;
            display: grid;
            gap: 12px;
            align-content: start;
            padding-right: 5px;
            max-height: 55dvh;
            min-height: min(106px, 22dvh);
            scrollbar-color: #a5c8c3 transparent;
            h3 {
                display: flex;
                align-items: center;
                gap: 9px;
                margin: 0 0 5px 3px;
            }
            .topics {
                display: grid;
                grid-template-columns: repeat(4, minmax(0, 1fr));
                gap: 6px;
                a {
                    display: grid;
                    align-content: space-between;
                    gap: 5px;
                    &.done {
                        background: #dcf4e9;
                        color: #146854;
                    }
                }
            }
            .row {
                display: flex;
                gap: 10px;
                align-items: center;
                em {
                    background: white;
                    border-radius: 12px;
                    padding: 9px;
                    color: #205e93;
                    font-weight: 700;
                    font-style: normal;
                }
                div {
                    flex: 1;
                }
                span {
                    color: #155f57;
                    font-weight: 700;
                }
                &.station {
                    background: #e0f4e7;
                    em {
                        border-radius: 50%;
                        width: 40px;
                        text-align: center;
                    }
                }
            }
            &.gallery {
                grid-template-columns: repeat(2, minmax(0, 1fr));
                align-items: start;
                a {
                    background: #fff5de;
                    display: grid;
                    gap: 4px;
                    padding: 12px;
                    overflow-wrap: anywhere;
                }
                p {
                    display: -webkit-box;
                    -webkit-line-clamp: 3;
                    -webkit-box-orient: vertical;
                    overflow: hidden;
                }
            }
        }
        .blank {
            text-align: center;
            padding: 10px 0;
            svg {
                width: 93px;
            }
            p {
                margin: 8px 0 14px;
            }
            button {
                padding-inline: 12px;
            }
        }
        @media (max-width: 670px) {
            --gap: 8px;
            width: 96vw;
            font-size: 14px;
            button,
            .go {
                font-size: 13px;
            }
            .summary {
                padding: 10px 8px;
                gap: 5px;
                svg {
                    display: none;
                }
                .go {
                    max-width: 40%;
                    padding: 8px;
                }
            }
            .views button {
                padding: 5px;
            }
            .items {
                .topics {
                    grid-template-columns: repeat(2, minmax(0, 1fr));
                }
                &.gallery {
                    grid-template-columns: 1fr;
                }
            }
        }
        @media (max-height: 525px) {
            :deep(.inside) {
                max-height: none;
            }
            .summary {
                display: none;
            }
            .items {
                max-height: none;
                overflow: visible;
                flex-shrink: 0;
            }
        }
    }
</style>
