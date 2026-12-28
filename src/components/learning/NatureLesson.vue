<template>
    <LessonFrame :temporary="!saved" class="nature" title="自然探秘" tools-label="观察记录">
        <!-- 选课时保留每段故事的观察进度 -->
        <template #settings>
            <nav class="topics routes" aria-label="自然小课堂">
                <button
                    v-for="(entry, index) in natureStories"
                    :key="entry.id"
                    :aria-pressed="index === current"
                    @click="lessonAction.choose(index)"
                >
                    <NatureSprite :kind="entry.id" />{{ entry.name }}
                    <span v-if="stamps.has(entry.id)" aria-label="已获得印章">★</span>
                </button>
            </nav>
        </template>

        <!-- 山谷里的道具可直接点按；同一步也能从文字操作区进入 -->
        <NatureCards
            v-if="mode !== 'story'"
            :key="story.id + mode"
            :story="story"
            :ordering="mode === 'order'"
            :stars="section.stars"
            :reading="reading"
            :can-speak="canSpeak"
            :speech-error="speechError"
            @speak="voiceAction.play"
            @toggle="lessonAction.listen"
            @retry="progressAction.retry"
            @earn="progressAction.earn"
            @next="lessonAction.choose((current + 1) % natureStories.length)"
        />
        <article v-else class="field">
            <header>
                <h2>{{ story.title }}</h2>
                <button
                    v-if="canSpeak"
                    class="listen"
                    :aria-pressed="reading"
                    @click="lessonAction.listen"
                >
                    <el-icon><Headset /></el-icon>{{ reading ? '关闭朗读' : '听讲解' }}
                </button>
            </header>
            <div class="viewport" :class="{ aiming: dragging }">
                <div class="valley" :class="{ photo: story.photo !== undefined }">
                    <svg
                        viewBox="0 0 256 128"
                        stroke-linecap="round"
                        stroke-linejoin="round"
                        role="img"
                        :aria-label="step.text"
                    >
                        <StoryScene :key="story.id" :story="story" :step="stepIndex" />
                    </svg>
                    <button
                        ref="target"
                        v-if="!asking"
                        class="spot"
                        :style="spotStyle"
                        :aria-label="'观察' + step.name"
                        :aria-pressed="exploring"
                        @click="lessonAction.explore"
                    >
                        <span aria-hidden="true">{{ exploring ? '−' : '+' }}</span>
                    </button>
                </div>
                <button
                    v-if="step.tool"
                    class="tool"
                    :aria-label="'点图' + step.action"
                    @click="dragAction.tap"
                    @pointerdown="dragAction.start"
                    @touchmove="dragAction.preventFling"
                    @pointermove="dragAction.move"
                    @pointerup="dragAction.finish"
                    @lostpointercapture="dragAction.cancel"
                    @pointercancel="dragAction.cancel"
                >
                    <NatureSprite :kind="step.tool" />
                    <span>{{ step.action }}</span>
                </button>
                <div v-if="solved" class="stamp" aria-hidden="true">
                    <NatureSprite :kind="story.id" /> 发现啦
                </div>
                <span v-if="step.tool" class="gesture" aria-hidden="true">{{
                    dragging ? '放到虚线圈里' : '点 ＋ 探索 · 拖道具试试'
                }}</span>
            </div>

            <!-- 观察与提问共用说明栏，答错后仍可回看任一步 -->
            <div class="guide">
                <div role="status" class="caption">
                    <strong>{{ caption }}</strong>
                    <p>{{ message }}</p>
                    <small v-if="speechError">{{ speechError }}</small>
                </div>
                <div v-if="asking && !solved" role="group" aria-label="选一选" class="answers">
                    <button
                        v-for="choice in story.choices"
                        :key="choice.label"
                        :class="{ retry: choice === attempted }"
                        @click="lessonAction.answer(choice)"
                        >{{ choice.label }}</button
                    >
                </div>
                <div v-else class="actions">
                    <button v-if="solved" @click="lessonAction.review">再玩一次</button>
                    <button
                        v-else
                        :disabled="position === 0"
                        @click="lessonAction.go(asking ? stepIndex : position - 1)"
                        >上一步</button
                    >
                    <button class="primary sunny" @click="lessonAction.advance"
                        >{{ nextLabel }} →</button
                    >
                </div>
            </div>
        </article>

        <!-- 记录页可回放已解锁的步骤，印章只计入一次 -->
        <template #tools>
            <nav class="games" aria-label="自然玩法">
                <button
                    v-for="game in games"
                    :key="game.id"
                    :aria-pressed="mode === game.id"
                    @click="lessonAction.switchMode(game.id)"
                    >{{ game.name }}</button
                >
            </nav>
            <section v-if="mode === 'story'" class="logbook">
                <h2>观察记录</h2>
                <ol aria-label="故事步骤">
                    <li v-for="(item, index) in story.steps" :key="item.name">
                        <button
                            :disabled="index > reached"
                            :aria-current="stepIndex === index ? 'step' : undefined"
                            @click="lessonAction.go(index)"
                        >
                            <b>{{ index + 1 }}</b
                            >{{ item.name }}
                        </button>
                    </li>
                </ol>
                <button v-if="asking" class="review" @click="lessonAction.go(stepIndex)"
                    >再看一眼</button
                >
                <div class="collection">
                    <h3
                        >自然印章 <span>{{ earnedCount }} / {{ natureStories.length }}</span></h3
                    >
                    <div class="stamps">
                        <span
                            v-for="entry in natureStories"
                            :key="entry.id"
                            :class="{ earned: stamps.has(entry.id) }"
                            :aria-label="entry.name + (stamps.has(entry.id) ? '已收集' : '未收集')"
                            role="img"
                        >
                            <NatureSprite :kind="entry.id" />
                        </span>
                    </div>
                    <p>{{
                        allEarned ? '集齐啦！讲一个故事给家人听吧。' : '答对最后一题，盖一枚印章。'
                    }}</p>
                </div>
            </section>
            <section v-else class="card-log">
                <h2>我的发现</h2>
                <div
                    v-for="entry in natureStories"
                    :key="entry.id"
                    :class="{ selected: story === entry }"
                >
                    <NatureSprite :kind="entry.id" />
                    <b>{{ entry.name }}</b>
                    <span>{{
                        book.sections[entry.id].stars.includes('排序') ? '✓ 已排序' : '待排序'
                    }}</span>
                    <span
                        >线索
                        {{
                            book.sections[entry.id].stars.filter((key) => key.startsWith('线索'))
                                .length
                        }}
                        / {{ entry.steps.length }}</span
                    >
                </div>
                <p>排好四张图，再听线索找一找。试着把小故事讲给家人听！</p>
            </section>
        </template>
    </LessonFrame>
