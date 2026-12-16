<template>
    <!-- 浏览器原生对话框隔离键盘焦点，关闭后回到正在进行的课堂 -->
    <Teleport to="body"
        ><dialog
            ref="desk"
            aria-labelledby="club-title"
            :style="theme"
            @close="emit('leave')"
            @keydown="roundAction.type"
        >
            <div class="club">
                <header>
                    <button class="back" autofocus @click="desk.close()">‹ 回课堂</button>
                    <h2 id="club-title">{{ lesson.name }}<span> · 趣味闯关</span></h2>
                    <b class="stars" role="status">{{
                        saved ? '★ ' + entry.stars.length + ' / ' + chapter.keys.length : '暂未保存'
                    }}</b>
                </header>
                <main ref="board" :tabindex="course === 'typing' ? -1 : undefined">
                    <!-- 局内进度和朗读 -->
                    <div class="meter">
                        <strong>{{ modeName }} · {{ current + 1 }}/{{ queue.length }}</strong>
                        <div class="beads" aria-hidden="true"
                            ><i
                                v-for="n in queue.length"
                                :key="n"
                                :class="{ lit: n <= current + Number(done) }"
                        /></div>
                        <button
                            v-if="canSpeak"
                            :title="speechError || undefined"
                            @click="roundAction.listen"
                            >{{ speechError ? '重试朗读' : '听一听' }}</button
                        >
                    </div>
                    <ChallengeGame
                        v-if="!finished"
                        :key="turn"
                        ref="game"
                        :task="task"
                        @assist="roundAction.assist"
                        @solve="roundAction.solve"
                        @read="voiceAction.play($event)"
                        @next="roundAction.next"
                    />

                    <!-- 结算页允许直接补练，也可继续下一关 -->
                    <section v-else class="victory" aria-live="polite">
                        <div class="medal" aria-hidden="true">
                            <LessonToy :index="lesson.artwork.toy" />
                            <span v-for="n in 3" :key="n" :style="{ '--delay': n * 0.12 + 's' }"
                                >★</span
                            >
                        </div>
                        <strong
                            >{{ chapter.name }} · 已收集 {{ completed }} /
                            {{ stages.length }} 枚印章</strong
                        >
                        <h3>{{
                            perfect === queue.length ? '全部独立完成！' : '完成啦，一步步在进步！'
                        }}</h3>
                        <p>独立完成 {{ perfect }} / {{ queue.length }} 题</p>
                        <div>
                            <button @click="roundAction.open('stage', stage)">{{
                                mode === 'stage' ? '重玩本关' : '回到关卡'
                            }}</button>
                            <button
                                v-if="mode !== 'review' && entry.review.length"
                                @click="roundAction.open('review')"
                                >再练错题</button
                            >
                            <button class="gold" @click="roundAction.continuePlay">{{
                                continueLabel
                            }}</button>
                        </div>
                    </section>
                </main>

                <!-- 三条路线都可以随时跳关，手机使用下拉选关 -->
                <aside>
                    <div class="levels">
                        <button
                            v-for="(name, i) in levels"
                            :key="name"
                            :aria-pressed="i === task.level"
                            @click="roundAction.switchLevel(i)"
                            >{{ name }}</button
                        >
                    </div>
                    <div class="chapter">
                        <LessonToy :index="lesson.artwork.toy" />
                        <div
                            ><h3>{{ chapter.name }}</h3
                            ><p
                                >共 {{ stages.length }} 关 · {{ chapter.keys.length }} 个任务</p
                            ></div
                        >
                    </div>
                    <div class="picker">
                        <select
                            :value="stage"
                            aria-label="选择关卡"
                            @change="roundAction.open('stage', Number($event.target.value))"
                        >
                            <option v-for="(part, i) in stages" :key="i" :value="i"
                                >{{ chapter.name }} · 第 {{ i + 1 }} 关
                                {{ part.complete ? '★' : '' }}</option
                            >
                        </select>
                        <button class="mini" @click="roundAction.open('stage', stage)"
                            >本关重来</button
                        >
                    </div>
                    <nav aria-label="关卡地图">
                        <button
                            v-for="item in pageItems"
                            :key="item.index"
                            :aria-current="
                                mode === 'stage' && stage === item.index ? 'step' : undefined
                            "
                            @click="roundAction.open('stage', item.index)"
                        >
                            <span>第 {{ item.index + 1 }} 关</span>
                            <small>{{
                                item.complete ? '★ 已盖章' : '★ ' + item.earned + '/' + item.total
                            }}</small>
                        </button>
                    </nav>
                    <div class="pages">
                        <button :disabled="page === 0" aria-label="上一页关卡" @click="page--"
                            >‹</button
                        >
                        <span>{{ page + 1 }} / {{ pages }}</span>
                        <button
                            :disabled="page + 1 >= pages"
                            aria-label="下一页关卡"
                            @click="page++"
                            >›</button
                        >
                    </div>
                    <div class="practice">
                        <button class="gold" @click="roundAction.open('random')">随机练10题</button>
                        <button :disabled="!entry.review.length" @click="roundAction.open('review')"
                            >错题重练 {{ entry.review.length }}</button
                        >
                    </div>
                </aside>
            </div>
        </dialog></Teleport
    >
