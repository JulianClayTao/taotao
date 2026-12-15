<template>
    <LessonFrame class="coding" title="小兔编程" tools-label="编程工作台">
        <!-- 课程与作品的程序独立保存，切换时暂停播放 -->
        <template #settings>
            <nav class="routes" aria-label="小兔编程导航">
                <button :aria-pressed="!project" @click="pageAction.open('map')">关卡地图</button>
                <button :aria-pressed="!!project" @click="pageAction.create()">{{
                    project ? '新建花园' : '自由创作'
                }}</button>
                <button @click="pageAction.open('shelf')">我的作品</button>
                <button @click="pageAction.open('help')">学一学</button>
            </nav>
        </template>

        <!-- 任务标题和草场。编辑地图时，格子变成可点的画笔目标 -->
        <div class="stage">
            <div class="headline">
                <template v-if="project">
                    <input
                        aria-label="作品名称"
                        :value="project.name"
                        maxlength="18"
                        placeholder="给花园起个名字"
                        @input="pageAction.rename"
                    />
                    <button @click="pageAction.mode(!editing)">{{
                        editing ? '写程序' : '改地图'
                    }}</button>
                </template>
                <template v-else>
                    <button class="chapter" @click="pageAction.open('map')"
                        >{{ chapter.skill }} · {{ book.level + 1 }}/{{ missions.length }}</button
                    >
                    <h2>{{ mission.name }}</h2>
                    <button
                        class="achievements"
                        aria-label="成长手册"
                        @click="pageAction.open('growth')"
                        ><span>★ {{ book.stars.length }}</span></button
                    >
                </template>
                <button
                    v-if="!editing"
                    :aria-pressed="preview && !frame"
                    @click="pageAction.preview"
                    >预览</button
                >
            </div>
            <BunnyPath
                :puzzle="rows"
                :route="route"
                :collected="collected"
                :preview="plan"
                :theme="project ? '' : chapter.theme"
                :board="board"
                :teleport="frame?.portal !== undefined"
                :editing="editing"
                :won="won"
                @paint="gardenAction.paint"
            />

            <!-- 每步提示与结果就地替换，不弹窗阻断孩子的操作 -->
            <div class="coach" :class="{ success: won, alert: issue || frame?.error }">
                <button
                    v-if="canSpeak"
                    aria-label="听提示"
                    title="听提示"
                    @click="voiceAction.play(feedback)"
                >
                    <svg viewBox="0 0 24 24" aria-hidden="true">
                        <path d="M3 9h4l6-5v16l-6-5H3Z" fill="currentColor" />
                        <path
                            d="M16 8q4 4 0 8m3-11q7 7 0 14"
                            fill="none"
                            stroke="currentColor"
                            stroke-linecap="round"
                            stroke-width="2"
                        />
                    </svg>
                </button>
                <p role="status"
                    >{{ feedback }}<small v-if="speechError">（语音暂不可用）</small></p
                >
                <button v-if="won && !project" class="sunny" @click="pageAction.next">{{
                    book.level === missions.length - 1 ? '看成绩' : '下一关'
                }}</button>
                <button v-else-if="!project && !running" @click="pageAction.hint">提示</button>
            </div>
            <div class="controls" v-if="!editing">
                <button
                    class="go"
                    :class="{ suggested: prompt?.run }"
                    :disabled="!ready"
                    @click="runAction.toggle"
                >
                    {{ running ? 'Ⅱ 暂停' : playLabel }}
                </button>
                <button :disabled="!ready || running" @click="runAction.step">单步</button>
                <button @click="runAction.reset">复位</button>
                <button aria-label="切换速度" @click="pageAction.speed">{{ speed }}×</button>
                <div class="counter" v-if="carrots" aria-label="已采胡萝卜">
                    <svg viewBox="0 0 40 40" aria-hidden="true">
                        <path
                            fill="#309c5f"
                            d="M20 14Q18 -2 24 3L26 10Q34 -3 35 5L30 13Q43 10 35 16L24 19Z"
                        />
                        <path
                            fill="#ff9129"
                            stroke="#ce6618"
                            stroke-width="2"
                            d="M4 36Q8 14 17 12Q30 10 29 22Q25 30 4 36Z"
                        />
                        <path d="m12 20 5 3m-2 6 3 1" stroke="#c76620" stroke-width="2" />
                    </svg>
                    {{ collected.size }}/{{ carrots }}
                </div>
            </div>
        </div>

        <template #tools>
            <!-- 同一套积木可以用来闯关，也可以运行自己设计的地图 -->
            <div v-if="editing" class="designer">
                <h2>画一座花园</h2>
                <div class="tools sizes" aria-label="地图大小">
                    <button
                        v-for="size in sizes"
                        :key="size.width"
                        :aria-pressed="size.width === rows[0].length && size.height === rows.length"
                        @click="gardenAction.resize(size)"
                        >{{ size.width }} × {{ size.height }}</button
                    >
                </div>
                <div class="brushes">
                    <button
                        v-for="(label, code) in terrain"
                        :key="code"
                        :aria-pressed="brush === code"
                        @click="brush = code"
                        ><i :data-brush="code">{{ icons[code] }}</i
                        >{{ label }}</button
                    >
                </div>
                <p>选好画笔，点格子摆放。重新摆放小兔或小屋就能移动它。用草地擦除障碍。</p>
                <div class="tools">
                    <button :disabled="!history.length" @click="gardenAction.undo">撤销</button>
                    <button class="sunny" @click="pageAction.mode(false)">开始编程</button>
                </div>
            </div>
            <BlockEditor
                v-else
                :key="session"
                :blocks="blocks"
                :running="running"
                :frame="frame"
                :prompt="prompt"
                :problem="problem"
                @pause="runAction.pause"
                @update="pageAction.update"
            />
            <span class="save-note" v-if="!book.saved">本机存储不可用，仅本次有效</span>

            <GrowthBook
                v-if="panel === 'growth'"
                :book="book"
                @close="panel = ''"
                @choose="pageAction.choose"
            />
            <ChapterMap
                v-if="panel === 'map'"
                :book="book"
                @close="panel = ''"
                @choose="pageAction.choose"
            />
            <ProjectShelf
                v-if="panel === 'shelf'"
                :projects="book.projects"
                :saved="book.saved"
                @close="panel = ''"
                @open="pageAction.project"
                @import="pageAction.create"
                @create="pageAction.create()"
                @remove="pageAction.remove"
            />
            <CodeDialog
                v-if="panel === 'help'"
                :title="project ? '我的花园' : chapter.name + ' · ' + chapter.skill"
                @close="pageAction.closeHelp"
            >
                <div class="guide">
                    <h3>{{ project ? '先画地图，再写程序' : chapter.title }}</h3>
                    <p>{{ guide }}</p>
                </div>
                <ProgramDemo :chapter="project ? 0 : Math.floor(book.level / lessonsPerChapter)" />
                <div class="learn-actions">
                    <button v-if="canSpeak" @click="voiceAction.play(guide)">听讲解</button>
                    <button v-if="!project && mission.starter" @click="pageAction.restore"
                        >还原原程序</button
                    >
                    <button class="sunny" @click="pageAction.closeHelp">我来试试</button>
                </div>
            </CodeDialog>
        </template>
    </LessonFrame>
