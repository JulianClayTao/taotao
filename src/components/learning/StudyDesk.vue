<template>
    <!-- 和书架共用目录，练习入口在切换书架视图后仍可用 -->
    <nav class="study-desk" aria-label="学习计划">
        <RouterLink class="daily" to="/learn/adventure?practice=daily">
            <b>{{ complete ? '今日完成' : '每日五题' }}</b>
            <em>{{ plan.done }} / {{ plan.tasks.length }}</em>
            <small>{{ recommendation }}</small>
            <span class="start"
                >{{ challengeLabel }}<el-icon><Right /></el-icon
            ></span>
        </RouterLink>
        <LessonToy class="reader" :index="10" />
        <div class="quick">
            <RouterLink
                class="resume"
                v-if="previous"
                :to="previous.path"
                :aria-label="
                    ['继续学习', previous.name, previous.detail, previous.platform]
                        .filter(Boolean)
                        .join(' · ')
                "
                :title="previous.detail"
            >
                <el-icon><VideoPlay /></el-icon>
                <span
                    ><b>继续学习</b>
                    <small>{{ previous.detail || previous.name }}</small>
                    <em v-if="previous.platform" class="platform">{{ previous.platform }}</em></span
                >
            </RouterLink>
            <button class="report" aria-haspopup="dialog" @click="open = true">
                <el-icon><Notebook /></el-icon>
                <span><b>成长手册</b><small>近七天 · 家长报告</small></span>
            </button>
        </div>
    </nav>

    <!-- 使用当前浏览器中的完成记录，点击科目能回到课堂 -->
    <CodeDialog v-if="open" class="report-dialog" title="成长手册" @close="open = false">
        <div class="switch" role="group" aria-label="查看记录">
            <button :aria-pressed="!family" @click="family = false">我的足迹</button>
            <button :aria-pressed="family" @click="family = true">家长报告</button>
        </div>

        <section v-if="!family" class="my-week">
            <div class="rank">
                <img src="@/assets/learning/buddy.svg" alt="" />
                <div>
                    <h3>{{ rank.name }}</h3>
                    <p>近七天完成 {{ week.done }} 项 · 学了 {{ activeDays }} 天</p>
                    <progress :value="Math.min(week.done, rank.next)" :max="rank.next"></progress>
                    <small>{{ rank.hint }}</small>
                </div>
            </div>
            <div class="days" aria-label="近七天完成记录">
                <div v-for="(day, i) in week.days" :key="day.day" :class="{ earned: day.count }">
                    <b>{{ day.count ? '★' : '☆' }}</b
                    ><span>{{ i === 6 ? '今天' : deskAction.date(day.day) }}</span>
                    <strong>{{ day.count }} 项</strong>
                </div>
            </div>
            <div class="medals">
                <span
                    v-for="{ label, count } in medals"
                    :key="label"
                    :class="{ earned: week.done >= count }"
                    >{{ week.done >= count ? '✦' : '☆' }} {{ label }}章</span
                >
            </div>
            <h3>{{ complete ? '五题完成啦，明天再来！' : '今天的探险路线' }}</h3>
            <ol class="path">
                <li
                    v-for="(task, i) in plan.tasks"
                    :key="task.id"
                    :class="{ earned: i < plan.done }"
                >
                    <QuestToken :code="deskAction.island(task.id).art" />
                    <span>{{ deskAction.island(task.id).short }}</span>
                    <small>{{ i < plan.done ? '✓ 完成' : levels[task.level] }}</small>
                </li>
            </ol>
            <RouterLink class="launch" to="/learn/adventure?practice=daily">{{
                complete ? '再玩一次' : '出发 · 第 ' + (plan.done + 1) + ' 题 →'
            }}</RouterLink>
        </section>

        <section v-else class="family">
            <p class="summary"
                >近七天完成 <b>{{ week.done }}</b> 项，{{ week.helped }} 项有过答错或提示记录。</p
            >
            <p v-if="!subjects.length">先和孩子选一门喜欢的课，完成一道练习后再来看看吧。</p>
            <div v-else class="subject-list">
                <div class="row"><b>课堂</b><b>完成</b><b>需帮助</b><b>未完成</b></div>
                <RouterLink
                    class="row"
                    v-for="item in subjects"
                    :key="item.course"
                    :to="item.lesson.path"
                >
                    <strong
                        >{{ item.lesson.name }} ›<em v-if="item.lesson.platform" class="platform">{{
                            item.lesson.platform
                        }}</em></strong
                    ><span>{{ item.count }}</span
                    ><span>{{ item.helped }}</span
                    ><span>{{ item.pending }}</span>
                </RouterLink>
            </div>
            <div class="next">
                <h3>陪孩子再试一次</h3>
                <p>{{ suggestion }}</p>
                <RouterLink v-if="trip.reviews.length" to="/learn/adventure?practice=review"
                    >再练错题 · {{ trip.reviews.length }} 题 →</RouterLink
                >
                <RouterLink
                    v-if="practice.length"
                    :to="{ name: 'coding', query: { retry: practice[0] } }"
                    >编程补练 · {{ missions[practice[0]].name }} →</RouterLink
                >
            </div>
            <small>
                <span v-if="week.independent">其中 {{ week.independent }} 项曾独立完成。</span>
                同日同题只计一次，答错后完成仍保留帮助记录。自由绘画按导出的画纸计数，绘画与普通实践按自评计数，花园挑战需两版达标。本机使用者共用记录。
            </small>
        </section>
    </CodeDialog>
