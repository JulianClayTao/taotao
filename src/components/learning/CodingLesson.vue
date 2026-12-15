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
                <h2>{{ mechanisms ? '设计机关' : '画一座花园' }}</h2>
                <div class="tools sizes" aria-label="地图大小">
                    <button
                        v-for="size in sizes"
                        :key="size.width"
                        :aria-pressed="size.width === rows[0].length && size.height === rows.length"
                        @click="gardenAction.resize(size)"
                        >{{ size.width }} × {{ size.height }}</button
                    >
                    <button
                        class="toggle-set"
                        :aria-pressed="mechanisms"
                        @click="gardenAction.toggle"
                        >{{ mechanisms ? '基础' : '机关' }}</button
                    >
                </div>

                <!-- 机关画笔沿用试玩时的图案，两个工具组都能直接擦除 -->
                <div class="brushes" :class="{ mechanisms }">
                    <button
                        v-for="(label, code) in brushes"
                        :key="code"
                        :aria-pressed="brush === code"
                        :aria-label="label"
                        @click="gardenAction.select(code)"
                        ><BoardTile v-if="features[code]" :tile="code" :box="code === 'B'" /><i
                            v-else
                            :data-brush="code"
                            >{{ icons[code] }}</i
                        >{{ label }}</button
                    >
                </div>
                <p>{{
                    mechanisms
                        ? '传送门成对摆放。木箱、圆靶、钥匙各有一个，重新放就会移动。'
                        : '点格子摆放，草地可以擦除。点「机关」设计传送门、冰面和星灯。'
                }}</p>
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
            <CodeDialog v-if="panel === 'help'" :title="lessonTitle" @close="pageAction.closeHelp">
                <div class="guide">
                    <h3>{{
                        example?.caption ?? (project ? '先画地图，再写程序' : chapter.title)
                    }}</h3>
                    <p>{{ guide }}</p>
                </div>
                <ProgramDemo :chapter="demoChapter" @lesson="pageAction.explain" />
                <div class="learn-actions">
                    <button v-if="canSpeak" @click="voiceAction.play(guide)">听讲解</button>
                    <button v-if="!project" @click="pageAction.remix">改编这关</button>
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
    import { ref, computed, reactive, onBeforeMount } from 'vue';
    import { useRoute } from 'vue-router';

    import BunnyPath from './BunnyPath.vue';
    import LessonFrame from './LessonFrame.vue';
    import BoardTile from './coding/BoardTile.vue';
    import ChapterMap from './coding/ChapterMap.vue';
    import CodeDialog from './coding/CodeDialog.vue';
    import GrowthBook from './coding/GrowthBook.vue';
    import BlockEditor from './coding/BlockEditor.vue';
    import ProgramDemo from './coding/ProgramDemo.vue';
    import ProjectShelf from './coding/ProjectShelf.vue';

    import { terrain, chapters, features, missions, lessonsPerChapter } from '@/config/coding';
    import { useProgramRun } from '@/hooks/useProgramRun';
    import { useLessonVoice } from '@/hooks/useLessonVoice';
    import { firstSteps, calendarDay, recordAttempt } from '@/utils/learning/coach';
    import { paintTile, resizeGarden } from '@/utils/learning/program';
    import {
        loadBook,
        saveBook,
        newProject,
        readProject,
        projectLimit
    } from '@/services/learning/codeBook';
    import { recordStudy } from '@/services/learning/studyLog';

    const icons = { S: '🐰', H: '🏠', C: '🥕', F: '🌸', '~': '≈', '.': '🌱' };
    const instructions = {
        I: '小兔会直直滑到下一块陆地，给冰面留个出口。',
        P: '放两个旋涡，从一个进去，从另一个出来。',
        '*': '每踩一次就切换亮暗，回家前要全部点亮。',
        B: '给木箱后面留个站位，前面留出推行的空地。',
        T: '把木箱推到圆靶，再回到小屋。',
        K: '拿到钥匙，所有栅栏都会打开。',
        D: '钥匙要放在栅栏外，小兔才能拿到。',
        '.': '点格子擦除。小兔和小屋要用对应的画笔移动。'
    };
    const sizes = [
        { width: 5, height: 4 },
        { width: 6, height: 5 },
        { width: 7, height: 6 }
    ];
    const book = reactive(loadBook());
    const requested = useRoute().query.retry;
    const panel = ref('');
    const example = ref(null);
    const work = ref(-1);
    const editing = ref(false);
    const session = ref(0);
    const brush = ref('C');
    const mechanisms = ref(false);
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
    const brushes = computed(() =>
        mechanisms.value ? { ...features, '.': terrain['.'] } : terrain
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
    const objective = computed(() => {
        const cells = rows.value.join('');
        const goals = [];
        if (cells.includes('K')) goals.push('拿钥匙');
        if (cells.includes('B')) goals.push('推箱上靶');
        if (cells.includes('*')) goals.push('点亮全部星灯');
        if (carrots.value) goals.push('采齐胡萝卜');
        if (!goals.length) return '带小兔走到小屋。';
        return goals.join('、') + '，最后回到小屋。';
    });
    const demoChapter = computed(() => {
        if (!project.value) return Math.floor(book.level / lessonsPerChapter);
        const cells = rows.value.join('');
        const tools = ['I', 'P', '*', 'B', 'K'];
        const placed = tools.filter((tile) => cells.includes(tile));
        if (placed.length > 1) return 11;
        if (placed.length === 1) return 6 + tools.indexOf(placed[0]);
        return 0;
    });
    const lessonTitle = computed(() => {
        if (example.value) return '学一学 · ' + example.value.label;
        return project.value ? '我的花园' : chapter.value.name + ' · ' + chapter.value.skill;
    });
    const guide = computed(() => {
        if (example.value) return example.value.concept;
        return project.value
            ? '点基础或机关画笔布置地图，再写程序。' + objective.value
            : chapter.value.tip;
    });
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
        if (editing.value && instructions[brush.value]) return instructions[brush.value];
        if (editing.value)
            return book.saved ? '地图自动保存，画好就去写程序吧。' : '选一个画笔，点格子摆放。';
        if (message.value) return message.value;
        if (plan.value?.blocked)
            return '第 ' + (problem.value + 1) + ' 块走不通。点红色积木改一改。';
        if (project.value) return objective.value;
        if (chapter.value.theme) return chapter.value.tip;
        if (mission.value.starter) return '这段程序有个小错误。点单步，看看哪里走错了。';
        if (prompt.value) return prompt.value.text;
        if (book.level >= 4 * lessonsPerChapter)
            return '在重复里加花朵指令，让它走一次、跳过一次。';
        if (book.level >= 3 * lessonsPerChapter) return '试试重复积木，把相同的动作放成一组。';
        return '采齐 ' + carrots.value + ' 根胡萝卜，再回到小屋。';
    });

    onBeforeMount(() => {
        if (typeof requested !== 'string' || !/^\d+$/.test(requested)) return;
        const index = Number(requested);
        if (book.practice[index] > 0) pageAction.choose(index);
    });

    const pageAction = {
        save() {
            book.saved = saveBook(book);
        },

        explain(item) {
            voiceAction.stop();
            example.value = item;
        },

        open(name) {
            runAction.pause();
            pageAction.explain(null);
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
            const feature = [...project.value.rows.join('')].find((tile) =>
                Object.hasOwn(features, tile)
            );
            mechanisms.value = Boolean(feature);
            brush.value = feature || 'C';
            pageAction.start();
            if (feature && !issue.value) message.value = objective.value;
        },

        remix() {
            const copy = readProject({
                name: mission.value.name + ' · 改编',
                rows: rows.value,
                blocks: blocks.value
            });
            if (copy) pageAction.create(copy);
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
            const assisted = hints.value > 0 || book.practice[i] > 0;
            const outcome = assisted ? 'guided' : 'independent';
            recordStudy('coding', i, success ? outcome : 'retry');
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
            recordStudy('coding', book.level, 'retry');
            hints.value++;
            const detail = hints.value > 1 || book.practice[book.level] >= 2;
            const text = detail ? mission.value.hint : chapter.value.tip;
            message.value = text;
            voiceAction.play(text);
        }
    };

    const gardenAction = {
        toggle() {
            mechanisms.value = !mechanisms.value;
            gardenAction.select(mechanisms.value ? 'I' : 'C');
        },

        select(code) {
            voiceAction.stop();
            message.value = '';
            brush.value = code;
        },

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
            const cell = rows.value.join('')[i];
            if (cell === 'S' || cell === 'H') {
                message.value = '要移动' + terrain[cell] + '，选它的画笔，再点另一块空地。';
                return;
            }
            const updated = paintTile(rows.value, i, brush.value);
            if (updated === rows.value && brush.value === 'P' && cell !== 'P') {
                message.value = '已经有两个传送门啦，先用草地擦掉一个吧。';
                return;
            }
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
            flex-wrap: wrap;
            gap: 6px;
            button {
                flex: 1;
                padding-inline: 3px;
                min-width: 70px;
                font-size: 14px;
            }
        }
        @media (max-height: 520px) and (min-width: 481px) {
            .guide {
                h3 {
                    display: none;
                }
                p {
                    font-size: 13px;
                    line-height: 1.3;
                }
            }
            .learn-actions button {
                min-height: 30px;
                padding: 2px;
            }
        }
        @media (max-width: 360px) {
            .learn-actions button {
                min-width: 60px;
                font-size: 13px;
            }
            .guide h3 {
                display: none;
            }
        }
        .designer .sizes {
            gap: 5px;
            .toggle-set {
                background: #f3e8ff;
                border-color: #d0b4f2;
                color: #6238a7;
                font-weight: 800;
            }
        }
        .designer .brushes.mechanisms {
            grid-template-columns: repeat(2, minmax(0, 1fr));
            button {
                display: flex;
                align-items: center;
                justify-content: center;
                gap: 6px;
                font-size: clamp(14px, 1.3vw, 20px);
                i {
                    font-size: 22px;
                }
                svg {
                    width: clamp(22px, 4vh, 38px);
                    height: auto;
                }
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
                .brushes.mechanisms {
                    grid-template-columns: repeat(4, minmax(0, 1fr));
                    gap: 4px;
                    button {
                        gap: 2px;
                        font-size: 13px;
                        padding: 2px;
                        svg {
                            width: 21px;
                        }
                        i {
                            font-size: 16px;
                        }
                    }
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
                .sizes button {
                    font-size: 12px;
                    padding: 2px;
                }
                .brushes.mechanisms {
                    gap: 4px;
                    button {
                        font-size: 13px;
                        padding: 1px;
                        i {
                            font-size: 16px;
                        }
                        svg {
                            width: 21px;
                        }
                    }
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