</template>
<script setup>
    import { ref, computed, nextTick, onMounted, onBeforeUnmount } from 'vue';

    import LessonToy from '../LessonToy.vue';
    import ChallengeGame from './ChallengeGame.vue';

    import { lessons } from '@/config/learning';
    import { levels } from '@/config/adventure';
    import { useLessonVoice } from '@/hooks/useLessonVoice';
    import { useLessonProgress } from '@/hooks/useLessonProgress';
    import { practiceKey } from '@/utils/learning/keyboard';
    import { recordStudy } from '@/services/learning/studyLog';
    import {
        stageSize,
        chooseRound,
        createCourse,
        recordResult,
        rememberTask
    } from '@/utils/learning/challenges/rounds';

    const props = defineProps({ course: { type: String, required: true } });
    const pageSize = 8;
    const lesson = lessons.find((item) => item.id === props.course);
    const { chapters, tasks } = createCourse(props.course);
    const {
        chapter,
        section: entry,
        saved,
        position,
        progressAction
    } = useLessonProgress('challenge.' + props.course, chapters);
    const { canSpeak, speechError, voiceAction } = useLessonVoice();
    const desk = ref(null);
    const board = ref(null);
    const game = ref(null);
    const stage = ref(Math.floor(position.value / stageSize));
    const page = ref(Math.floor(stage.value / pageSize));
    const mode = ref('stage');
    const queue = ref(chooseRound('stage', chapter.value, entry.value, stage.value));
    const current = ref(0);
    const turn = ref(0);
    const done = ref(false);
    const finished = ref(false);
    const helped = ref(false);
    const perfect = ref(0);
    const emit = defineEmits(['leave']);

    const theme = computed(() => ({
        '--accent': lesson.artwork.ink,
        '--tint': lesson.artwork.tint
    }));
    const task = computed(() => tasks.get(queue.value[current.value]));
    const modeName = computed(
        () =>
            ({ random: '随机练习', review: '错题重练', stage: '第 ' + (stage.value + 1) + ' 关' })[
                mode.value
            ]
    );
    const stages = computed(() => {
        const keys = chapter.value.keys;
        const stars = new Set(entry.value.stars);
        return Array.from({ length: Math.ceil(keys.length / stageSize) }, (_, index) => {
            const part = keys.slice(index * stageSize, (index + 1) * stageSize);
            const earned = part.filter((key) => stars.has(key)).length;
            return { index, earned, total: part.length, complete: earned === part.length };
        });
    });
    const completed = computed(() => stages.value.filter((item) => item.complete).length);
    const pages = computed(() => Math.ceil(stages.value.length / pageSize));
    const pageItems = computed(() =>
        stages.value.slice(page.value * pageSize, (page.value + 1) * pageSize)
    );
    const continueLabel = computed(() => {
        if (mode.value === 'review') return entry.value.review.length ? '继续重练' : '随机练习';
        if (mode.value === 'random') return '再练一轮';
        if (stage.value + 1 < stages.value.length) return '下一关';
        if (task.value.level < levels.length - 1) return '试试' + levels[task.value.level + 1];
        return '随机练习';
    });

    onMounted(() => {
        desk.value.showModal();
        roundAction.present();
    });
    onBeforeUnmount(() => desk.value?.close());

    const roundAction = {
        switchLevel(index) {
            progressAction.open(String(index));
            const next = stages.value.find((item) => !item.complete);
            roundAction.open('stage', next?.index ?? 0);
        },

        open(next, index = stage.value) {
            const items = chooseRound(next, chapter.value, entry.value, index);
            if (!items.length) return;
            mode.value = next;
            stage.value = index;
            page.value = Math.floor(index / pageSize);
            current.value = 0;
            perfect.value = 0;
            queue.value = items;
            roundAction.present();
        },

        present() {
            voiceAction.stop();
            done.value = false;
            helped.value = false;
            finished.value = false;
            turn.value++;
            if (props.course === 'typing')
                nextTick(() => board.value?.focus({ preventScroll: true }));
            const key = task.value.key;
            progressAction.open(chapter.value.id, key);
            if (mode.value !== 'review') rememberTask(entry.value, key);
        },

        listen() {
            if (finished.value)
                voiceAction.play(
                    '独立完成' + perfect.value + '题。已收集' + completed.value + '枚印章。'
                );
            else game.value?.listen();
        },

        assist() {
            if (helped.value || done.value) return;
            helped.value = true;
            const key = task.value.key;
            recordResult(entry.value, key, false);
            recordStudy(props.course, '闯关-' + key, 'retry');
        },

        solve() {
            if (done.value) return;
            done.value = true;
            const key = task.value.key;
            if (!helped.value) perfect.value++;
            if (!entry.value.stars.includes(key)) entry.value.stars.push(key);
            recordResult(entry.value, key, !helped.value);
            recordStudy(props.course, '闯关-' + key, helped.value ? 'guided' : 'independent');
        },

        next() {
            if (!done.value || finished.value) return;
            if (current.value + 1 === queue.value.length) {
                voiceAction.stop();
                finished.value = true;
                return;
            }
            current.value++;
            roundAction.present();
        },

        continuePlay() {
            if (mode.value === 'stage') {
                if (stage.value + 1 < stages.value.length)
                    return roundAction.open('stage', stage.value + 1);
                if (task.value.level + 1 < levels.length)
                    return roundAction.switchLevel(task.value.level + 1);
            }
            if (mode.value === 'review' && entry.value.review.length)
                return roundAction.open('review');
            roundAction.open('random');
        },

        type(event) {
            if (props.course !== 'typing' || finished.value || event.target.tagName === 'SELECT')
                return;
            const key = practiceKey(event);
            if (key === 'Enter' && done.value && event.target === board.value) {
                event.preventDefault();
                roundAction.next();
                return;
            }
            if (!key || key === 'Enter') return;
            event.preventDefault();
            board.value?.focus({ preventScroll: true });
            game.value?.typeKey(key);
        }
    };
