<template>
    <!-- 场馆沿用课堂导航和本机学习记录 -->
    <LessonFrame
        :title="lesson.name"
        class="expedition"
        :class="course"
        :style="theme"
        :temporary="!saved"
        tools-label="探索任务"
    >
        <template #settings>
            <nav class="routes" aria-label="选择玩法">
                <button
                    v-for="item in modes"
                    :key="item.id"
                    :aria-pressed="item.id === chapter.mode"
                    @click="deskAction.choose(item.id, chapter.level)"
                    >{{ item.title }}</button
                >
            </nav>
        </template>

        <!-- 场景常驻，同一玩法换题时只更新数据 -->
        <div class="experiment">
            <header class="question">
                <span>{{ position + 1 }}</span
                ><h2>{{ task.prompt }}</h2>
                <button
                    class="passport-open"
                    :class="{ discovered: success }"
                    aria-label="探险家护照"
                    :title="success ? '查看本关收藏' : '探险家护照与收藏图鉴'"
                    aria-haspopup="dialog"
                    @click="deskAction.showBook"
                    ><el-icon><Compass /></el-icon><b>{{ success ? '看收藏' : '护照' }}</b></button
                >
                <button
                    v-if="canSpeak"
                    aria-label="听题和讲解"
                    title="听题和讲解"
                    @click="deskAction.listen"
                    ><el-icon><Headset /></el-icon
                ></button>
                <button aria-label="重新开始本关" title="重新开始本关" @click="deskAction.reset"
                    ><el-icon><RefreshLeft /></el-icon
                ></button>
            </header>
            <component
                ref="game"
                :is="scene"
                :mode="chapter.mode"
                :task="task"
                :turn="turn"
                @change="deskAction.change"
            />
            <footer class="verdict" :class="{ success, wrong: message && !success }">
                <button class="hint" v-if="!success" :aria-pressed="hinted" @click="deskAction.hint"
                    >提示</button
                >
                <el-icon v-else class="award" aria-hidden="true"><StarFilled /></el-icon>
                <p role="status">{{ speechError || feedback }}</p>
                <button class="sunny" v-if="success" @click="deskAction.next"
                    >{{ total === capacity ? '再挑战' : '下一关' }} <el-icon><Right /></el-icon
                ></button>
                <button class="check" v-else @click="deskAction.check"
                    >{{ chapter.action }} <el-icon><Right /></el-icon
                ></button>
            </footer>
        </div>

        <!-- 桌面展示关卡清单，窄屏改用选关菜单 -->
        <template #tools>
            <div class="logbook">
                <div class="stamp">
                    <img :src="lesson.artwork.cover" alt="" />
                    <div
                        ><b>{{ journal }}</b
                        ><small>已收集 {{ total }} / {{ capacity }} 枚星章</small></div
                    >
                    <progress :value="total" :max="capacity" aria-label="全馆星章"></progress>
                </div>
                <div class="tiers" role="group" aria-label="选择难度">
                    <button
                        v-for="(level, i) in levels"
                        :key="level"
                        :aria-pressed="chapter.level === i"
                        @click="deskAction.choose(chapter.mode, i)"
                        >{{ level }}</button
                    >
                </div>
                <div class="subhead"
                    ><b>{{ chapter.title }}</b
                    ><span>{{ section.stars.length }} / {{ chapter.tasks.length }}</span></div
                >
                <nav class="missions" aria-label="本组关卡">
                    <button
                        v-for="(item, i) in chapter.tasks"
                        :key="item.title"
                        :aria-current="position === i ? 'step' : undefined"
                        @click="deskAction.open(chapter, item)"
                    >
                        <span>{{ i + 1 }}</span
                        >{{ deskAction.label(item, i) }}
                        <el-icon
                            v-if="section.stars.includes(item.title)"
                            class="earned"
                            aria-label="已完成"
                            ><StarFilled
                        /></el-icon>
                        <el-icon v-else><Right /></el-icon>
                    </button>
                </nav>
                <select
                    aria-label="选择关卡"
                    :value="position"
                    @change="deskAction.open(chapter, chapter.tasks[Number($event.target.value)])"
                >
                    <option v-for="(item, i) in chapter.tasks" :key="item.title" :value="i"
                        >{{ i + 1 }} · {{ deskAction.label(item, i)
                        }}{{ section.stars.includes(item.title) ? ' ★' : '' }}</option
                    >
                </select>
                <button class="shuffle" aria-label="随机挑战" @click="deskAction.shuffle"
                    ><el-icon><Switch /></el-icon><span>随机挑战</span></button
                >
            </div>
        </template>
    </LessonFrame>

    <!-- 护照通过关卡键进入任务，不重新初始化同馆课程 -->
    <ExplorerBook
        v-if="passport"
        :course="course"
        :book="book"
        :discovery="success"
        @close="passport = false"
        @open="deskAction.jump"
    />
