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
                        ><template v-if="starReview">★ 复习摘星</template
                        ><template v-else
                            >{{ roundName }} · {{ current + 1 }}/{{ queue.length }}</template
                        ></strong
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
                    <CalculationWalk
                        v-if="model === 'column' || model === 'order'"
                        :key="turn"
                        :visual="task.visual"
                        @assist="deskAction.assist"
                        @retry="deskAction.retry"
                        @read="emit('read', $event)"
                    />
                    <CountingLab
                        v-else-if="workbench"
                        :key="turn"
                        :visual="task.visual"
                        @read="emit('read', $event)"
                    />
                    <MathExperiment
                        v-else-if="experiment"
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
                    ><button
                        class="sunny"
                        v-if="pending.length"
                        @click="deskAction.start('错题重练')"
                        >错题重练</button
                    ><button
                        :class="{ sunny: !pending.length }"
                        @click="deskAction.start(repeatName)"
                        >再来一轮</button
                    ></div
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
                    ><small>★{{ counts[i] }}</small></button
                >
            </nav>
            <div v-if="!queue.length" class="games">
                <button
                    class="sunny"
                    aria-label="本课随机练习10题"
                    @click="deskAction.start('本课练习')"
                    >随机练10题</button
                >
                <button @click="deskAction.start('五题闯关')">五题闯关</button>
                <button :disabled="!pending.length" @click="deskAction.start('错题重练')"
                    >错题重练 {{ pending.length }}</button
                >
            </div>
            <strong v-else class="tally"
                >{{ difficulties[task.level] }} · 独立答对 {{ firstTry }} 题</strong
            >
        </aside>
    </section>
