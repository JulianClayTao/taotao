<template>
    <!-- 年级内可按课学习，也可以随时开始或退出一轮闯关 -->
    <section class="primary-desk">
        <article class="blackboard">
            <header>
                <div class="levels" v-if="!queue.length">
                    <button
                        v-for="(name, i) in difficulties"
                        :key="name"
                        :aria-pressed="task.level === i"
                        @click="deskAction.open(task.grade, task.lesson, i)"
                        >{{ name }}{{ earned.has(lessons[task.lesson][i].key) ? ' ★' : '' }}</button
                    >
                </div>
                <div v-else class="run"
                    ><strong
                        >{{ review ? '错题重练' : '五题闯关' }} · {{ current + 1 }}/{{
                            queue.length
                        }}</strong
                    ><button @click="deskAction.exit">退出</button></div
                >
                <button v-if="canSpeak && sound" :title="speechError" @click="deskAction.listen">{{
                    speechError ? '重试听题' : '听题'
                }}</button>
                <button :aria-pressed="sound" @click="emit('sound')"
                    >声音{{ sound ? '开' : '关' }}</button
                >
            </header>

            <!-- 同一块讲台在讲解、尝试和回顾之间切换 -->
            <template v-if="!finished">
                <h2
                    ><span>{{ task.title }}</span
                    >{{ task.question }}</h2
                >
                <div class="stage">
                    <MathExperiment
                        v-if="experiment"
                        :key="turn"
                        :visual="task.visual"
                        @assist="deskAction.assist"
                        @read="emit('read', $event)"
                    />
                    <GradeModel
                        v-else
                        :key="turn"
                        :visual="task.visual"
                        @read="emit('read', $event)"
                    />
                </div>
                <div class="answers">
                    <button
                        v-for="answer in choices"
                        :key="answer"
                        :class="{ wrong: miss === answer, win: solved && answer === solution }"
                        :disabled="solved"
                        @click="deskAction.answer(answer)"
                        >{{ answer }}</button
                    >
                </div>
                <footer :class="{ solved }">
                    <p role="status">{{ feedback }}</p>
                    <button v-if="solved" class="sunny" @click="deskAction.next">{{
                        nextLabel
                    }}</button>
                    <button v-else @click="deskAction.help">{{ helpText }}</button>
                </footer>
            </template>

            <!-- 一次通过数与反复尝试后摘星分开记录 -->
            <section v-else class="result">
                <img src="@/assets/learning/buddy.svg" alt="" />
                <h2>{{ firstTry === queue.length ? '全部独立完成！' : '坚持到了终点！' }}</h2>
                <strong>独立答对 {{ firstTry }} / {{ queue.length }} 题</strong>
                <p>{{
                    pending.length
                        ? '还有 ' + pending.length + ' 题，试试不用提示再做一次。'
                        : '这个年级没有待复习的错题啦。'
                }}</p>
                <div
                    ><button @click="deskAction.exit">回课堂</button
                    ><button class="sunny" @click="deskAction.start(!!pending.length)">{{
                        pending.length ? '错题重练' : '再闯一轮'
                    }}</button></div
                >
            </section>
        </article>

        <!-- 大屏显示课程目录，窄屏用带进度的下拉列表 -->
        <aside class="book">
            <div class="pick">
                <select
                    aria-label="选择年级"
                    :value="task.grade"
                    @change="deskAction.chooseGrade(Number($event.target.value))"
                >
                    <option v-for="(grade, i) in gradeBooks" :key="grade.name" :value="i">{{
                        grade.name
                    }}</option>
                </select>
                <select
                    aria-label="选择课程"
                    :value="task.lesson"
                    @change="deskAction.open(task.grade, Number($event.target.value), task.level)"
                >
                    <option v-for="(lesson, i) in lessons" :key="lesson[0].title" :value="i"
                        >{{ lesson[0].title }}{{ counts[i] === 3 ? ' ✓' : '' }}</option
                    >
                </select>
                <strong v-if="temporary" role="status">暂未保存</strong
                ><strong v-else>★ {{ total }} / {{ lessons.length * difficulties.length }}</strong>
            </div>
            <progress
                :max="lessons.length * difficulties.length"
                :value="total"
                aria-label="本年级进度"
            />
            <nav aria-label="课程目录">
                <button
                    v-for="(lesson, i) in lessons"
                    :key="lesson[0].title"
                    :aria-current="i === task.lesson ? 'step' : undefined"
                    @click="deskAction.open(task.grade, i, task.level)"
                    ><span>{{ lesson[0].title }}</span
                    ><small>{{ counts[i] }}/3</small></button
                >
            </nav>
            <div v-if="!queue.length" class="games">
                <button class="sunny" @click="deskAction.start(false)">五题闯关</button>
                <button :disabled="!pending.length" @click="deskAction.start(true)"
                    >错题重练 {{ pending.length }}</button
                >
            </div>
            <strong v-else class="tally"
                >{{ review ? '复习' : difficulties[task.level] }} · 独立答对
                {{ firstTry }} 题</strong
            >
        </aside>
    </section>