</template>
<script setup>
    import { ref, computed, reactive } from 'vue';

    import BunnyPath from './BunnyPath.vue';
    import LessonFrame from './LessonFrame.vue';
    import ChapterMap from './coding/ChapterMap.vue';
    import CodeDialog from './coding/CodeDialog.vue';
    import GrowthBook from './coding/GrowthBook.vue';
    import BlockEditor from './coding/BlockEditor.vue';
    import ProgramDemo from './coding/ProgramDemo.vue';
    import ProjectShelf from './coding/ProjectShelf.vue';

    import { terrain, chapters, missions, lessonsPerChapter } from '@/config/coding';
    import { useProgramRun } from '@/hooks/useProgramRun';
    import { useLessonVoice } from '@/hooks/useLessonVoice';
    import { firstSteps, calendarDay, recordAttempt } from '@/utils/learning/coach';
    import { paintTile, resizeGarden } from '@/utils/learning/program';
    import { loadBook, saveBook, newProject, projectLimit } from '@/services/learning/codeBook';

    const icons = { S: '🐰', H: '🏠', C: '🥕', F: '🌸', '~': '≈', '.': '🌱' };
    const sizes = [
        { width: 5, height: 4 },
        { width: 6, height: 5 },
        { width: 7, height: 6 }
    ];
    const book = reactive(loadBook());
    const panel = ref('');
    const work = ref(-1);
    const editing = ref(false);
    const session = ref(0);
    const brush = ref('C');
    const hints = ref(0);
    const history = ref([]);
    const { canSpeak, speechError, voiceAction } = useLessonVoice();
    const {
        board,
        frameIndex,
        frame,
        frames,
        running,
        won,
        speed,
        preview,
        plan,
        message,
        issue,
        route,
        collected,
        runAction
    } = useProgramRun(
        () => rows.value,
        () => blocks.value,
        () => level.value,
        (success) => pageAction.finish(success)
    );
    const project = computed(() => book.projects[work.value]);
    const level = computed(() => (project.value ? -1 : book.level));
    const chapter = computed(() => chapters[Math.floor(book.level / lessonsPerChapter)]);
    const mission = computed(() => missions[book.level]);
    const rows = computed(() => project.value?.rows ?? mission.value.rows);
    const blocks = computed(
        () => project.value?.blocks ?? book.drafts[book.level] ?? mission.value.starter ?? []
    );
    const carrots = computed(() => rows.value.join('').split('C').length - 1);
    const ready = computed(() => !issue.value && blocks.value.length > 0);
    const guide = computed(() =>
        project.value
            ? '地图和程序会自动存到我的作品。先摆好小兔和屋子，再让它采齐胡萝卜回家。'
            : chapter.value.tip
    );
    const problem = computed(() => {
        if (frame.value?.error) return frame.value.index;
        if (plan.value?.blocked) return frames.value.at(-1).index;
        return -1;
    });
    const playLabel = computed(() => {
        if (!frame.value) return '▶ 运行';
        if (frameIndex.value === frames.value.length - 1) return '▶ 再玩';
        return '▶ 继续';
    });
    const prompt = computed(() => {
        if (level.value !== 0 || book.stars.includes(0) || frame.value) return null;
        return firstSteps(blocks.value);
    });
    const feedback = computed(() => {
        if (editing.value && message.value) return message.value;
        if (issue.value) return issue.value;
        if (editing.value)
            return book.saved ? '地图自动保存，画好就去写程序吧。' : '选一个画笔，点格子摆放。';
        if (message.value) return message.value;
        if (plan.value?.blocked)
            return '第 ' + (problem.value + 1) + ' 块走不通。点红色积木改一改。';
        if (project.value)
            return carrots.value ? '让小兔采齐胡萝卜，最后停在小屋。' : '带小兔走到小屋。';
        if (chapter.value.theme) return chapter.value.tip;
        if (mission.value.starter) return '这段程序有个小错误。点单步，看看哪里走错了。';
        if (prompt.value) return prompt.value.text;
        if (book.level >= 4 * lessonsPerChapter)
            return '在重复里加花朵指令，让它走一次、跳过一次。';
        if (book.level >= 3 * lessonsPerChapter) return '试试重复积木，把相同的动作放成一组。';
        return '采齐 ' + carrots.value + ' 根胡萝卜，再回到小屋。';
    });

    const pageAction = {
        save() {
            book.saved = saveBook(book);
        },

        open(name) {
            runAction.pause();
            voiceAction.stop();
            panel.value = name;
        },

        start() {
            runAction.reset();
            voiceAction.stop();
            history.value = [];
            hints.value = 0;
            panel.value = '';
            preview.value = false;
            session.value++;
            pageAction.save();
        },

        choose(i) {
            work.value = -1;
            book.level = i;
            editing.value = false;
            pageAction.start();
        },

        next() {
            if (book.level === missions.length - 1) pageAction.open('map');
            else pageAction.choose(book.level + 1);
        },

        project(i) {
            work.value = i;
            editing.value = true;
            brush.value = 'C';
            pageAction.start();
        },

        create(imported) {
            if (book.projects.length >= projectLimit) {
                pageAction.open('shelf');
                return;
            }
            book.projects.push(imported ?? newProject(book.projects.length + 1));
            pageAction.project(book.projects.length - 1);
        },

        remove(i) {
            book.projects.splice(i, 1);
            if (work.value === i) pageAction.choose(book.level);
            else if (work.value > i) work.value--;
            pageAction.save();
        },

        rename(event) {
            project.value.name = event.target.value;
            pageAction.save();
        },

        mode(draw) {
            runAction.reset();
            voiceAction.stop();
            editing.value = draw;
        },

        update(list) {
            runAction.reset();
            voiceAction.stop();
            if (project.value) project.value.blocks = list;
            else book.drafts[book.level] = list;
            pageAction.save();
        },

        closeHelp() {
            voiceAction.stop();
            panel.value = '';
        },

        restore() {
            pageAction.update(mission.value.starter ?? []);
            panel.value = '';
            session.value++;
        },

        finish(success) {
            if (project.value) return;
            const i = book.level;
            recordAttempt(book, i, success, calendarDay());
            if (!success) {
                const misses = book.practice[i];
                if (misses === 2) message.value += ' 再点提示试试。';
                if (misses >= 3) message.value = mission.value.hint;
                pageAction.save();
                return;
            }
            if (!book.stars.includes(i)) {
                book.stars.push(i);
                const start = Math.floor(i / lessonsPerChapter) * lessonsPerChapter;
                const complete = missions
                    .slice(start, start + lessonsPerChapter)
                    .every((_, n) => book.stars.includes(start + n));
                if (complete)
                    message.value = '集齐六颗星，获得「' + chapter.value.name + '」奖章！';
                if (book.stars.length === missions.length)
                    message.value = '所有奖章集齐啦！去创作自己的花园吧。';
            }
            book.best[i] = Math.min(book.best[i] ?? Infinity, blocks.value.length);
            pageAction.save();
        },

        preview() {
            const enable = Boolean(frame.value) || !preview.value;
            runAction.reset();
            preview.value = enable;
        },

        speed() {
            if (speed.value === 1) speed.value = 2;
            else if (speed.value === 2) speed.value = 0.5;
            else speed.value = 1;
        },

        hint() {
            hints.value++;
            const detail = hints.value > 1 || book.practice[book.level] >= 2;
            const text = detail ? mission.value.hint : chapter.value.tip;
            message.value = text;
            voiceAction.play(text);
        }
    };

    const gardenAction = {
        resize({ width, height }) {
            const updated = resizeGarden(rows.value, width, height);
            if (!updated) {
                message.value = '边缘还有东西，先挪开或擦除再缩小。';
                return;
            }
            if (width !== rows.value[0].length || height !== rows.value.length)
                gardenAction.commit(updated);
        },

        paint(i) {
            const updated = paintTile(rows.value, i, brush.value);
            gardenAction.commit(updated);
        },

        commit(updated) {
            message.value = '';
            if (updated === rows.value) return;
            history.value.push(rows.value);
            if (history.value.length > 60) history.value.shift();
            project.value.rows = updated;
            pageAction.save();
        },

        undo() {
            message.value = '';
            project.value.rows = history.value.pop();
            pageAction.save();
        }
    };