</template>
<script setup>
    import { ref, computed, shallowRef, onBeforeUnmount } from 'vue';
    import { Headset } from '@element-plus/icons-vue';

    import StoryScene from './StoryScene.vue';
    import LessonFrame from './LessonFrame.vue';
    import NatureCards from './NatureCards.vue';
    import NatureSprite from './NatureSprite.vue';

    import { natureStories, natureChapters } from '@/config/natureStories';
    import { useLessonVoice } from '@/hooks/useLessonVoice';
    import { useLessonProgress } from '@/hooks/useLessonProgress';

    const games = [
        { id: 'story', name: '看故事' },
        { id: 'order', name: '排一排' },
        { id: 'clues', name: '猜一猜' }
    ];
    const mode = ref('story');
    const { book, section, position, saved, progressAction } = useLessonProgress(
        'nature',
        natureChapters
    );
    const attempted = shallowRef(null);
    const reading = ref(false);
    const exploring = ref(false);
    const target = ref(null);
    const dragging = ref(false);
    const missed = ref(false);
    let grab = null;
    let ignoreClick = false;
    const { canSpeak, speechError, voiceAction } = useLessonVoice();

    const current = computed(() => natureStories.findIndex((entry) => entry.id === book.active));
    const reached = computed(() =>
        natureChapters[current.value].keys.indexOf(section.value.reached)
    );
    const story = computed(() => natureStories[current.value]);
    const asking = computed(() => position.value >= story.value.steps.length);
    const solved = computed(
        () => section.value.at === '印章' && section.value.stars.includes('印章')
    );
    const stepIndex = computed(() => Math.min(position.value, story.value.steps.length - 1));
    const step = computed(() => story.value.steps[stepIndex.value]);
    const spotStyle = computed(() => {
        const [column, row, size] = step.value.spot;
        return {
            left: (column / 256) * 100 + '%',
            top: (row / 128) * 100 + '%',
            width: (size / 256) * 100 + '%'
        };
    });
    const stamps = computed(
        () =>
            new Set(
                natureStories
                    .filter((entry) => book.sections[entry.id].stars.includes('印章'))
                    .map((entry) => entry.id)
            )
    );
    const earnedCount = computed(() => stamps.value.size);
    const allEarned = computed(() => earnedCount.value === natureStories.length);
    const caption = computed(() => {
        if (solved.value) return allEarned.value ? '印章都集齐啦！' : '答对啦，收下这枚印章！';
        if (asking.value) return story.value.question;
        if (exploring.value) return step.value.name + '的小秘密';
        return step.value.name;
    });
    const message = computed(() => {
        if (missed.value) return '差一点！把道具拖到圆圈里松手，也可以直接点一下道具。';
        if (solved.value) return story.value.fact;
        if (asking.value)
            return attempted.value?.hint || '选一个答案吧。想不起来，可以点观察记录回看。';
        return exploring.value ? step.value.discovery : step.value.text;
    });
    const nextLabel = computed(() => {
        if (solved.value) return allEarned.value ? '回到开头' : '下个故事';
        return step.value.action || '考考我';
    });

    onBeforeUnmount(() => dragAction.cancel());

    const dragAction = {
        start(event) {
            if (event.button !== 0 || grab) return;
            ignoreClick = false;
            const element = event.currentTarget;
            element.setPointerCapture(event.pointerId);
            grab = { element, id: event.pointerId, left: event.clientX, top: event.clientY };
        },

        move(event) {
            if (grab?.id !== event.pointerId) return;
            const across = event.clientX - grab.left;
            const down = event.clientY - grab.top;
            if (!dragging.value && Math.hypot(across, down) < 7) return;
            dragging.value = true;
            grab.element.style.translate = across + 'px ' + down + 'px';
        },

        preventFling(event) {
            // 快速拖动后避免浏览器用下一次点按停止惯性滚动，轻触仍交给 click。
            if (dragging.value && event.cancelable) event.preventDefault();
        },

        finish(event) {
            if (grab?.id !== event.pointerId || !dragging.value) return;
            const bounds = target.value.getBoundingClientRect();
            const offsetX = event.clientX - bounds.left - bounds.width / 2;
            const offsetY = event.clientY - bounds.top - bounds.height / 2;
            ignoreClick = true;
            dragAction.cancel();
            if (Math.hypot(offsetX, offsetY) <= bounds.width / 2 + 16) lessonAction.advance();
            else {
                missed.value = true;
                lessonAction.narrate();
            }
        },

        cancel(event) {
            if (!grab) return;
            if (event && event.pointerId !== grab.id) return;
            grab.element.style.removeProperty('translate');
            grab = null;
            dragging.value = false;
        },

        tap(event) {
            if (!ignoreClick || event.detail === 0) lessonAction.advance();
            ignoreClick = false;
        }
    };

    const lessonAction = {
        narrate() {
            if (!reading.value || mode.value !== 'story') return;
            let line = caption.value + (asking.value ? '' : '。') + message.value;
            if (asking.value && !solved.value) {
                line += story.value.choices.map((choice) => choice.label).join('，') + '。';
            }
            voiceAction.play(line);
        },

        listen() {
            reading.value = !reading.value;
            if (reading.value) lessonAction.narrate();
            else voiceAction.stop();
        },

        switchMode(id) {
            if (mode.value === id) return;
            voiceAction.stop();
            dragAction.cancel();
            mode.value = id;
            lessonAction.narrate();
        },

        choose(index) {
            if (index === current.value && mode.value !== 'story') return;
            voiceAction.stop();
            progressAction.open(natureStories[index].id);
            lessonAction.go(position.value);
        },

        explore() {
            missed.value = false;
            exploring.value = !exploring.value;
            lessonAction.narrate();
        },

        go(page) {
            dragAction.cancel();
            missed.value = false;
            exploring.value = false;
            attempted.value = null;
            progressAction.open(story.value.id, natureChapters[current.value].keys[page]);
            lessonAction.narrate();
        },

        advance() {
            if (!solved.value) {
                lessonAction.go(position.value + 1);
                return;
            }
            if (allEarned.value) {
                progressAction.open(natureStories[0].id);
                lessonAction.review();
                return;
            }
            lessonAction.choose(natureStories.findIndex((entry) => !stamps.value.has(entry.id)));
        },

        answer(choice) {
            attempted.value = choice;
            if (choice.label === story.value.answer) {
                progressAction.open(story.value.id, '印章');
                progressAction.earn();
            } else progressAction.retry('印章');
            lessonAction.narrate();
        },

        review() {
            lessonAction.go(0);
        }
    };
