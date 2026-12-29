<template>
    <!-- 同一门课在讲解、练习和回顾时保留对应的作品 -->
    <LessonFrame
        :title="path.title"
        :bookmark="bookmark"
        class="year-room"
        :style="theme"
        tools-label="年级课程"
    >
        <template #settings>
            <div class="routes">
                <select
                    aria-label="选择年级"
                    :value="chapter.id"
                    @change="deskAction.change($event.target.value)"
                >
                    <option v-for="item in chapters" :value="item.id" :key="item.id">{{
                        item.name
                    }}</option>
                </select>
                <button v-if="id === 'english'" @click="deskAction.abc">ABC</button>
                <button @click="notebook = true">作品本</button>
                <button v-if="!creative" @click="deskAction.review" :disabled="!due.length"
                    >复习 {{ due.length }}</button
                >
            </div>
        </template>

        <!-- 主课堂会跟随当前课题创建新实例 -->
        <div class="schoolwork">
            <div class="ribbon"
                ><h2>{{ travelling ? stop + 1 + '/5 · ' : '' }}{{ unit.title }}</h2
                ><button v-if="id === 'english'" class="talk" @click="deskAction.talk"
                    >对话秀</button
                >
                <button v-if="id === 'english'" @click="deskAction.listenGame">听辨</button>
                <button v-if="canSpeak" @click="deskAction.listen">{{
                    speechError ? '重试朗读' : '听讲解'
                }}</button></div
            >
            <div class="lesson-body">
                <template v-if="!finished">
                    <StoryClass
                        v-if="id === 'english' || id === 'reading'"
                        ref="storyPanel"
                        :key="turn"
                        :unit="unit"
                        :grade="grade"
                        :challenge="challenge"
                        :sound="canSpeak"
                        @read="deskAction.speak"
                        @assist="deskAction.retry"
                        @solve="deskAction.complete"
                    />
                    <GardenLab
                        v-else-if="unit.park"
                        ref="activityPanel"
                        :key="turn"
                        :grade="grade"
                        :unit="unit"
                        :record="record"
                        @edit="deskAction.changeWork"
                        @solve="deskAction.complete"
                    />
                    <WaterLab
                        v-else-if="unit.lab === 'reservoir'"
                        ref="activityPanel"
                        :key="turn"
                        :unit="unit"
                        :challenge="challenge"
                        @edit="deskAction.changeWork"
                        @assist="deskAction.retry"
                        @solve="deskAction.complete"
                    />
                    <MotionLab
                        v-else-if="unit.trials"
                        ref="activityPanel"
                        :key="turn"
                        :unit="unit"
                        :challenge="challenge"
                        @edit="deskAction.changeWork"
                        @assist="deskAction.retry"
                        @solve="deskAction.complete"
                    />
                    <CraftLab
                        v-else-if="unit.pattern"
                        ref="activityPanel"
                        :key="turn"
                        :unit="unit"
                        :grade="grade"
                        :challenge="challenge"
                        :record="record"
                        :creating="creating"
                        :saved="saved"
                        @mode="creating = $event"
                        @edit="deskAction.changeWork"
                        @assist="deskAction.retry"
                        @solve="deskAction.complete"
                    />
                    <MusicClass
                        v-else-if="id === 'music'"
                        :compose="compose"
                        :saved="saved"
                        @mode="compose = $event"
                        :key="turn"
                        :unit="unit"
                        :record="record"
                        :challenge="challenge"
                        @edit="deskAction.changeWork"
                        @assist="deskAction.retry"
                        @solve="deskAction.complete"
                    />
                    <ScienceClass
                        @edit="deskAction.changeWork"
                        v-else-if="id === 'laboratory'"
                        :key="turn"
                        :unit="unit"
                        :grade="grade"
                        :challenge="challenge"
                        @assist="deskAction.retry"
                        @solve="deskAction.complete"
                    />
                    <template v-else>
                        <div class="making">
                            <p
                                ><b>{{ unit.domain }}</b> · {{ unit.guide }}</p
                            >
                            <StudioSheet
                                :grid="unit.grid"
                                :title="unit.title"
                                :key="turn"
                                :record="record"
                                @edit="deskAction.changeWork"
                            />
                            <div class="checklist"
                                ><button
                                    v-for="(step, i) in unit.steps"
                                    :key="step"
                                    :aria-pressed="!!(record.checks & (2 ** i))"
                                    @click="deskAction.check(i)"
                                    >{{ record.checks & (2 ** i) ? '✓' : i + 1 }} {{ step }}</button
                                ></div
                            >
                            <footer
                                ><p>{{ unit.project }}</p
                                ><button
                                    class="sunny"
                                    :disabled="record.checks !== 7"
                                    @click="deskAction.complete"
                                    >{{ record.checks === 7 ? '完成自评' : '勾选步骤' }}</button
                                ></footer
                            >
                        </div>
                    </template>
                </template>

                <!-- 让孩子把新学的内容变成作品，再判断是否还要重练 -->
                <div v-else class="reflection">
                    <CraftPreview v-if="record.draft" v-bind="record.draft" />
                    <LessonToy v-else :index="path.toy" />
                    <h3>{{ praise }}</h3>
                    <p>{{ activity }}</p>
                    <div
                        ><button v-if="unit.phrases" @click="deskAction.write">小作家</button>
                        <button v-else-if="!plan || !gardenLink" @click="notebook = true"
                            >记下发现</button
                        ><button v-if="plan && gardenLink" @click="router.push(gardenLink)"
                            >设计花园</button
                        >
                        <button v-if="unit.pattern && !inReview" @click="deskAction.create"
                            >再创作</button
                        >
                        <button v-else @click="deskAction.again">再试一次</button>
                        <button class="sunny" @click="deskAction.next">{{ nextLabel }}</button></div
                    >
                    <small>{{ nextReview }}</small>
                </div>
            </div>
            <small class="notice" role="status" v-if="!saved || speechError">{{
                !saved ? '暂时只在本页保留进度' : speechError
            }}</small>
        </div>

        <template #tools>
            <div class="plan">
                <header
                    ><b>{{ chapter.name }} · {{ path.name }}</b
                    ><strong
                        >★ {{ section.stars.length }} / {{ chapter.keys.length }}</strong
                    ></header
                >
                <p>{{ outcomes[grade][pathIndex] }}</p>
                <div class="switches" v-if="!creative">
                    <button :aria-pressed="!challenge" @click="deskAction.start(false)"
                        >跟着学</button
                    >
                    <button :aria-pressed="challenge" @click="deskAction.start(true)"
                        >自己挑战</button
                    >
                </div>
                <nav
                    ><button
                        v-for="(key, i) in chapter.keys"
                        :key="key"
                        :aria-current="key === section.at ? 'step' : undefined"
                        @click="deskAction.open(key)"
                    >
                        <span>{{ i + 1 }}　{{ key }}</span
                        ><em>{{
                            due.includes(key) ? '复习' : section.stars.includes(key) ? '★' : '›'
                        }}</em>
                    </button></nav
                >
                <select
                    aria-label="选择课题"
                    :value="section.at"
                    @change="deskAction.open($event.target.value)"
                >
                    <option v-for="(key, i) in chapter.keys" :key="key" :value="key"
                        >{{ i + 1 }} · {{ key }}
                        {{
                            due.includes(key) ? '复习' : section.stars.includes(key) ? '★' : ''
                        }}</option
                    >
                </select>
            </div>
        </template>
    </LessonFrame>

    <RolePlay v-if="talking" :grade="grade" :topic="unit.title" @close="talking = false" />
    <ListeningLab v-if="listening" :grade="grade" :topic="unit.title" @close="listening = false" />
    <LetterPlay v-if="letters" @close="letters = false" />

    <!-- 课题笔记按年级与科目保存，切换到旧作品不影响正在做的题 -->
    <CodeDialog v-if="notebook" class="portfolio" title="我的作品本" @close="notebook = false">
        <select aria-label="查看作品" v-model="workTitle"
            ><option v-for="key in chapter.keys" :key="key" :value="key"
                >{{ key }}
                {{
                    section.records[key]?.note ||
                    section.records[key]?.writing ||
                    section.records[key]?.lines?.length ||
                    section.records[key]?.garden ||
                    section.records[key]?.draft ||
                    section.records[key]?.tune ||
                    section.records[key]?.evidence
                        ? '✎'
                        : ''
                }}</option
            ></select
        >
        <!-- 写作和画纸独立存放，换课后从已收录的文本继续 -->
        <nav v-if="workUnit.phrases" aria-label="选择作品类型">
            <button :aria-pressed="writing" @click="writing = true">小作家</button>
            <button :aria-pressed="!writing" @click="writing = false">画纸和笔记</button>
        </nav>
        <StoryWriter
            v-if="workUnit.phrases"
            v-show="writing"
            :visible="writing"
            :key="workTitle"
            :unit="workUnit"
            :text="section.records[workTitle]?.writing || ''"
            :saved="saved"
            @collect="deskAction.changeWork({ writing: $event }, workTitle)"
        />
        <template v-if="!writing || !workUnit.phrases">
            <CraftPreview
                v-if="section.records[workTitle]?.draft"
                v-bind="section.records[workTitle].draft"
                class="sketch"
            />
            <div class="observations" v-if="section.records[workTitle]?.evidence"
                ><strong>我的实验记录</strong
                ><p v-for="(line, i) in section.records[workTitle].evidence" :key="i">{{
                    line
                }}</p></div
            >
            <p>{{ workUnit.project || transfer[grade] }}</p>
            <StudioSheet
                :start-writing="
                    !!section.records[workTitle]?.note && !section.records[workTitle]?.lines?.length
                "
                :key="workTitle"
                :title="workTitle"
                :record="section.records[workTitle] || {}"
                @edit="deskAction.changeWork($event, workTitle)"
            />
            <small>{{
                saved ? '随时保存在本机 · 可以画下来或写下来' : '未能保存，仅在本页保留'
            }}</small>
        </template>
    </CodeDialog>