</template>

<script setup>
    import { ref, computed, onMounted, defineAsyncComponent } from 'vue';
    import { useRoute, useRouter } from 'vue-router';
    import {
        Right,
        Switch,
        Compass,
        Headset,
        StarFilled,
        RefreshLeft
    } from '@element-plus/icons-vue';

    import LessonFrame from '../LessonFrame.vue';

    import { lessons } from '@/config/learning';
    import { useLessonVoice } from '@/hooks/useLessonVoice';
    import { useLessonProgress } from '@/hooks/useLessonProgress';
    import { selectedYear } from '@/services/learning/years';
    import { exploreChapters } from '@/utils/learning/explore/chapters';

    const props = defineProps({
        modes: { type: Array, required: true },
        scene: { type: Object, required: true },
        journal: { type: String, required: true }
    });

    const levels = ['启蒙', '进阶', '挑战'];

    const ExplorerBook = defineAsyncComponent(() => import('./ExplorerBook.vue'));
    const passport = ref(false);
    const route = useRoute();
    const router = useRouter();
    const course = route.name;
    const lesson = lessons.find((item) => item.id === course);
    const chapters = exploreChapters(props.modes, Number(selectedYear()));
    const capacity = chapters.reduce((n, item) => n + item.keys.length, 0);
    const { chapter, book, section, position, saved, progressAction } = useLessonProgress(
        course,
        chapters
    );
    const { canSpeak, voiceAction, speechError } = useLessonVoice();
    const game = ref(null);
    const hinted = ref(false);
    const message = ref('');
    const success = ref(false);
    const turn = ref(0);

    const theme = computed(() => ({
        '--accent': lesson.artwork.ink,
        '--tint': lesson.artwork.tint,
        '--cover': 'url("' + lesson.artwork.cover + '")'
    }));
    const task = computed(() => chapter.value.tasks[position.value]);
    const total = computed(() =>
        Object.values(book.sections).reduce((n, item) => n + item.stars.length, 0)
    );
    const feedback = computed(() => {
        if (success.value && total.value === capacity) return '全馆星章集齐啦！' + message.value;
        if (message.value) return message.value;
        if (hinted.value) return task.value.hint;
        return chapter.value.guide;
    });

    onMounted(() => {
        const { chapter, task, ...query } = route.query;
        if (typeof chapter !== 'string' || typeof task !== 'string') return;
        deskAction.jump({ chapter, key: task });
        // 跨馆定位只使用一次，刷新时恢复孩子后来做到的关卡。
        router.replace({ query, hash: route.hash });
    });

    const deskAction = {
        label(item, i) {
            if (chapter.value.mode === 'dig' && !section.value.stars.includes(item.title))
                return '发掘点 ' + (i + 1);
            return item.title;
        },

        showBook() {
            voiceAction.stop();
            passport.value = true;
        },

        jump(link) {
            const group = chapters.find((row) => row.id === link.chapter);
            const item = group?.tasks.find((t) => t.title === link.key);
            if (item) deskAction.open(group, item);
        },

        listen() {
            const clue = task.value.clue || '';
            voiceAction.play(task.value.prompt + '。' + clue + feedback.value);
        },

        change() {
            voiceAction.stop();
            success.value = false;
            message.value = '';
            hinted.value = false;
        },

        reset() {
            deskAction.change();
            turn.value++;
        },

        hint() {
            voiceAction.stop();
            message.value = '';
            if (!hinted.value) progressAction.retry();
            hinted.value = !hinted.value;
        },

        check() {
            voiceAction.stop();
            const result = game.value.check();
            message.value = result.message;
            success.value = result.ok;
            hinted.value = false;
            if (result.ok) progressAction.earn();
            else progressAction.retry();
        },

        open(group, item) {
            deskAction.reset();
            progressAction.open(group.id, item.title);
        },

        choose(mode, level) {
            const group = chapters.find((item) => item.mode === mode && item.level === level);
            const entry = book.sections[group.id];
            const current = group.tasks.find((item) => item.title === entry.at);
            deskAction.open(group, current);
        },

        next() {
            if (total.value === capacity) return deskAction.shuffle();
            const current = chapters.indexOf(chapter.value);
            for (let i = 0; i < chapters.length; i++) {
                const group = chapters[(current + i) % chapters.length];
                const start = i === 0 ? position.value + 1 : 0;
                const options = group.tasks.slice(start).concat(group.tasks.slice(0, start));
                const item = options.find(
                    (task) => !book.sections[group.id].stars.includes(task.title)
                );
                if (item) return deskAction.open(group, item);
            }
        },

        shuffle() {
            const candidates = chapter.value.tasks.filter((item) => item !== task.value);
            const fresh = candidates.filter((item) => !section.value.stars.includes(item.title));
            const pool = fresh.length ? fresh : candidates;
            deskAction.open(chapter.value, pool[Math.floor(Math.random() * pool.length)]);
        }
    };