</script>
<style scoped lang="scss">
    .nature.activity {
        --tint: #dff2de;
        --wash: #fff6d6;
        --ink: #274c3a;
        --accent: #2a7753;
        button {
            display: inline-flex;
            align-items: center;
            justify-content: center;
            gap: 7px;
        }
        .topics button {
            svg {
                width: 27px;
                height: 27px;
            }
            span {
                color: #ebad3b;
            }
        }
        .field {
            height: 100%;
            display: grid;
            grid-template-rows: auto minmax(0, 1fr) auto;
            gap: var(--gap);
            header {
                display: flex;
                align-items: center;
                justify-content: space-between;
                h2 {
                    font: 700 clamp(24px, 2.4vw, 34px)/1.15 var(--type);
                }
                .listen {
                    font-size: 14px;
                }
            }
        }
        .viewport {
            position: relative;
            overflow: hidden;
            display: grid;
            grid-template: minmax(0, 1fr) / minmax(0, 1fr);
            place-items: center;
            container-type: size;
            border-radius: calc(var(--curve) * 0.75);
            background: #b8e296 url('@/assets/learning/hills.webp') center / cover;
            .valley {
                width: clamp(100cqw, 200cqh, 153cqw);
                aspect-ratio: 2;
                position: relative;
                &.photo {
                    width: max(100cqw, 200cqh);
                }

                > svg {
                    display: block;
                    width: 100%;
                    height: 100%;
                }
                .spot {
                    position: absolute;
                    translate: -50% -50%;
                    min-width: 44px;
                    aspect-ratio: 1;
                    padding: 0;
                    border-radius: 50%;
                    border: 2px dashed transparent;
                    box-shadow: none;
                    background: transparent;
                    span {
                        position: absolute;
                        display: grid;
                        place-items: center;
                        right: -9px;
                        top: -7px;
                        width: clamp(22px, 3.4cqw, 32px);
                        aspect-ratio: 1;
                        border-radius: 50%;
                        border: 2px solid #254c42;
                        background: #fffadc;
                        box-shadow: 1px 2px #24464277;
                        color: #1f5548;
                        font: 800 18px/1 sans-serif;
                    }
                    &:is(:hover, :focus-visible, [aria-pressed='true']) {
                        border-color: #fffaaf;
                        box-shadow: 0 0 0 2px #2a514b70;
                        span {
                            background: #ffcf57;
                        }
                    }
                }
            }
            @container (aspect-ratio < 1.65) {
                .valley :deep(.sunshine) {
                    transform: translateX(21px);
                }
            }
            .gesture {
                position: absolute;
                right: 8px;
                bottom: 8px;
                padding: 6px 12px;
                border-radius: 22px;
                background: #163a38df;
                color: #fff7d7;
                pointer-events: none;
                font-size: 13px;
                @media (max-width: 620px), (max-height: 480px) {
                    display: none;
                }
            }
            &.aiming {
                .valley .spot {
                    background: #fff4a12b;
                    border: 3px dashed #ffffad;
                    box-shadow: 0 0 0 3px #2158448c;
                }
                .tool {
                    cursor: grabbing;
                    z-index: 1;
                    opacity: 0.8;
                }
            }
            @container (aspect-ratio > 2/1) {
                .valley {
                    width: 200cqh;
                }
            }
            .tool,
            .stamp {
                position: absolute;
                right: 4%;
                top: 8%;
                background: #fffce2;
                color: #244642;
                border: 3px solid white;
                border-radius: 18px;
                box-shadow: 0 5px 12px #22474430;
                display: grid;
                justify-items: center;
                gap: 2px;
                font: 700 clamp(14px, 2cqw, 22px)/1.2 var(--type);
                padding: clamp(4px, 0.8cqw, 10px);
                svg {
                    width: clamp(28px, min(9cqw, 18cqh), 90px);
                }
            }
            .tool {
                cursor: grab;
                user-select: none;
                touch-action: none;
                -webkit-touch-callout: none;
                &::after {
                    content: '';
                    position: absolute;
                    bottom: -19px;
                    width: 18px;
                    height: 12px;
                    background: #184e47;
                    clip-path: polygon(0 0, 100% 0, 50% 100%);
                }
                &:is(:hover, :focus-visible) {
                    background: #ffe49a;
                }
                @media (prefers-reduced-motion: no-preference) {
                    svg {
                        animation: beckon 1s ease-in-out infinite alternate;
                    }
                }
            }
            .stamp {
                transform: rotate(6deg);
                background: #ffe59a;
            }
        }
        .guide {
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 12px;
            .caption {
                margin: 0;
                strong {
                    display: block;
                    font-size: clamp(18px, 1.5vw, 22px);
                    margin-bottom: 4px;
                }
                p {
                    font-size: clamp(15px, 1.35vw, 19px);
                    line-height: 1.55;
                }
            }
            .actions,
            .answers {
                display: flex;
                gap: 8px;
                flex-shrink: 0;
            }
            .primary {
                background: #ffcd62;
                color: #433216;
                box-shadow: 0 3px #ba7f39;
            }
            .answers {
                button {
                    min-width: 68px;
                }
                .retry {
                    border-style: dashed;
                    color: #914221;
                    background: #ffecc2;
                }
            }
        }
        .games {
            display: grid;
            grid-template-columns: repeat(3, minmax(0, 1fr));
            gap: 5px;
            margin-bottom: var(--gap);
            button {
                padding-inline: clamp(5px, 1vw, 10px);
                font-size: clamp(14px, 1.15vw, 17px);
            }
        }
        .card-log {
            display: grid;
            gap: var(--gap);
            div {
                display: grid;
                grid-template-columns: auto minmax(0, 1fr);
                align-items: center;
                gap: 6px;
                padding: 7px;
                border-radius: 16px;
                background: #eef6eb;
                &.selected {
                    background: #ffe8ac;
                }
                svg {
                    width: 40px;
                    height: 40px;
                }
                span {
                    font-size: 14px;
                }
            }
            @media (max-height: 700px) {
                p {
                    display: none;
                }
            }
        }
        .logbook {
            h2 {
                margin: 4px 0 14px;
                font: 700 24px/1.25 var(--type);
            }
            ol {
                list-style: none;
                display: grid;
                gap: 10px;
                button {
                    width: 100%;
                    justify-content: start;
                    gap: 14px;
                    b {
                        background: #e6f4df;
                        border-radius: 100%;
                        color: #2b5446;
                        padding: 3px 7px;
                        font: 700 16px/1 var(--type);
                    }
                }
            }
            .review {
                margin-top: 12px;
                width: 100%;
            }
            .collection {
                border-top: 2px dashed #97a773;
                margin-top: 14px;
                padding-top: 12px;
                h3 {
                    display: flex;
                    justify-content: space-between;
                    font-size: 16px;
                }
                p {
                    margin-top: 12px;
                    font-size: 14px;
                    line-height: 1.6;
                }
                .stamps {
                    display: flex;
                    gap: 8px;
                    margin-top: 12px;
                    span {
                        width: 18%;
                        border-radius: 50%;
                        padding: 4px;
                        background: #f9f4ce;
                        border: 2px dashed #95a576;
                        svg {
                            display: block;
                            opacity: 0.33;
                            filter: grayscale(1);
                        }
                        &.earned {
                            background: #ffde8a;
                            border: 2px solid #ffc143;
                            svg {
                                filter: none;
                                opacity: 1;
                            }
                        }
                    }
                }
            }
        }
        @media (max-height: 630px) {
            .logbook .collection p {
                display: none;
            }
        }
        @media (max-width: 920px), (max-height: 560px) {
            --gap: 7px;
            :deep(.sheet) {
                grid-template-rows: auto auto minmax(0, 1fr);
                padding-inline: 8px;
            }
            :deep(.lesson-heading) {
                justify-self: stretch;
                h1 {
                    font-size: 24px;
                    margin-left: auto;
                }
            }
            .topics {
                grid-row: 2;
                width: 100%;
                margin-bottom: 0;
                gap: 5px;
                button {
                    flex: 1;
                    padding: 5px 6px;
                    gap: 3px;
                    font-size: clamp(13px, 3.5vw, 17px);
                    svg {
                        width: 22px;
                        height: 22px;
                    }
                    span {
                        font-size: 11px;
                    }
                }
            }
            :deep(.lesson-spread) {
                grid-row: 3;
                grid-template-columns: minmax(0, 1fr);
                grid-template-rows: minmax(0, 1fr) auto;
            }
            :deep(.lesson-main) {
                padding: 8px;
            }
            :deep(.lesson-side) {
                padding: 6px 6px 9px;
                border: 0;
            }
            .card-log {
                display: none;
            }
            .games {
                margin: 0;
                button {
                    min-height: 34px;
                }
            }
            .logbook {
                margin-top: 7px;
                h2,
                .review,
                .collection {
                    display: none;
                }
                ol {
                    grid-template-columns: repeat(4, minmax(0, 1fr));
                    gap: 5px;
                    button {
                        justify-content: center;
                        gap: 3px;
                        font-size: 14px;
                        padding: 3px;
                        b {
                            padding: 3px;
                            font-size: 14px;
                        }
                    }
                }
            }
            @media (orientation: portrait) {
                .field:has(.photo) {
                    grid-template-rows: auto minmax(0, 1fr) auto;
                    .viewport {
                        max-height: 91vw;
                        align-self: center;
                        height: 100%;
                    }
                    .guide {
                        padding: 8px;
                        border-radius: 16px;
                        background: #f2f8de;
                    }
                }
            }
            .guide {
                flex-wrap: wrap;
                gap: 5px;
                .actions,
                .answers {
                    flex: 1 0 auto;
                    justify-content: end;
                }
                .caption {
                    flex: 1 1 310px;
                }
            }
        }
        @media (max-width: 1190px) {
            .topics button {
                padding-inline: 6px;
                font-size: clamp(12px, 1.42vw, 16px);
                svg,
                span {
                    display: none;
                }
            }
        }
        @media (max-width: 920px) {
            .topics {
                gap: 1px;
                button {
                    padding-inline: clamp(4px, 1.25vw, 8px);
                    font-size: clamp(12px, 3.5vw, 16px);
                }
            }
        }
        @media (max-width: 620px) {
            .field header {
                h2 {
                    font-size: 20px;
                }
                .listen {
                    padding-inline: 6px;
                    gap: 3px;
                    font-size: 13px;
                }
            }
            .guide {
                .caption p {
                    font-size: 14px;
                }
                .answers,
                .actions {
                    width: 100%;
                    button {
                        flex: 1;
                        padding-inline: 5px;
                    }
                }
            }
        }
        @media (max-height: 560px) and (orientation: landscape) {
            :deep(.sheet) {
                grid-template-rows: auto minmax(0, 1fr);
            }
            :deep(.lesson-heading) {
                justify-self: start;
                h1 {
                    display: none;
                }
            }
            .topics {
                grid-row: 1;
                max-width: calc(100% - 149px);
                button {
                    font-size: clamp(12px, 2.4vw, 16px);
                }
            }
            :deep(.lesson-spread) {
                grid-row: 2;
            }
            .games button {
                min-height: 30px;
            }
            .field {
                grid-template-columns: minmax(0, 1fr) minmax(220px, 38%);
                grid-template-rows: auto minmax(0, 1fr);
                header {
                    grid-column: 2;
                    h2 {
                        font-size: 16px;
                    }
                    .listen {
                        font-size: 12px;
                        padding-inline: 4px;
                    }
                }
                .viewport {
                    grid-area: 1 / 1 / 3 / 2;
                }
            }
            .guide {
                align-content: center;
                .caption p {
                    font-size: 13px;
                    line-height: 1.3;
                }
                .caption strong {
                    font-size: 14px;
                }
                .actions button,
                .answers button {
                    min-width: 0;
                    padding: 2px 6px;
                    font-size: 14px;
                }
            }
        }
        @media (max-height: 345px) and (orientation: landscape) {
            .field {
                grid-template-rows: 36px minmax(0, 1fr);
                header .listen {
                    min-height: 34px;
                    padding-block: 3px;
                }
            }
        }
    }
    @keyframes beckon {
        to {
            transform: translateY(-4px);
        }
    }
</style>