</template>
<script setup>
    import { ref, watch, computed } from 'vue';
    import { useRoute, useRouter } from 'vue-router';

    import CraftLab from './CraftLab.vue';
    import RolePlay from './RolePlay.vue';
    import WaterLab from './WaterLab.vue';
    import GardenLab from './GardenLab.vue';
    import MotionLab from './MotionLab.vue';
    import LessonToy from '../LessonToy.vue';
    import LetterPlay from './LetterPlay.vue';
    import MusicClass from './MusicClass.vue';
    import StoryClass from './StoryClass.vue';
    import StoryWriter from './StoryWriter.vue';
    import StudioSheet from './StudioSheet.vue';
    import LessonFrame from '../LessonFrame.vue';
    import CraftPreview from './CraftPreview.vue';
    import ListeningLab from './ListeningLab.vue';
    import ScienceClass from './ScienceClass.vue';
    import CodeDialog from '../coding/CodeDialog.vue';

    import { useLessonVoice } from '@/hooks/useLessonVoice';
    import { calendarDay } from '@/utils/learning/coach';
    import { paths, outcomes, transfer, validYear, lessonLink } from '@/config/curriculum/paths';
    import { useLessonProgress } from '@/hooks/useLessonProgress';
    import { saveYear, selectedYear } from '@/services/learning/years';
    import { schedule, dueTitles, nextLesson, routeYears } from '@/utils/learning/curriculum';
    import { routeHome } from '@/utils/learning/studyRoute';
    import { journeys } from '@/config/curriculum/journeys';
    import { recordStudy } from '@/services/learning/studyLog';

    const route = useRoute();
    const router = useRouter();
    const id = route.name;
    const creative = ['art', 'projects'].includes(id);
    const pathIndex = paths.findIndex((item) => item.id === id);
    const path = paths[pathIndex];

    const chapters = routeYears(id);
    const { section, position, chapter, saved, progressAction } = useLessonProgress(id, chapters);
    const { canSpeak, speechError, voiceAction } = useLessonVoice();
    const activityPanel = ref(null);
    const storyPanel = ref(null);
    const writing = ref(false);
    const turn = ref(0);
    const challenge = ref(false);
    const helped = ref(false);
    const finished = ref(false);
    const compose = ref(false);
    const creating = ref(false);
    const talking = ref(false);
    const listening = ref(false);
    const letters = ref(false);
    const notebook = ref(false);
    const workTitle = ref('');
    const today = ref(calendarDay());
    const grade = computed(() => Number(chapter.value.id));
    const trail = computed(() => journeys[grade.value]);
    const stop = computed(() => {
        const value = route.query.trip;
        return typeof value === 'string' && /^[0-4]$/.test(value) ? Number(value) : -1;
    });
    const travelling = computed(() => {
        const item = trail.value[stop.value];
        return item && id === item[0] && section.value.at === item[1];
    });
    const bookmark = computed(() => {
        const year = chapter.value.id;
        const title = section.value.at;
        const place = { year, title, topic: title };
        if (travelling.value) place.trip = String(stop.value);
        if (challenge.value) {
            const review = route.query.mode === 'review' && route.query.topic === title;
            place.mode = review ? 'review' : 'challenge';
        }
        if (creating.value || compose.value) place.mode = 'create';
        return place;
    });
    const theme = computed(() => ({
        '--tint': path.tint,
        '--accent': path.ink,
        '--wash': '#fffae7'
    }));
    const unit = computed(() => chapter.value.units[position.value]);
    const workUnit = computed(
        () => chapter.value.units[chapter.value.keys.indexOf(workTitle.value)]
    );
    const record = computed(() => section.value.records[section.value.at] || {});
    const due = computed(() => dueTitles(section.value, today.value));
    const activity = computed(() =>
        travelling.value ? trail.value[stop.value][2] : unit.value.project || transfer[grade.value]
    );
    const nextKey = computed(() => nextLesson(section.value, chapter.value));
    const plan = computed(() => routeHome(route.query, grade.value, section.value.at));
    const inReview = computed(() => plan.value?.query.map === 'review');
    const starReview = computed(() => inReview.value && route.query.plan === 'stars');
    const praise = computed(() => {
        if (starReview.value && challenge.value && !helped.value) return '★ 摘到星星啦！';
        if (inReview.value && !challenge.value) return '跟着学完啦！';
        if (unit.value.park) return '两版设计都达标啦！';
        if (creative) return '作品自评完成';
        return helped.value ? '跟着提示完成啦' : '独立完成啦！';
    });
    const gardenLink = computed(() => {
        if (unit.value.lab !== 'reservoir') return null;
        const next = routeYears('projects')[grade.value].units.find((item) => item.park);
        return next ? lessonLink('projects', grade.value, next.title) : null;
    });
    const nextLabel = computed(() => {
        if (inReview.value) return '回到摘星页';
        if (plan.value) return '回我的路线';
        if (route.query.mode === 'review' && route.query.topic === section.value.at)
            return '回学习地图';
        if (travelling.value) return stop.value === 4 ? '小小分享会 ›' : '下一站 ›';
        if (gardenLink.value) return '设计花园 ›';
        if (nextKey.value) return '下一课 ›';
        if (grade.value < 6) return '下一年级';
        return '回学习馆';
    });
    const nextReview = computed(() => {
        if (creative) return '请家人看作品，听一条建议，再改一处。';
        if (starReview.value && (helped.value || !challenge.value))
            return '点「再试一次」，独立完成就能摘星。';
        const days = record.value.due - today.value;
        return days > 0
            ? days + ' 天后再来，看看还能不能自己完成。'
            : '这课已加入复习，下次试着独立完成。';
    });

    watch(
        () => [route.query.year, route.query.trip, route.query.topic, route.query.mode],
        ([requested]) => {
            if (route.name !== id) return;
            const year = validYear(requested) ? requested : selectedYear();
            const item = journeys[year][stop.value];
            const { topic, mode } = route.query;
            const direct = !item && chapters[Number(year)].keys.includes(topic);
            const key = item?.[0] === id ? item[1] : topic;
            progressAction.open(year, key);
            voiceAction.stop();
            challenge.value =
                (direct || travelling.value) && !creative && ['review', 'challenge'].includes(mode);
            const showWork = direct && mode === 'work';
            const resume = (direct || travelling.value) && mode === 'create';
            compose.value = id === 'music' && (resume || (showWork && !!record.value.tune));
            const hasDraft = record.value.draft || record.value.scratch;
            creating.value = !!unit.value.pattern && (resume || (showWork && !!hasDraft));
            notebook.value = showWork && !unit.value.park && !compose.value && !creating.value;
            writing.value = notebook.value && !!record.value.writing;
            letters.value = id === 'english' && mode === 'abc';
            talking.value = id === 'english' && mode === 'talk';
            listening.value = id === 'english' && mode === 'listen';
            today.value = calendarDay();
            saveYear(year);
            workTitle.value = section.value.at;
            turn.value++;
            finished.value = false;
            helped.value = false;
        },
        { immediate: true }
    );
    watch(notebook, (value) => {
        if (value) {
            workTitle.value = section.value.at;
            voiceAction.stop();
        } else writing.value = false;
    });
    const deskAction = {
        write() {
            writing.value = true;
            notebook.value = true;
        },
        listenGame() {
            voiceAction.stop();
            listening.value = true;
        },
        talk() {
            voiceAction.stop();
            talking.value = true;
        },
        abc() {
            voiceAction.stop();
            letters.value = true;
        },
        change(year) {
            if (!validYear(year)) return;
            progressAction.open(year);
            saveYear(year);
            deskAction.start(false);
            router.replace({ query: { year } });
        },
        open(title) {
            if (route.query.topic || route.query.trip !== undefined || route.query.mode) {
                router.replace({
                    query: {
                        year: chapter.value.id,
                        topic: title,
                        mode: challenge.value ? 'challenge' : undefined
                    }
                });
                if (title !== section.value.at) return;
            }
            progressAction.open(chapter.value.id, title);
            deskAction.start(challenge.value);
        },
        start(test) {
            voiceAction.stop();
            finished.value = false;
            challenge.value = test;
            compose.value = false;
            creating.value = false;
            helped.value = false;
            notebook.value = false;
            today.value = calendarDay();
            turn.value++;
        },
        speak(text, slow = false) {
            voiceAction.play(text, false, 'en-US', slow ? 0.62 : 0.88);
        },
        listen() {
            if (storyPanel.value?.speech) {
                voiceAction.play(storyPanel.value.speech);
                return;
            }
            if (!finished.value && activityPanel.value) {
                voiceAction.play(activityPanel.value.speech);
                return;
            }
            const item = unit.value;
            const words = [item.guide, ...(item.steps || []), item.question].filter(Boolean);
            if (item.lines) words.splice(1, 0, ...item.lines);
            voiceAction.play(finished.value ? activity.value : words.join('。'));
        },
        changeWork(patch, title = section.value.at) {
            const rows = section.value.records;
            rows[title] = { ...rows[title], ...patch };
        },
        check(index) {
            deskAction.changeWork({ checks: (record.value.checks || 0) ^ (2 ** index) });
        },
        retry() {
            if (helped.value) return;
            helped.value = true;
            today.value = calendarDay();
            const row = { ...record.value };
            schedule(row, false, today.value);
            deskAction.changeWork(row);
            progressAction.retry();
        },
        complete() {
            if (finished.value) return;
            voiceAction.stop();
            today.value = calendarDay();
            if (!creative) {
                const row = { ...record.value };
                // 摘星时允许先切回跟学，完成跟学后原题仍待独立挑战。
                const independent = !helped.value && (!inReview.value || challenge.value);
                schedule(row, independent, today.value);
                deskAction.changeWork(row);
                recordStudy(
                    id,
                    chapter.value.id + '-' + section.value.at,
                    independent ? 'independent' : 'guided'
                );
            }
            progressAction.earn();
            finished.value = true;
        },
        review() {
            if (!due.value.length) return;
            if (route.query.topic || route.query.trip !== undefined) {
                router.replace({
                    query: { year: chapter.value.id, topic: due.value[0], mode: 'review' }
                });
                if (due.value[0] !== section.value.at) return;
            }
            progressAction.open(chapter.value.id, due.value[0]);
            deskAction.start(true);
        },
        create() {
            deskAction.start(false);
            creating.value = true;
        },
        again() {
            deskAction.start(!creative);
        },
        next() {
            if (plan.value) return router.push(plan.value);
            if (route.query.mode === 'review' && route.query.topic === section.value.at) {
                return router.push({
                    path: '/learn',
                    query: { year: chapter.value.id, map: 'review' }
                });
            }
            if (travelling.value) {
                const index = stop.value + 1;
                const next = trail.value[index];
                if (!next)
                    return router.push({
                        path: '/learn',
                        query: { map: 'show', year: chapter.value.id }
                    });
                return router.push({
                    name: next[0],
                    query: { year: chapter.value.id, trip: String(index) }
                });
            }
            if (gardenLink.value) return router.push(gardenLink.value);
            if (nextKey.value) deskAction.open(nextKey.value);
            else if (grade.value < 6) deskAction.change(String(grade.value + 1));
            else router.push('/learn');
        }
    };