</template>
<script setup>
    import { ref, watch, computed, shallowRef } from 'vue';

    import GradeModel from './GradeModel.vue';
    import MathExperiment from './MathExperiment.vue';

    import { gradeBooks, difficulties } from '@/config/primaryMath';
    import { shuffled } from '@/utils/games/session';
    import {
        gradeRound,
        gradeTasks,
        gradeUnits,
        gradeVoice,
        mathSpeech
    } from '@/utils/learning/gradePlan';

    const props = defineProps({
        section: { type: Object, required: true },
        sound: Boolean,
        canSpeak: Boolean,
        speechError: String,
        temporary: Boolean
    });
    const queue = shallowRef([]);
    const review = ref(false);
    const current = ref(0);
    const turn = ref(0);
    const miss = ref('');
    const hint = ref(0);
    const solved = ref(false);
    const finished = ref(false);
    const firstTry = ref(0);
    const choices = shallowRef([]);
    const emit = defineEmits(['open', 'read', 'sound', 'earn', 'retry', 'review']);
    const task = computed(() => gradeTasks.find((item) => item.key === props.section.at));
    const experiment = computed(
        () =>
            Array.isArray(task.value.visual) &&
            ['balance', 'compare', 'pour'].includes(task.value.visual[0])
    );
    const solution = computed(() => task.value.options[0]);
    const earned = computed(() => new Set(props.section.stars));
    const lessons = computed(() => gradeUnits[task.value.grade]);
    const counts = computed(() =>
        lessons.value.map((lesson) => lesson.filter((item) => earned.value.has(item.key)).length)
    );
    const total = computed(() => counts.value.reduce((sum, n) => sum + n, 0));
    const pending = computed(() =>
        lessons.value.flat().filter((item) => props.section.review.includes(item.key))
    );

    const methodVisible = computed(() => hint.value || (!queue.value.length && !task.value.level));
    const feedback = computed(() => {
        if (solved.value) return '✓ ' + task.value.reason;
        if (hint.value === 2) return solution.value + '。' + task.value.reason;
        if (miss.value) return '再想想。' + task.value.tip;
        if (methodVisible.value) return task.value.tip;
        if (queue.value.length) return '试试独立完成。需要帮助时点「学一学」。';
        return '先自己试一试，也可以点「学一学」看方法。';
    });
    const helpText = computed(() => {
        if (hint.value === 2) return '看方法';
        return miss.value || methodVisible.value ? '看解法' : '学一学';
    });
    const nextLabel = computed(() => {
        if (queue.value.length)
            return current.value + 1 === queue.value.length ? '看成绩' : '下一题';
        if (task.value.level < difficulties.length - 1)
            return '试试' + difficulties[task.value.level + 1];
        return task.value.lesson === lessons.value.length - 1 ? '本级闯关' : '下一课';
    });
    watch(
        turn,
        () => {
            choices.value = shuffled(task.value.options);
        },
        { immediate: true }
    );
    const deskAction = {
        show(item) {
            emit('read', '');
            emit('open', item.key);

            turn.value++;
            hint.value = 0;
            miss.value = '';
            solved.value = false;
            finished.value = false;
        },

        open(grade, lesson, level) {
            queue.value = [];
            deskAction.show(gradeUnits[grade][lesson][level]);
        },

        chooseGrade(grade) {
            const list = gradeTasks.filter(
                (item) => item.grade === grade && item.level === task.value.level
            );
            queue.value = [];
            deskAction.show(list.find((item) => !earned.value.has(item.key)) ?? list[0]);
        },

        start(replay) {
            review.value = replay;
            queue.value = replay
                ? shuffled(pending.value)
                : gradeRound(task.value.grade, task.value.level, earned.value);
            current.value = 0;
            firstTry.value = 0;
            deskAction.show(queue.value[0]);
        },

        exit() {
            queue.value = [];
            deskAction.show(task.value);
        },

        listen() {
            emit(
                'read',
                finished.value
                    ? '独立答对' + firstTry.value + '题。'
                    : gradeVoice(task.value, choices.value)
            );
        },

        help() {
            if (helpText.value === '看解法') deskAction.assist();
            else hint.value = 1;
            emit('read', mathSpeech(feedback.value));
        },

        assist() {
            if (solved.value) return;
            hint.value = 2;
            emit('review', true);
        },

        answer(value) {
            if (solved.value) return;
            if (value !== solution.value) {
                miss.value = value;
                emit('retry');
                emit('review', true);
            } else {
                solved.value = true;
                if (!miss.value && !hint.value) {
                    if (queue.value.length) firstTry.value++;
                    emit('review', false);
                }
                emit('earn');
            }
            emit('read', mathSpeech(feedback.value));
        },

        next() {
            if (queue.value.length) {
                if (current.value + 1 === queue.value.length) {
                    finished.value = true;
                    deskAction.listen();
                } else {
                    current.value++;
                    deskAction.show(queue.value[current.value]);
                }
                return;
            }
            const { grade, lesson, level } = task.value;
            if (level + 1 < difficulties.length) deskAction.open(grade, lesson, level + 1);
            else if (lesson + 1 < lessons.value.length) deskAction.open(grade, lesson + 1, 0);
            else deskAction.start(false);
        }
    };