</template>
<script setup>
    import { ref, computed, onMounted, onBeforeUnmount } from 'vue';
    import { Right, Notebook, VideoPlay } from '@element-plus/icons-vue';

    import LessonToy from './LessonToy.vue';
    import QuestToken from './QuestToken.vue';
    import CodeDialog from './coding/CodeDialog.vue';

    import { missions } from '@/config/coding';
    import { lessons } from '@/config/learning';
    import { levels, islands } from '@/config/adventure';
    import { calendarDay, practiceList } from '@/utils/learning/coach';
    import { restoreTrip } from '@/services/learning/trip';
    import { loadBook } from '@/services/learning/codeBook';
    import { todayPlan, lastCourse, recentStudy, resumeLesson } from '@/services/learning/studyLog';

    const medals = [
        { label: '萌芽', count: 1 },
        { label: '森林', count: 5 },
        { label: '星光', count: 15 }
    ];
    const extraLessons = new Map([
        ['english.abc', { name: '字母探险', path: '/learn/english?mode=abc' }],
        ['english.listen', { name: '英语听辨', path: '/learn/english?mode=listen' }],
        ['english.talk', { name: '英语对话秀', path: '/learn/english?mode=talk' }]
    ]);
    const open = ref(false);
    const family = ref(false);
    const today = ref(calendarDay());
    const lastId = lastCourse();
    const previous = resumeLesson(lessons.find((item) => item.id === lastId));
    const trip = restoreTrip();
    const practice = practiceList(loadBook());
    let timer;

    const plan = computed(() => todayPlan(today.value));
    const week = computed(() => recentStudy(today.value));
    const activeDays = computed(() => week.value.days.filter((day) => day.count > 0).length);
    const subjects = computed(() =>
        week.value.subjects
            .map((item) => ({
                ...item,
                lesson:
                    extraLessons.get(item.course) ??
                    lessons.find((lesson) => lesson.id === item.course)
            }))
            .filter((item) => item.lesson)
    );
    const complete = computed(() => plan.value.done === plan.value.tasks.length);
    const challengeLabel = computed(() => {
        if (complete.value) return '再练一次';
        return plan.value.done ? '接着挑战' : '开始挑战';
    });
    const recommendation = computed(() => {
        if (complete.value) return '五题都完成啦，明天再来！';
        const task = plan.value.tasks[plan.value.done];
        const next = deskAction.island(task.id);
        return (
            (task.review ? '再练一次' : '下一站') + ' · ' + next.name + ' · ' + levels[task.level]
        );
    });
    const rank = computed(() => {
        const count = week.value.done;
        if (count >= 15) return { name: '星光探险家', next: 15, hint: '近七天集齐了三枚足迹章！' };
        if (count >= 5)
            return {
                name: '森林领航员',
                next: 15,
                hint: '再完成 ' + (15 - count) + ' 项，收下星光章。'
            };
        if (count > 0)
            return {
                name: '小小观察员',
                next: 5,
                hint: '再完成 ' + (5 - count) + ' 项，收下森林章。'
            };
        return { name: '准备好出发了吗？', next: 1, hint: '完成第一题，收下萌芽章。' };
    });
    const suggestion = computed(() => {
        if (trip.reviews.length) return '先让孩子说说解题思路，独立答对后会自动移出闯关错题。';
        if (practice.length) return '从上次卡住的编程关开始，试着一边说方向，一边单步运行。';
        const focus = subjects.value.find((item) => item.helped);
        if (focus) return '一起回到「' + focus.lesson.name + '」，让孩子试着讲一遍刚才的做法。';
        return '选一项孩子喜欢的活动，请孩子当小老师教你一遍。';
    });

    onMounted(() => {
        timer = setInterval(() => {
            today.value = calendarDay();
        }, 30000);
    });
    onBeforeUnmount(() => clearInterval(timer));

    const deskAction = {
        island(id) {
            return islands.find((entry) => entry.id === id);
        },

        date(day) {
            const date = new Date(day * 86400000);
            return date.getUTCMonth() + 1 + '/' + date.getUTCDate();
        }
    };