</script>
<style scoped lang="scss">
    .year-room.school.activity {
        :deep(.lesson-main) {
            overflow: hidden;
        }
        :deep(.lesson-heading h1) {
            font-size: clamp(19px, 2.1vw, 32px);
        }
        .routes select {
            min-width: 6.5em;
        }
        button:disabled {
            opacity: 0.55;
        }
        .schoolwork,
        .plan {
            height: 100%;
            display: grid;
            gap: var(--gap);
            min-width: 0;
        }
        .schoolwork {
            grid-template: auto minmax(0, 1fr) / minmax(0, 1fr);
            position: relative;
            .ribbon {
                h2 {
                    font-size: clamp(18px, 2.1vw, 30px);
                    margin: 0;
                }
                .talk {
                    margin-left: auto;
                    color: #105574;
                    background: #d8f3ff;
                    white-space: nowrap;
                }
                button {
                    flex-shrink: 0;
                }
            }
            .notice {
                position: absolute;
                left: 40%;
                top: 0;
                background: #fff2ba;
                z-index: 3;
                border-radius: 8px;
                padding: 3px;
            }
            .lesson-body {
                min-height: 0;
                min-width: 0;
                container-type: size;
            }
        }
        .plan {
            grid-template: auto auto auto minmax(0, 1fr) / minmax(0, 1fr);
            align-content: start;
            header,
            nav button,
            .switches {
                display: flex;
                align-items: center;
                gap: 6px;
                justify-content: space-between;
            }
            header {
                font-size: clamp(15px, 1.4vw, 22px);
                strong {
                    color: var(--accent);
                }
            }
            p {
                font-size: clamp(14px, 1.15vw, 18px);
                color: #526b71;
            }
            .switches button {
                flex: 1;
                padding-inline: var(--control-inset);
                white-space: nowrap;
            }
            nav {
                grid-row: 4;
                display: grid;
                grid-auto-rows: minmax(0, 1fr);
                gap: 7px;
                button {
                    min-height: 0;
                    text-align: left;
                    font-size: clamp(14px, 1.2vw, 20px);
                    em {
                        font-style: normal;
                        font-size: 0.82em;
                    }
                }
            }
            select {
                display: none;
                min-width: 0;
            }
        }
        .making,
        .reflection {
            height: 100%;
            display: grid;
            gap: var(--gap);
            text-align: center;
            align-content: center;
            p {
                font-size: clamp(14px, 1.35vw, 22px);
            }
        }
        .making {
            grid-template: auto minmax(0, 1fr) auto auto/minmax(0, 1fr);
            .checklist,
            footer {
                display: flex;
                align-items: center;
                gap: var(--gap);
            }
            .checklist button {
                flex: 1;
                align-self: stretch;
                padding-inline: 4px;
            }
            footer {
                justify-content: space-between;
                button {
                    flex-shrink: 0;
                }
            }
        }
        .reflection {
            justify-items: center;
            border-radius: var(--curve);
            padding: 8px;
            background: radial-gradient(white, var(--tint));
            svg {
                width: min(35cqh, 55cqw);
            }
            h3 {
                font-size: clamp(18px, 2vw, 29px);
            }
            div {
                display: flex;
                flex-wrap: wrap;
                justify-content: center;
                gap: 8px;
            }
        }
        @media (max-height: 680px), (max-width: 850px) {
            .plan {
                grid-template: auto auto auto auto/minmax(0, 1fr);
                align-content: center;
                nav {
                    display: none;
                }
                select {
                    display: flex;
                    width: 100%;
                }
            }
        }
        @media (max-width: 760px) and (min-height: 521px), (max-width: 480px) {
            .schoolwork .ribbon {
                gap: 4px;
                h2 {
                    font-size: clamp(14px, 4.5vw, 18px);
                }
                button {
                    font-size: 13px;
                    padding-inline: clamp(7px, 2.2vw, 12px);
                }
            }
            .plan {
                display: flex;
                flex-wrap: wrap;
                gap: 6px;
                align-items: center;
                p,
                header {
                    display: none;
                }
                select {
                    // 课题名过长时独占一行，让两侧留白和箭头位置保持不变。
                    flex: 1 0 max-content;
                    width: auto;
                    font-size: 13px;
                }
                .switches {
                    flex-grow: 1;
                    button {
                        flex: 1 0 auto;
                        padding-inline: clamp(7px, 2.4vw, 12px);
                        font-size: 13px;
                    }
                }
            }
        }
        @media (max-height: 520px) and (min-width: 481px) {
            &.school.activity :deep(.lesson-heading h1) {
                display: none;
            }
            &.school.activity :deep(.lesson-spread) {
                grid-template-columns: minmax(0, 1fr);
            }
            &.school.activity :deep(.lesson-spread .lesson-side) {
                padding: 0;
                background: transparent;
                position: absolute;
                right: 6px;
                top: 6px;
            }
            :deep(.sheet) {
                position: relative;
            }
            &.school.activity .routes {
                justify-self: start;
                margin-left: 99px;
                button {
                    font-size: 12px;
                    padding-inline: clamp(5px, 1.1vw, 10px);
                }
                select {
                    font-size: 12px;
                }
            }
            .plan {
                display: flex;
                align-items: center;
                gap: 5px;
                p,
                header {
                    display: none;
                }
                select {
                    width: clamp(194px, 28vw, 250px);
                    font-size: 12px;
                }
                .switches {
                    gap: 4px;
                    button {
                        font-size: 12px;
                        flex: 1 0 auto;
                        padding-inline: clamp(5px, 1vw, 10px);
                    }
                }
            }
            .schoolwork .ribbon {
                h2 {
                    font-size: 15px;
                }
                button {
                    min-height: 24px;
                    font-size: 12px;
                }
            }
            .reflection {
                gap: 4px;
                svg {
                    width: 25cqh;
                }
            }
        }
        // 短横屏放不下两组切换键时，把课题选择移回底栏。
        @media (min-width: 481px) and (max-width: 680px) and (max-height: 520px) {
            &.school.activity :deep(.lesson-spread) {
                grid-template-rows: minmax(0, 1fr) auto;
            }
            &.school.activity :deep(.lesson-spread .lesson-side) {
                position: static;
            }
            .plan select {
                flex: 1;
            }
        }
        @container (max-height:380px) {
            .making {
                gap: 5px;
                p,
                .checklist button,
                footer button {
                    font-size: 12px;
                }
            }
            .reflection {
                gap: 4px;
                button {
                    padding-inline: 6px;
                    font-size: 13px;
                }
            }
        }
    }
    .portfolio {
        --gap: 10px;
        --tap: 36px;
        --ink: #23434b;
        --accent: #246e66;
        --tint: #d2f2ec;
        nav {
            display: flex;
            gap: 8px;
            button {
                flex: 1;
                background: #fff7e6;
                border: 1px solid #dfd2b6;
                color: #714828;
                padding: 6px 12px;
                cursor: pointer;
                &[aria-pressed='true'] {
                    background: var(--accent);
                    color: white;
                    border-color: var(--accent);
                }
            }
        }
        @media (max-height: 660px) {
            --gap: 6px;
            select,
            nav button {
                min-height: 32px;
                font-size: 14px;
            }
            :deep(.inside) {
                padding: 9px;
            }
        }
        .sketch {
            height: 140px;
            width: 100%;
        }
        .observations {
            padding: 10px;
            border-radius: 14px;
            background: #e2f3ff;
            font-size: 14px;
        }
        :deep(.studio) {
            height: clamp(250px, 50dvh, 450px);
        }
        select,
        button {
            min-height: 36px;
            font-size: 16px;
            border-radius: var(--control-radius);
        }
    }
</style>