</script>
<style scoped lang="scss">
    dialog {
        --gap: clamp(8px, 1.65vh, 17px);
        --ink: #244451;
        --type: 'Microsoft YaHei', 'PingFang SC', system-ui, sans-serif;
        position: fixed;
        inset: 0;
        padding: 0;
        border: 0;
        margin: auto;
        width: 100%;
        height: 100%;
        max-width: none;
        max-height: none;
        color: var(--ink);
        font: 700 clamp(15px, 1.24vw, 20px)/1.35 var(--type);
        background:
            radial-gradient(ellipse at 15% 18%, #ffffff88, transparent 60%),
            linear-gradient(140deg, var(--tint), #fff9e4);
        overflow: hidden;
        &::backdrop {
            background: #e6f5ed;
        }
        h2,
        h3,
        p {
            margin: 0;
        }
        :deep(button),
        select {
            color: var(--ink);
            font: inherit;
            min-height: clamp(36px, 5.7vh, 52px);
            border: 1px solid #234d5b26;
            background: white;
            border-radius: 15px;
            padding: 4px 12px;
            box-shadow: 0 3px #2444511e;
            cursor: pointer;
            touch-action: manipulation;
            &:disabled {
                opacity: 0.55;
                cursor: default;
            }
            &:where(:enabled:hover) {
                background: var(--tint);
            }
            &:focus-visible {
                outline: 3px solid var(--accent);
                outline-offset: 1px;
            }
            &:active:enabled {
                transform: translateY(2px);
                box-shadow: none;
            }
            &:is([aria-pressed='true'], [aria-current='step']) {
                color: white;
                background: var(--accent);
                box-shadow: none;
            }
            &.gold {
                background: linear-gradient(#ffe38f, #ffc659);
                border-color: #fabd45;
                color: #5d350d;
                box-shadow: 0 3px #dc922e;
            }
        }
        .club {
            max-width: 1480px;
            height: 100%;
            display: grid;
            gap: var(--gap);
            margin: auto;
            padding: var(--gap) clamp(8px, 3vw, 42px);
            grid-template: auto minmax(0, 1fr) / minmax(0, 1fr) clamp(278px, 26%, 358px);
        }
        header,
        .meter,
        .levels,
        .practice,
        .pages,
        .chapter,
        .picker,
        .victory div {
            display: flex;
            gap: var(--gap);
            align-items: center;
        }
        header {
            grid-column: 1/-1;
            h2 {
                font-size: clamp(20px, 2.2vw, 32px);
            }
            .stars {
                margin-left: auto;
                color: var(--accent);
            }
            .back {
                border-radius: 50px;
            }
        }
        main,
        aside {
            display: grid;
            min-height: 0;
            min-width: 0;
            background: #ffffffea;
            border-radius: clamp(16px, 2vw, 32px);
            gap: var(--gap);
            padding: var(--gap);
            box-shadow: 0 8px 24px #47380e0b;
        }
        main {
            grid-template: min-content minmax(0, 1fr) / minmax(0, 1fr);
        }
        .meter {
            justify-content: space-between;
            strong {
                color: var(--accent);
            }
            .beads {
                display: flex;
                gap: 4px;
                flex: 1;
                max-width: 45%;
                i {
                    flex: 1;
                    height: 10px;
                    border-radius: 10px;
                    background: #e2eee9;
                    &.lit {
                        background: #23ab88;
                    }
                }
            }
        }
        aside {
            grid-template: auto auto minmax(0, 1fr) auto auto/minmax(0, 1fr);
            .levels,
            .practice {
                gap: 5px;
                button {
                    flex: 1;
                    padding-inline: 1px;
                }
            }
            .chapter {
                svg {
                    width: min(26%, 10vh);
                }
                h3 {
                    font-size: 1.25em;
                }
                p {
                    font-size: 0.88em;
                    color: #516a74;
                }
            }
            .picker {
                display: none;
            }
            nav {
                display: grid;
                grid-template: repeat(4, minmax(0, 1fr)) / repeat(2, minmax(0, 1fr));
                gap: 10px;
                button {
                    display: grid;
                    align-content: center;
                    min-height: 0;
                    background: color-mix(in srgb, var(--tint) 43%, white);
                    small {
                        font-size: 0.86em;
                    }
                }
            }
            .pages {
                justify-content: center;
                button {
                    line-height: 1;
                    font-size: 1.4em;
                }
            }
        }
        .victory {
            background: radial-gradient(ellipse at center, var(--tint), transparent 67%);
            text-align: center;
            display: grid;
            justify-items: center;
            align-content: center;
            gap: var(--gap);
            .medal {
                position: relative;
                width: clamp(58px, 22vh, 208px);
                border-radius: 50%;
                background: white;
                box-shadow:
                    0 0 0 4px var(--accent),
                    0 0 0 8px var(--tint);
                padding: 0.35em;
                margin-bottom: 0.78em;
                svg {
                    width: 100%;
                }
                span {
                    position: absolute;
                    font-size: clamp(18px, 5vh, 51px);
                    bottom: -0.43em;
                    color: #ffbd21;
                    -webkit-text-stroke: 1px #b96900;
                    &:nth-of-type(1) {
                        left: 6%;
                        transform: rotate(-16deg);
                    }
                    &:nth-of-type(2) {
                        left: 50%;
                        translate: -50% 0;
                        bottom: -0.59em;
                    }
                    &:nth-of-type(3) {
                        right: 6%;
                        transform: rotate(16deg);
                    }
                }
            }
            strong {
                color: var(--accent);
            }
            @media (prefers-reduced-motion: no-preference) {
                .medal {
                    animation: stamp 0.42s ease-out both;
                    span {
                        animation: stamp 0.36s var(--delay) both;
                    }
                }
                @keyframes stamp {
                    from {
                        scale: 1.42;
                        opacity: 0;
                    }
                    65% {
                        scale: 0.88;
                    }
                }
            }
            h3 {
                font-size: 1.42em;
            }
            div {
                gap: 6px;
            }
        }
        @media (max-width: 930px), (max-height: 580px) {
            --gap: 7px;
            font-size: 14px;
            .club {
                grid-template: auto minmax(0, 1fr) auto/minmax(0, 1fr);
                padding: 7px;
            }
            aside {
                grid-template: auto/minmax(0, 1fr) minmax(0, 1.3fr) minmax(0, 1.1fr);
                nav,
                .pages,
                .chapter {
                    display: none;
                }
                .picker {
                    display: flex;
                    select {
                        flex: 1;
                        min-width: 0;
                        width: 100%;
                    }
                    .mini {
                        display: none;
                    }
                }
            }
            :deep(button),
            select {
                padding: 3px 6px;
                border-radius: 11px;
            }
            header h2 span {
                display: none;
            }
        }
        @media (max-width: 640px) and (min-height: 481px), (max-width: 480px) {
            aside {
                grid-template: auto auto/minmax(0, 1fr) minmax(0, 1.08fr);
                .picker {
                    grid-column: 1/-1;
                    grid-row: 1;
                    .mini {
                        display: block;
                    }
                }
            }
            .meter .beads {
                max-width: 34%;
            }
            .practice button {
                font-size: clamp(11px, 3.2vw, 15px);
            }
        }
        @media (max-width: 365px), (max-height: 540px) {
            --gap: 5px;
            font-size: 12px;
            header h2 {
                font-size: 17px;
            }
            :deep(button),
            select {
                min-height: 30px;
                padding: 2px 4px;
            }
            .club {
                padding: 4px;
            }
        }
        @media (max-height: 480px) and (min-width: 481px) {
            main {
                grid-template: minmax(0, 1fr) / minmax(0, 1fr);
            }
            .meter {
                position: absolute;
                right: 110px;
                top: 4px;
                height: 30px;
                .beads {
                    display: none;
                }
            }
            .victory .medal {
                width: 17vh;
            }
            aside {
                grid-template-columns: 1fr 1.25fr 1.13fr;
                .practice button {
                    font-size: 11px;
                }
            }
        }
    }
</style>