</template>
<script setup>
    import { ref, watch, computed, shallowRef } from 'vue';
    import { useRoute, useRouter } from 'vue-router';

    import GradeModel from './GradeModel.vue';
    import CountingLab from './CountingLab.vue';
    import MathExperiment from './MathExperiment.vue';
    import CalculationWalk from './CalculationWalk.vue';

    import { gradeBooks, difficulties } from '@/config/primaryMath';
    import { shuffled } from '@/utils/games/session';
    import {
        gradeRound,
        gradeTasks,
        gradeUnits,
        gradeVoice,
        mathSpeech
    } from '@/utils/learning/gradePlan';
    import { routeHome } from '@/utils/learning/studyRoute';
    import { practiceSet, resolveReview } from '@/utils/learning/practice/bank';

    const props = defineProps({
        section: { type: Object, required: true },
        sound: Boolean,
        canSpeak: Boolean,
        speechError: String,
        reviewKey: String,
        temporary: Boolean
    });
    const examples = new Map(gradeTasks.map((item) => [item.key, item]));
    const requested = props.reviewKey;
    const pendingReview = props.section.review.includes(requested)
        ? resolveReview(requested, examples)
        : null;
    const startReview = pendingReview?.key === props.section.at;
    const route = useRoute();
    const router = useRouter();
    const queue = shallowRef(startReview ? [pendingReview] : []);
    const roundName = ref(startReview ? '错题重练' : '');
    const current = ref(0);
    const turn = ref(0);
    const miss = ref('');
    const hint = ref(0);
    const solved = ref(false);
    const finished = ref(false);
    const firstTry = ref(0);
    const choices = shallowRef([]);
    const emit = defineEmits(['open', 'read', 'sound', 'earn', 'retry', 'review', 'draw']);
    const task = computed(() => queue.value[current.value] ?? examples.get(props.section.at));
    const repeatName = computed(() =>
        roundName.value === '错题重练' ? '五题闯关' : roundName.value
    );
    const model = computed(() =>
        Array.isArray(task.value.visual) ? task.value.visual[0] : 'story'
    );
    const workbench = computed(() =>
        ['bridge', 'break', 'groups', 'garden', 'blocks'].includes(model.value)
    );
    const experiment = computed(() => ['balance', 'compare', 'pour'].includes(model.value));
    const solution = computed(() => task.value.options[0]);
    const earned = computed(() => new Set(props.section.stars));
    const lessons = computed(() => gradeUnits[task.value.grade]);
    const counts = computed(() =>
        lessons.value.map((lesson) => lesson.filter((item) => earned.value.has(item.key)).length)
    );
    const total = computed(() => counts.value.reduce((sum, n) => sum + n, 0));
    const pending = computed(() => {
        const prefix = gradeBooks[task.value.grade].name + '-';
        return props.section.review.filter((id) => id.startsWith(prefix));
    });

    const methodVisible = computed(() => hint.value || (!queue.value.length && !task.value.level));
    const plan = computed(() => {
        if (queue.value.length && task.value !== pendingReview) return;
        const destination = routeHome(
            route.query,
            task.value.grade,
            task.value.reviewId || task.value.key
        );
        if (!queue.value.length && destination?.query.map === 'review') return;
        return destination;
    });
    const inReview = computed(() => plan.value?.query.map === 'review');
    const starReview = computed(() => inReview.value && route.query.plan === 'stars');
    const retryStar = computed(() => starReview.value && Boolean(miss.value || hint.value));
    const feedback = computed(() => {
        if (starReview.value && solved.value) {
            const result = retryStar.value ? '再独立做一次就能摘星。' : '★ 摘到星星啦！';
            return result + task.value.reason;
        }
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
        if (retryStar.value) return '再试一次';
        if (inReview.value) return '回到摘星页';
        if (plan.value) return '回我的路线';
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
            if (item.reviewId && roundName.value !== '错题重练') emit('draw', item.index);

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

        start(mode) {
            const { grade, level, key } = task.value;
            const draws = props.section.draws;
            let items;
            if (mode === '错题重练') {
                items = shuffled(pending.value)
                    .slice(0, 10)
                    .map((id) => resolveReview(id, examples));
            } else if (mode === '本课练习') {
                items = practiceSet(examples.get(key), draws);
            } else {
                const topics = gradeRound(grade, level, earned.value);
                items = topics.map((base) => practiceSet(base, draws, 1)[0]);
            }
            roundName.value = mode;
            queue.value = items;
            current.value = 0;
            firstTry.value = 0;
            deskAction.show(items[0]);
        },

        exit() {
            if (inReview.value) return router.push(plan.value);
            const { grade, lesson, level } = task.value;
            deskAction.open(grade, lesson, level);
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
            emit('review', true, task.value.reviewId);
        },

        retry() {
            if (solved.value) return;
            if (!hint.value) hint.value = 1;
            emit('retry');
            emit('review', true, task.value.reviewId);
        },

        answer(value) {
            if (solved.value) return;
            if (value !== solution.value) {
                miss.value = value;
                deskAction.retry();
            } else {
                solved.value = true;
                if (!miss.value && !hint.value) {
                    if (queue.value.length) firstTry.value++;
                    emit('review', false, task.value.reviewId);
                }
                emit('earn');
            }
            emit('read', mathSpeech(feedback.value));
        },

        next() {
            if (retryStar.value) {
                deskAction.show(task.value);
                return;
            }
            if (plan.value) return router.push(plan.value);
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
            else deskAction.start('五题闯关');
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
        button {
            padding: 6px var(--control-inset);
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
                    border-radius: var(--control-radius);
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
                &:has(> .calc-walk),
                &:has(> .workbench),
                &:has(> .diagram),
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
                    white-space: nowrap;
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
                    padding: 4px clamp(8px, 0.9vw, 14px);
                    font-size: clamp(13px, 1.05vw, 17px);
                    small {
                        opacity: 0.85;
                        flex-shrink: 0;
                        margin-left: 2px;
                    }
                }
            }
            .games {
                width: 100%;
                gap: 4px;
                button {
                    font-size: clamp(12px, 1.05vw, 16px);
                    white-space: nowrap;
                    flex: 1;
                    padding-inline: clamp(5px, 0.6vw, 10px);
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
                    padding: 3px 7px;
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
                        flex: none;
                        min-width: calc(3em + 44px);
                    }
                    select + select {
                        display: flex;
                        min-width: 0;
                        flex: 1;
                        max-width: 18em;
                    }
                }
                .games {
                    flex: 1;
                    justify-content: flex-end;
                    max-width: 370px;
                }
            }
        }
        @media (max-width: 760px), (max-height: 560px) {
            button,
            select {
                font-size: 13px;
                min-height: 34px;
            }
            button {
                padding: 5px 8px;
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
                gap: 7px;
            }
        }
        @media (max-width: 590px) and (min-height: 521px), (max-width: 480px) {
            .book {
                display: grid;
                grid-template: auto auto / minmax(0, 1fr);
                justify-items: stretch;
                gap: 5px;
                .pick {
                    width: 100%;
                    justify-content: space-between;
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
                    min-width: min(13vw, 52px);
                    padding: 5px 8px;
                }
            }
        }
        @media (min-width: 481px) and (max-height: 560px) and (max-width: 670px) {
            .book .pick strong {
                display: none;
            }
            .book .games button {
                font-size: 12px;
            }
        }
        @media (max-width: 360px), (max-height: 620px) and (max-width: 590px) {
            button,
            select {
                font-size: 12px;
                min-height: 32px;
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
                min-height: 29px;
            }
            button {
                padding: 3px 6px;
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
                    gap: 3px;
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
                transform: scale(0.98);
            }
        }
    }
</style>