</script>

<style scoped lang="scss">
    .expedition.school.activity {
        --wash: #fff8e7;
        --side: clamp(260px, 23vw, 336px);
        --ink: #193f4b;
        --tap: clamp(39px, 5.4vh, 48px);
        --gap: clamp(9px, 1.6vh, 17px);
        --pad: clamp(10px, 1.7vh, 18px);
        --control-inset: clamp(11px, 1.2vw, 18px);
        --line: color-mix(in srgb, var(--accent) 16%, white);
        --paper: color-mix(in srgb, var(--tint) 42%, white);
        --control-radius: 10px;
        :deep(.lesson-heading h1::before) {
            background-image: var(--cover);
        }
        :deep(.lesson-side) {
            display: flex;
            flex-direction: column;
            gap: 3px;
        }
        &.body {
            --wash: #fff5f0;
            --ink: #573444;
        }
        &.fossil {
            --wash: #fff6df;
            --ink: #34422a;
        }
        &.ocean {
            --wash: #eafffa;
            --ink: #164961;
        }
        &.space {
            --ink: #302c58;
            --wash: #eff3ff;
            background: linear-gradient(135deg, #e9e8ff, #e4f2ff 70%, #f9f2ff);
        }
        &.engineer {
            --ink: #493524;
            --wash: #fff4e7;
        }
        .experiment {
            display: grid;
            grid-template-rows: auto minmax(0, 1fr) auto;
            grid-template-columns: minmax(0, 1fr);
            height: 100%;
            gap: var(--gap);
            .question,
            .verdict {
                display: flex;
                align-items: center;
                gap: 10px;
                button {
                    display: flex;
                    gap: 6px;
                    align-items: center;
                    justify-content: center;
                    flex: none;
                }
            }
            .question {
                .passport-open {
                    &.discovered {
                        color: #7f4704;
                        background: #ffdf80;
                        box-shadow: inset 0 0 0 1px #f5bd45;
                    }
                    width: auto;
                    color: var(--accent);
                    background: var(--tint);
                    padding-inline: 10px;
                    b {
                        font-size: 14px;
                    }
                    @media (max-width: 1050px), (max-height: 560px) {
                        width: var(--tap);
                        padding-inline: 3px;
                        b {
                            display: none;
                        }
                    }
                }
                > span {
                    border-radius: 50%;
                    width: 38px;
                    line-height: 38px;
                    text-align: center;
                    font-size: 20px;
                    font-weight: 900;
                    color: var(--accent);
                    background: var(--tint);
                    flex: none;
                }
                h2 {
                    margin: 0;
                    flex: 1;
                    font-size: clamp(18px, 1.55vw, 25px);
                    line-height: 1.4;
                    text-wrap: pretty;
                }
                button {
                    padding: 6px;
                    width: var(--tap);
                    font-size: 21px;
                    box-shadow: none;
                }
            }
            .verdict {
                padding: 10px 12px;
                border-radius: 12px;
                background: var(--paper);
                &.success {
                    background: #dff7e6;
                }
                .award {
                    flex: none;
                    color: #f9a510;
                    font-size: clamp(22px, 2.5vw, 36px);
                    @media (prefers-reduced-motion: no-preference) {
                        animation: collect 0.38s ease-out;
                    }
                }
                @keyframes collect {
                    from {
                        transform: scale(0.3) rotate(-45deg);
                    }
                    65% {
                        transform: scale(1.22) rotate(8deg);
                    }
                }
                &.wrong {
                    background: #fff0d8;
                }
                p {
                    flex: 1;
                    margin: 0;
                    font: 600 clamp(14px, 1.12vw, 18px)/1.48 var(--type);
                    color: var(--ink);
                }
                button {
                    font-size: clamp(15px, 1.2vw, 19px);
                }
                .check {
                    background: var(--accent);
                    border-color: var(--accent);
                    color: white;
                    box-shadow: 0 3px color-mix(in srgb, var(--accent) 65%, black);
                    &:hover {
                        filter: brightness(1.09);
                    }
                }
            }
        }
        .logbook {
            flex: 1;
            min-height: 0;
            display: grid;
            gap: var(--gap);
            grid-template-rows: auto auto auto minmax(0, 1fr) auto;
            select {
                display: none;
            }
            .stamp {
                background: linear-gradient(130deg, var(--tint), var(--paper));
                display: grid;
                grid-template-columns: 30% 1fr;
                align-items: center;
                gap: 6px 10px;
                padding: 12px;
                border-radius: 13px;
                img {
                    width: 100%;
                    max-height: 96px;
                }
                b {
                    font-size: clamp(18px, 1.4vw, 23px);
                }
                small {
                    display: block;
                    font-size: 14px;
                    margin-top: 5px;
                }
                progress {
                    grid-column: 1/-1;
                    width: 100%;
                    height: 9px;
                    border-radius: 20px;
                    overflow: hidden;
                    appearance: none;
                    border: 0;
                    accent-color: var(--accent);
                    &::-webkit-progress-bar {
                        background: white;
                    }
                    &::-webkit-progress-value {
                        background: var(--accent);
                        border-radius: 20px;
                    }
                }
            }
            .tiers,
            .subhead,
            .shuffle,
            .missions button {
                display: flex;
                align-items: center;
                gap: 6px;
            }
            .tiers button {
                flex: 1;
                padding: 6px;
                font-size: 16px;
            }
            .subhead {
                justify-content: space-between;
                font-size: 18px;
                span {
                    color: var(--accent);
                    font-size: 14px;
                }
            }
            .missions {
                display: grid;
                align-content: start;
                gap: 8px;
                padding: 3px;
                margin: -3px 0;
                overflow: auto;
                scrollbar-width: thin;
                button {
                    padding: 8px 10px;
                    min-height: clamp(44px, 6.2vh, 64px);
                    font-size: clamp(15px, 1.12vw, 18px);
                    text-align: left;
                    box-shadow: none;
                    gap: 10px;
                    span {
                        font: 700 15px/26px system-ui;
                        min-width: 26px;
                        text-align: center;
                        background: var(--paper);
                        color: var(--accent);
                        border-radius: 50%;
                    }
                    .el-icon {
                        margin-left: auto;
                        flex: none;
                    }
                    .earned {
                        font-size: 24px;
                        color: #ffa511;
                    }
                }
            }
            .shuffle {
                justify-content: center;
                font-size: 16px;
                color: var(--accent);
            }
        }
        @media (max-width: 1050px), (max-height: 640px) {
            --gap: 8px;
            --tap: 38px;
            --pad: 9px;
            --side: 228px;
            --control-inset: 10px;
            .logbook .stamp {
                padding: 9px;
                grid-template-columns: 25% 1fr;
                small {
                    font-size: 13px;
                }
            }
        }
        @media (max-width: 760px) and (min-height: 521px), (max-width: 480px) {
            --gap: 7px;
            --tap: 37px;
            --pad: 8px;
            :deep(.lesson-heading h1) {
                font-size: clamp(19px, 5.4vw, 24px);
            }
            .logbook {
                grid-template: auto / auto minmax(0, 1fr) 38px;
                align-items: center;
                .stamp,
                .subhead,
                .missions,
                .shuffle span {
                    display: none;
                }
                .tiers {
                    gap: 3px;
                    button {
                        font-size: 13px;
                        padding: 5px 7px;
                    }
                }
                select {
                    display: block;
                    width: 100%;
                    font-size: 14px;
                    --text-inset: 7px;
                    --arrow-inset: 8px;
                }
            }
        }
        @media (max-width: 850px), (max-height: 630px) {
            .experiment {
                .question {
                    gap: 5px;
                    > span {
                        display: none;
                    }
                    h2 {
                        font-size: clamp(15px, 3.9vw, 18px);
                    }
                    button {
                        font-size: 17px;
                    }
                }
                .verdict {
                    padding: 7px;
                    gap: 6px;
                    p {
                        font-size: 13px;
                    }
                    button {
                        font-size: 14px;
                        padding: 6px 10px;
                        .el-icon {
                            display: none;
                        }
                    }
                }
            }
            .logbook .shuffle {
                padding: 5px;
            }
        }
        @media (max-height: 520px) and (min-width: 481px) {
            --gap: 5px;
            --tap: 32px;
            --pad: 6px;
            --side: 26%;
            .logbook {
                grid-template-rows: auto minmax(0, 1fr) auto;
                .stamp,
                .subhead {
                    display: none;
                }
                .tiers button,
                .missions button {
                    font-size: 13px;
                    padding: 4px;
                }
            }
            .experiment .verdict {
                padding: 4px;
            }
        }
        @media (max-height: 660px) and (max-width: 480px) {
            --pad: 5px;
            --tap: 32px;
            --gap: 4px;
            :deep(.sheet) {
                min-height: 536px;
                padding-block: 4px;
            }
            .experiment {
                .question h2 {
                    font-size: 14px;
                }
                .verdict {
                    padding: 4px;
                    p {
                        line-height: 1.3;
                        font-size: 12px;
                    }
                    button {
                        font-size: 13px;
                        padding: 4px 7px;
                    }
                }
            }
            .logbook {
                grid-template-columns: auto minmax(0, 1fr) 32px;
                .tiers button {
                    padding: 4px 6px;
                }
            }
        }
        @media (max-height: 379px) and (min-width: 481px) {
            :deep(.sheet) {
                min-height: 356px;
            }
        }
    }
</style>