</script>
<style scoped lang="scss">
    .school.coding {
        --wash: #fff2ce;
        --tint: #d8f4eb;
        --accent: #137563;
        --ink: #21494b;
        --side: clamp(330px, 34%, 462px);
        --space: clamp(9px, 1.5vh, 16px);
        :deep(.lesson-spread .lesson-side) {
            position: relative;
        }
        .stage {
            display: grid;
            grid-template-columns: minmax(0, 1fr);
            grid-template-rows: auto minmax(0, 1fr) auto auto;
            height: 100%;
            gap: var(--space);
            .headline,
            .controls,
            .coach {
                display: flex;
                align-items: center;
                gap: clamp(6px, 1vw, 12px);
                button {
                    padding-inline: clamp(8px, 1.1vw, 15px);
                    white-space: nowrap;
                }
            }
            .headline {
                .achievements {
                    background: #fff1c9;
                    color: #99520e;
                    white-space: nowrap;
                    padding-inline: 6px;
                    &::after {
                        content: ' 成长';
                        font-size: 14px;
                    }
                    span {
                        padding: 0;
                    }
                }
                .chapter {
                    color: var(--accent);
                    background: var(--tint);
                }
                h2 {
                    font-size: clamp(20px, 2.1vw, 30px);
                    margin-right: auto;
                }
                span {
                    font-size: 18px;
                    font-weight: 800;
                    color: #99520e;
                    background: #fff1c9;
                    padding: 5px 12px;
                    border-radius: 20px;
                }
                input {
                    min-width: 0;
                    flex: 1;
                    height: var(--tap);
                    background: #eef8f5;
                    color: var(--ink);
                    border: 1px solid var(--edge);
                    border-radius: 12px;
                    padding: 0 8px;
                    font-size: 16px;
                    font-weight: 700;
                }
            }
            .coach {
                background: #f0f8f4;
                padding: 8px 12px;
                border-radius: 16px;
                &.alert {
                    background: #ffebe3;
                    color: #a23e27;
                }
                &.success {
                    background: #fff1be;
                }
                p {
                    flex: 1;
                    line-height: 1.4;
                    font-weight: 700;
                    font-size: clamp(15px, 1.45vw, 20px);
                }
                button {
                    min-height: 36px;
                    font-size: 15px;
                }
                button[aria-label] {
                    padding: 0 7px;
                    border: 0;
                    box-shadow: none;
                    border-radius: 50%;
                    color: var(--accent);
                    svg {
                        width: 23px;
                        height: 23px;
                        display: block;
                    }
                }
            }
            .controls {
                .go.suggested {
                    outline: 3px solid #f3b734;
                    outline-offset: 2px;
                }
                .go {
                    flex: 1;
                    max-width: 224px;
                    color: white;
                    background: var(--accent);
                    box-shadow: 0 4px #075344;
                    font-size: clamp(16px, 1.6vw, 22px);
                }
                .counter {
                    margin-left: auto;
                    display: flex;
                    align-items: center;
                    font-weight: 800;
                    font-size: clamp(15px, 1.8vw, 24px);
                    svg {
                        width: 1.6em;
                    }
                }
            }
        }
        .designer {
            height: 100%;
            display: flex;
            flex-direction: column;
            justify-content: center;
            gap: var(--space);
            .brushes {
                display: grid;
                grid-template-columns: repeat(2, 1fr);
                gap: 9px;
                button {
                    padding: 5px 0;
                    i {
                        display: block;
                        font: normal clamp(25px, 4.5vh, 46px)/1.25 var(--type);
                    }
                }
            }
            .tools {
                display: flex;
                gap: 10px;
                button {
                    flex: 1;
                    padding-inline: 2px;
                }
            }
            p {
                font-weight: 700;
                line-height: 1.5;
            }
        }
        .save-note {
            position: absolute;
            bottom: 100%;
            right: 0;
            background: #fff3cf;
            padding: 2px 5px;
            color: #773a28;
            font-size: 12px;
        }
        .guide {
            line-height: 1.45;
            p {
                font-size: 14px;
            }
        }
        .learn-actions {
            display: flex;
            gap: 6px;
            button {
                flex: 1;
                padding-inline: 3px;
                font-size: 14px;
            }
        }
        .designer .sizes button {
            min-height: 32px;
            font-size: 14px;
        }
        @media (max-height: 380px) and (min-width: 481px) {
            .designer {
                gap: 4px;
                .brushes {
                    gap: 4px;
                    button {
                        padding-block: 0;
                    }
                }
            }
        }
        @media (max-width: 990px) {
            .stage .headline .achievements {
                &::after {
                    display: none;
                }
                span {
                    padding: 0;
                }
            }
        }
        @media (max-width: 990px), (max-height: 630px) {
            --side: clamp(270px, 34%, 340px);
            --space: 7px;
            .stage {
                .headline h2 {
                    font-size: 18px;
                }
                .coach {
                    padding: 5px 7px;
                    p {
                        font-size: 14px;
                    }
                    button {
                        min-height: 30px;
                        font-size: 14px;
                    }
                }
            }
        }
        @media (max-width: 760px) and (min-height: 521px), (max-width: 480px) {
            .stage {
                .headline {
                    h2 {
                        font-size: 16px;
                    }
                    span {
                        font-size: 14px;
                        padding: 4px 5px;
                    }
                    button {
                        font-size: 13px;
                        min-height: 32px;
                        padding-inline: 6px;
                    }
                }
                .controls {
                    button {
                        font-size: 14px;
                    }
                }
            }
            .designer {
                h2,
                p {
                    display: none;
                }
                .brushes {
                    grid-template-columns: repeat(3, 1fr);
                    button {
                        font-size: 14px;
                        i {
                            font-size: 22px;
                            display: inline;
                            vertical-align: middle;
                        }
                    }
                }
            }
        }
        @media (max-height: 520px) and (min-width: 481px) {
            --side: 36%;
            --space: 5px;
            .designer {
                h2,
                p {
                    display: none;
                }
                .brushes button {
                    font-size: 13px;
                    i {
                        font-size: 20px;
                        display: inline;
                        vertical-align: middle;
                    }
                }
            }
            .stage .headline span {
                font-size: 13px;
                padding: 4px;
            }
            .stage .headline h2 {
                font-size: 16px;
            }
        }
        @media (max-width: 660px) and (max-height: 520px) {
            :deep(.lesson-heading h1) {
                display: none;
            }
            .routes button {
                font-size: 13px;
            }
        }
        @media (max-height: 650px) and (max-width: 760px) {
            --tap: 32px;
            --space: 5px;
            .stage {
                .headline,
                .controls,
                .coach {
                    gap: 4px;
                    button {
                        font-size: 13px;
                        padding-inline: 6px;
                    }
                }
                .headline h2 {
                    font-size: 15px;
                }
                .coach {
                    min-height: 36px;
                    padding: 3px 6px;
                    p {
                        font-size: 12px;
                    }
                }
            }
        }
    }
</style>