</script>
<style scoped lang="scss">
    section.primary-desk {
        height: 100%;
        display: grid;
        gap: var(--gap);
        grid-template-columns: minmax(0, 1fr) clamp(295px, 30%, 392px);
        grid-template-rows: minmax(0, 1fr);
        button,
        select {
            padding: 4px 8px;
            font-size: clamp(14px, 1.2vw, 18px);
        }
        .blackboard {
            display: grid;
            gap: var(--gap);
            grid-template-rows: auto auto minmax(0, 1fr) auto auto;
            min-height: 0;
            header,
            .levels,
            .run,
            .answers,
            footer {
                display: flex;
                align-items: center;
                gap: var(--gap);
            }
            .levels,
            .run {
                margin-right: auto;
            }
            h2 {
                font: 800 clamp(18px, 2vw, 30px)/1.35 var(--type);
                text-align: center;
                margin: 0;
                span {
                    display: inline-block;
                    vertical-align: middle;
                    margin-right: 0.6em;
                    border-radius: 40px;
                    background: #fff0c9;
                    font-size: 0.66em;
                    color: #86501c;
                    padding: 0.3em 0.7em;
                }
            }
            .stage {
                min-height: 0;
                container-type: size;
                position: relative;
                display: grid;
                place-items: center;
                grid-template: minmax(0, 1fr) / minmax(0, 1fr);
                border-radius: var(--curve);
                background:
                    linear-gradient(#ffffff3d, #fffcec2e),
                    url('@/assets/learning/hills.webp') center/cover;
                overflow: hidden;
                &:has(> svg),
                &:has(> .experiment),
                &:has(> .story) {
                    background:
                        radial-gradient(ellipse at center, #fffefa 10%, #fffff0da 61%, #fff9),
                        url('@/assets/learning/hills.webp') center/cover;
                }
            }
            .answers {
                align-items: stretch;
                button {
                    flex: 1;
                    padding: 6px 3px;
                    font-size: clamp(18px, 2vw, 30px);
                    &.wrong {
                        background: #ffedcc;
                        border: 2px dashed #b05910;
                    }
                    &.win {
                        background: var(--accent);
                        color: white;
                        opacity: 1;
                    }
                }
            }
            footer {
                justify-content: space-between;
                background: #e9f6f2;
                border-radius: 16px;
                padding: 8px 10px;
                &.solved {
                    background: #fff3d2;
                }
                p {
                    font-size: clamp(15px, 1.35vw, 21px);
                    line-height: 1.45;
                    font-weight: 700;
                    margin: 0;
                }
                button {
                    flex-shrink: 0;
                }
            }
            .result {
                grid-row: 2/-1;
                display: grid;
                place-items: center;
                align-content: center;
                gap: var(--gap);
                background:
                    linear-gradient(#ffffffe0, #ffffefb0),
                    url('@/assets/learning/hills.webp') center/cover;
                border-radius: var(--curve);
                text-align: center;
                img {
                    width: min(24vw, 23vh);
                }
                p {
                    margin: 0;
                }
                strong {
                    font-size: clamp(17px, 2vw, 32px);
                    color: var(--accent);
                }
                div {
                    display: flex;
                    gap: var(--gap);
                }
            }
        }
        .book {
            display: grid;
            grid-template-rows: auto auto minmax(0, 1fr) auto;
            gap: var(--gap);
            padding: var(--pad);
            border-radius: var(--curve);
            background: #eff8f2;
            .pick,
            .games {
                display: flex;
                align-items: center;
                gap: var(--gap);
                justify-content: space-between;
            }
            .pick {
                strong {
                    color: #9b510a;
                    font-size: clamp(14px, 1.4vw, 21px);
                }
                select:first-child {
                    min-width: 45%;
                    font-weight: 800;
                }
                select + select {
                    display: none;
                }
            }
            progress {
                width: 100%;
                height: 10px;
                accent-color: var(--accent);
            }
            nav {
                display: grid;
                gap: clamp(4px, 1vh, 10px);
                grid-template-columns: repeat(2, minmax(0, 1fr));
                grid-template-rows: repeat(8, minmax(0, 1fr));
                button {
                    display: flex;
                    align-items: center;
                    justify-content: space-between;
                    text-align: left;
                    min-height: 0;
                    padding: 1px 6px;
                    font-size: clamp(13px, 1.05vw, 17px);
                    small {
                        opacity: 0.85;
                        flex-shrink: 0;
                        margin-left: 2px;
                    }
                }
            }
            .games {
                button {
                    flex: 1;
                    padding-inline: 2px;
                    &:disabled {
                        opacity: 0.6;
                    }
                }
            }
            .tally {
                display: grid;
                place-items: center;
                min-height: var(--tap);
                color: var(--accent);
            }
        }
        @media (max-width: 1100px), (max-height: 670px) {
            grid-template-columns: minmax(0, 1fr) 252px;
            .book {
                padding: 8px;
                nav button {
                    font-size: 13px;
                    padding: 2px 4px;
                }
            }
        }
        @media (max-width: 950px), (max-height: 560px) {
            grid-template-columns: minmax(0, 1fr);
            grid-template-rows: minmax(0, 1fr) auto;
            .book {
                display: flex;
                align-items: center;
                justify-content: space-between;
                gap: 6px;
                padding: 6px;
                nav,
                progress {
                    display: none;
                }
                .pick {
                    flex: 1;
                    justify-content: flex-start;
                    select:first-child {
                        min-width: 0;
                    }
                    select + select {
                        display: block;
                    }
                }
                .games {
                    flex: 1;
                    justify-content: flex-end;
                    max-width: 310px;
                }
            }
        }
        @media (max-width: 760px), (max-height: 560px) {
            button,
            select {
                font-size: 13px;
                padding: 3px 5px;
                min-height: 32px;
            }
            .blackboard {
                header,
                .levels,
                .run,
                .answers,
                footer {
                    gap: 4px;
                }
                h2 {
                    font-size: 17px;
                }
                footer {
                    padding: 4px 6px;
                    p {
                        font-size: 14px;
                    }
                }
                .answers button {
                    font-size: 16px;
                    min-height: 38px;
                }
            }
            .book .pick {
                gap: 4px;
            }
        }
        @media (max-width: 590px) and (min-height: 521px), (max-width: 480px) {
            .book {
                display: grid;
                grid-template-rows: auto auto;
                gap: 5px;
                .pick {
                    justify-content: space-between;
                    select + select {
                        max-width: 51%;
                    }
                    strong {
                        font-size: 12px;
                    }
                }
                .games {
                    max-width: none;
                }
                .tally {
                    min-height: 26px;
                }
            }
            .blackboard {
                h2 span {
                    font-size: 12px;
                }
                .levels button {
                    padding: 2px;
                }
            }
        }
        @media (max-width: 360px), (max-height: 620px) and (max-width: 590px) {
            button,
            select {
                font-size: 12px;
                padding-inline: 3px;
                min-height: 29px;
            }
            .blackboard {
                h2 {
                    font-size: 15px;
                }
                .answers button {
                    font-size: 14px;
                }
                footer p {
                    font-size: 13px;
                }
            }
        }
        @media (max-height: 520px) {
            button,
            select {
                font-size: 12px;
                min-height: 26px;
                padding: 2px 4px;
            }
            .blackboard {
                h2 {
                    font-size: 15px;
                }
                footer {
                    padding: 2px 6px;
                    p {
                        font-size: 13px;
                    }
                }
                .answers button {
                    min-height: 27px;
                    padding: 2px;
                    font-size: 14px;
                }
                .result img {
                    display: none;
                }
            }
            .book {
                padding: 2px 4px;
                .pick strong {
                    display: none;
                }
                .games {
                    gap: 4px;
                }
                .tally {
                    min-height: 25px;
                    font-size: 12px;
                }
            }
        }
    }
    @media (min-width: 481px) and (max-height: 430px) {
        section.primary-desk .blackboard {
            grid-template-columns: minmax(0, 1.15fr) minmax(0, 1fr);
            grid-template-rows: auto minmax(0, 1fr) auto auto;
            header,
            .result {
                grid-column: 1/-1;
            }
            h2 {
                grid-column: 2;
                align-self: center;
                font-size: 14px;
                span {
                    font-size: 11px;
                }
            }
            .stage {
                grid-area: 2/1/5/2;
            }
            .answers,
            footer {
                grid-column: 2;
            }
            footer p {
                font-size: 12px;
            }
            .answers button {
                font-size: 13px;
            }
        }
    }
    @media (prefers-reduced-motion: no-preference) {
        .blackboard .stage > * {
            animation: open-board 0.32s ease-out;
        }
        @keyframes open-board {
            from {
                opacity: 0;
                transform: translateY(8px);
            }
        }
    }
</style>