</script>
<style scoped lang="scss">
    .platform {
        display: block;
        width: fit-content;
        margin-top: 3px;
        background: #ffdc93;
        color: #55331a;
        padding: 2px 4px;
        font: bold 12px/1.2 sans-serif;
        border-radius: 3px;
        white-space: nowrap;
    }
    .study-desk {
        display: flex;
        align-items: center;
        position: relative;
        isolation: isolate;
        gap: clamp(12px, 2vw, 32px);
        padding: clamp(12px, 2.1vh, 32px) clamp(18px, 2.4vw, 36px);
        min-height: clamp(133px, 18.5vh, 210px);
        border-radius: var(--curve);
        overflow: hidden;
        box-shadow: 0 5px 14px #3669540c;
        background: #def4fc;
        &::before {
            content: '';
            position: absolute;
            inset: 0;
            z-index: -2;
            background:
                linear-gradient(95deg, #fff0c5 0%, #fffae4 30%, #fffcdf99 51%, transparent 72%),
                url('@/assets/learning/hills.webp') right 43% / 70% auto no-repeat;
        }
        .reader {
            position: absolute;
            z-index: -1;
            width: 27%;
            height: 94%;
            bottom: 2%;
            right: 11%;
            filter: drop-shadow(0 6px 3px #744f2721);
        }
        a,
        button.report {
            font: inherit;
            text-align: left;
            cursor: pointer;
            &:focus-visible {
                outline: 3px solid #266699;
                outline-offset: 3px;
            }
        }
        .daily {
            display: grid;
            grid-template-columns: auto auto;
            align-items: center;
            gap: 6px 15px;
            justify-content: start;
            b {
                font-size: clamp(24px, 2.1vw, 32px);
                line-height: 1.16;
                color: #613f27;
            }
            small {
                grid-column: span 2;
                font-size: clamp(14px, 1.15vw, 17px);
                color: #775934;
            }
            em {
                justify-self: start;
                background: #fffdf1;
                color: #8a551c;
                padding: 4px 12px;
                border-radius: 7px;
                font: 800 15px/1.4 system-ui;
            }
            .start {
                display: inline-flex;
                width: fit-content;
                align-items: center;
                gap: 12px;
                margin-top: 6px;
                border-radius: var(--control-radius);
                background: #16796a;
                color: #fff;
                padding: 10px 21px;
                box-shadow: 0 3px #0a594f;
                font-size: clamp(15px, 1.2vw, 18px);
                font-weight: 800;
                grid-column: span 2;
            }
            &:is(:hover, :focus-visible) .start {
                background: #0b6054;
            }
        }
        .quick {
            display: flex;
            gap: 12px;
            margin-left: clamp(8px, 2vw, 36px);
            > a,
            button.report {
                display: flex;
                gap: 10px;
                align-items: center;
                padding: clamp(10px, 1.4vw, 20px);
                background: #ffffffeb;
                color: #284753;
                border: 1px solid #fff;
                border-radius: 12px;
                box-shadow: 0 4px 10px #64442012;
                min-height: 80px;
                .el-icon {
                    border-radius: 50%;
                    padding: 8px;
                    font-size: 23px;
                    width: auto;
                    height: auto;
                    background: #ece9ff;
                    color: #6952ae;
                }
                b,
                small {
                    display: block;
                }
                b {
                    font-size: clamp(16px, 1.35vw, 20px);
                }
                small {
                    color: #576771;
                    font-size: 13px;
                    margin-top: 3px;
                }
                &:is(:hover, :focus-visible) {
                    background: #fff;
                    box-shadow: 0 4px 14px #2c4e4228;
                }
            }
            .resume {
                min-width: 0;
                .el-icon {
                    background: #dcf4ea;
                    color: #197969;
                }
                span {
                    min-width: 0;
                }
                small {
                    max-width: 13em;
                    white-space: nowrap;
                    overflow: hidden;
                    text-overflow: ellipsis;
                }
            }
        }
        @media (max-width: 1100px) {
            gap: 13px;
            .quick {
                margin-left: 0;
                gap: 8px;
                > a,
                button.report {
                    gap: 6px;
                    padding: 12px;
                }
            }
            .reader {
                right: 3%;
            }
        }
        @media (max-width: 930px) {
            .quick {
                flex-direction: column;
                > a,
                button.report {
                    padding: 6px 13px;
                    border-radius: 10px;
                    min-height: 48px;
                    .el-icon {
                        font-size: 18px;
                        padding: 5px;
                    }
                    small {
                        font-size: 12px;
                        margin-top: 0;
                    }
                }
            }
            .reader {
                right: 4%;
                width: 32%;
            }
        }
        @media (max-width: 650px) {
            padding: 14px;
            min-height: 0;
            display: grid;
            border-radius: var(--curve);
            &::before {
                background:
                    linear-gradient(95deg, #fff2c8 4%, #fff6d7 37%, transparent 83%),
                    url('@/assets/learning/hills.webp') 72% center / auto 100%;
            }
            .reader {
                grid-row: 1 / 2;
                top: 0;
                right: 1%;
                height: 100%;
                width: 38%;
            }
            .daily {
                gap: 5px 8px;
                b {
                    font-size: 22px;
                }
                em {
                    font-size: 13px;
                    padding: 3px 8px;
                }
                small {
                    font-size: 13px;
                    max-width: 60vw;
                }
                .start {
                    margin-top: 2px;
                    padding: 8px 16px;
                }
            }
            .quick {
                flex-direction: row;
                width: 100%;
                > a,
                button.report {
                    flex: 1;
                    gap: 7px;
                    justify-content: center;
                    padding: 7px 10px;
                    min-height: 41px;
                    b {
                        font-size: 14px;
                    }
                    small {
                        font-size: 12px;
                    }
                }
                button.report small {
                    display: none;
                }
            }
        }
        @media (max-height: 500px) and (min-width: 560px) {
            min-height: 0;
            display: flex;
            padding: 10px 14px;
            .daily {
                b {
                    font-size: 18px;
                }
                small {
                    display: none;
                }
                .start {
                    margin-top: 0;
                    padding: 6px 12px;
                }
            }
            .reader {
                top: auto;
                right: 0;
                height: 86%;
                width: 24%;
                bottom: 6%;
            }
            .quick {
                width: auto;
                flex-direction: row;
                > a,
                button.report {
                    padding: 6px;
                    min-height: 38px;
                    flex: none;
                    b {
                        font-size: 14px;
                    }
                    small,
                    .el-icon {
                        display: none;
                    }
                }
            }
        }
    }
    .report-dialog {
        --ink: #243d51;
        --gap: 12px;
        --tap: 36px;
        text-align: left;
        font:
            15px/1.5 'Microsoft YaHei',
            sans-serif;
        h3,
        p,
        ol {
            margin: 0;
        }
        h3 {
            font-size: 18px;
        }
        small {
            color: #516275;
        }
        a {
            color: #156954;
            text-decoration: none;
            font-weight: 700;
        }
        :deep(button) {
            border-radius: var(--control-radius);
            border: 1px solid #80a698;
            padding: 6px 9px;
            font-size: 15px;
            min-height: 36px;
        }
        .switch {
            display: flex;
            gap: 7px;
            button {
                flex: 1;
                font-weight: 700;
            }
        }
        section {
            display: grid;
            gap: 12px;
        }
        .rank {
            display: flex;
            align-items: center;
            background: linear-gradient(125deg, #ddf4e7, #fff0bd);
            gap: 16px;
            padding: 14px;
            border-radius: 18px;
            img {
                width: 19%;
                max-width: 84px;
            }
            div {
                flex: 1;
            }
            progress {
                width: 100%;
                height: 14px;
                accent-color: #218267;
            }
        }
        .days,
        .path {
            display: grid;
            padding: 0;
            gap: 5px;
            grid-template-columns: repeat(7, minmax(0, 1fr));
            > * {
                display: grid;
                justify-items: center;
                align-items: center;
                padding-block: 6px;
                font-size: 13px;
                background: #edf2f7;
                color: #5a6477;
                border-radius: 12px;
                &.earned {
                    background: #fff1c8;
                    color: #914810;
                }
            }
            b {
                font-size: 21px;
            }
        }
        .medals {
            display: flex;
            gap: 5px;
            span {
                flex: 1;
                text-align: center;
                border-radius: var(--control-radius);
                padding: 6px;
                color: #5b6674;
                background: #e9edf3;
                &.earned {
                    background: #ffe59c;
                    color: #834a09;
                }
            }
        }
        .path {
            grid-template-columns: repeat(5, minmax(0, 1fr));
            .token {
                width: min(12vw, 65px);
            }
        }
        .launch {
            background: #14725c;
            color: white;
            border-radius: 16px;
            padding: 10px;
            text-align: center;
        }
        .summary b {
            font-size: 22px;
            color: #206951;
        }
        .subject-list {
            max-height: 36dvh;
            overflow: auto;
        }
        .row {
            display: grid;
            grid-template-columns: 1.65fr repeat(3, 1fr);
            padding: 8px 0;
            text-align: center;
            border-bottom: 1px solid #d8e5df;
            :first-child {
                text-align: left;
            }
        }
        .next {
            display: grid;
            gap: 5px;
            padding: 12px;
            border-radius: 14px;
            background: #eff6ec;
        }
        @media (max-width: 520px), (max-height: 600px) {
            --gap: 7px;
            font-size: 13px;
            section {
                gap: 7px;
            }
            .days,
            .path {
                gap: 2px;
                > * {
                    font-size: 11px;
                }
            }
            .rank {
                padding: 7px;
                gap: 7px;
            }
            h3 {
                font-size: 16px;
            }
        }
        @media (max-height: 460px) and (min-width: 540px) {
            .my-week {
                grid-template-columns: 1fr 1fr;
                .rank,
                .days {
                    grid-column: 1;
                }
                .medals {
                    display: none;
                }
                h3 {
                    font-size: 14px;
                }
                > h3 {
                    display: none;
                }
                .path {
                    grid-column: 2;
                    grid-row: 1;
                }
                .launch {
                    grid-column: 2;
                    grid-row: 2;
                    align-self: center;
                }
            }
            .family {
                grid-template-columns: 1fr 1fr;
                .summary,
                .subject-list {
                    grid-column: 1;
                }
                .next {
                    grid-row: 1/3;
                    grid-column: 2;
                }
                small {
                    grid-column: span 2;
                }
            }
        }
    }
</style>
