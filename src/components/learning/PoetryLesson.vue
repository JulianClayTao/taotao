<template>
    <LessonFrame
        :temporary="!saved"
        class="classroom poetry"
        :class="{ choosing: finding && !done }"
        title="古诗启蒙"
        tools-label="选诗"
    >
        <!-- 活动切换 -->
        <template #settings>
            <div class="routes" role="group" aria-label="诗词活动">
                <button
                    v-for="label in modes"
                    :key="label"
                    :aria-pressed="mode === label"
                    @click="poemAction.begin(label)"
                    >{{ label }}</button
                >
            </div>
        </template>

        <!-- 左侧是随诗切换的景色，右侧诗句可逐行点读 -->
        <article class="workshop">
            <!-- 读句找画，错选时可以听提示，答对再展开整首诗 -->
            <div v-if="finding && !done" class="picture-quiz">
                <button
                    v-for="entry in choices"
                    :key="entry.title"
                    :aria-label="entry.title"
                    :class="{ retry: mistake === entry.title }"
                    @click="poemAction.find(entry)"
                >
                    <PoemScene :scene="entry.scene" thumb class="backdrop" />
                    <PoemScene :scene="entry.scene" thumb class="illustration" />
                    <span v-if="mistake === entry.title">再看看</span>
                </button>
            </div>
            <div v-else class="scroll">
                <div class="scenery"><PoemScene :scene="poem.scene" :line="current" /></div>
                <div class="verses" :class="{ long: poem.lines[0].length > 6 }">
                    <h2 :style="{ '--letters': poem.title.length }">{{ poem.title }}</h2>
                    <p>〔{{ poem.dynasty || '唐' }}〕{{ poem.author }}</p>
                    <button
                        v-for="(line, i) in poem.lines"
                        :key="i"
                        :disabled="!reading && !done"
                        :aria-pressed="i === current"
                        @click="poemAction.read(i)"
                        >{{ poemAction.visible(i) ? line : '﹏﹏﹏' }}</button
                    >
                </div>
            </div>

            <!-- 赏析、补句、排序与白话诗意配对 -->
            <div class="practice">
                <div class="prompt">
                    <p role="status">{{ speechError || guidance }}</p>
                    <button
                        v-if="finding && !done && canSpeak"
                        @click="voiceAction.play(poem.lines[current])"
                        >听诗句</button
                    >
                    <button
                        v-else-if="matching && !done && canSpeak"
                        @click="voiceAction.play(poem.notes[current])"
                        >听诗意</button
                    >
                </div>
                <div v-if="reading || done" class="ribbon">
                    <button v-if="canSpeak" @click="voiceAction.play(poem.lines.join(''))"
                        >听全诗</button
                    >
                    <button v-if="canSpeak" @click="voiceAction.play(poem.notes[current])"
                        >听诗意</button
                    >
                    <button v-if="done" @click="poemAction.begin(mode)">再练习</button>
                    <button class="sunny" @click="poemAction.next">下一首 →</button>
                </div>
                <div v-else-if="!finding" class="bank">
                    <button
                        v-for="line in choices"
                        :key="line"
                        :class="{ retry: mistake === line }"
                        :disabled="matched.includes(line)"
                        @click="poemAction.answer(line)"
                        >{{ line }}</button
                    >
                </div>
            </div>
        </article>

        <!-- 分册诗目 -->
        <template #tools>
            <h2
                >我的诗集 <small>★ {{ stars.size }} / {{ total }}</small></h2
            >
            <div class="shelf">
                <button
                    v-for="book in collections"
                    :key="book.name"
                    :aria-label="book.name"
                    :aria-pressed="book === group"
                    @click="poemAction.select(book)"
                    ><span>{{ book.name }}</span
                    ><span class="brief">{{ book.short }}</span></button
                >
            </div>
            <div class="contents">
                <button
                    v-for="(item, i) in group.poems"
                    :key="item.title"
                    :aria-label="item.title"
                    :aria-pressed="i === index"
                    @click="poemAction.select(group, i)"
                >
                    <PoemScene v-if="!finding || done" :scene="item.scene" thumb /><b
                        v-if="stars.has(item.title)"
                        aria-hidden="true"
                        >★</b
                    ><span>{{ item.short || item.title }}</span
                    ><small>{{ item.author }}</small>
                </button>
            </div>
            <p v-if="finding && !done" class="tip">诗人看见了什么？选错了，听听提示再找一次。</p>
            <p v-else class="tip">点一句，听一句。<br />读懂诗意、补句或排序都能摘星。</p>
        </template>
    </LessonFrame>
</template>
<script setup>
    import { ref, computed } from 'vue';

    import PoemScene from './PoemScene.vue';
    import LessonFrame from './LessonFrame.vue';

    import { collections } from '@/config/poetry';
    import { shuffled } from '@/utils/games/session';
    import { useLessonVoice } from '@/hooks/useLessonVoice';
    import { useLessonProgress } from '@/hooks/useLessonProgress';

    const modes = ['看画读诗', '补诗句', '排诗句', '猜诗意', '找诗画'];
    const total = collections.reduce((sum, book) => sum + book.poems.length, 0);
    const chapters = collections.map((entry) => ({
        id: entry.name,
        keys: entry.poems.map((item) => item.title)
    }));
    const {
        book: log,
        position: index,
        saved,
        progressAction
    } = useLessonProgress('poetry', chapters);
    const mode = ref(modes[0]);
    const current = ref(0);
    const done = ref(false);
    const mistake = ref('');
    const choices = ref([]);
    const order = ref([]);
    const matched = ref([]);
    const { canSpeak, speechError, voiceAction } = useLessonVoice();
    const stars = computed(
        () => new Set(Object.values(log.sections).flatMap((section) => section.stars))
    );
    const group = computed(() => collections.find((entry) => entry.name === log.active));
    const poem = computed(() => group.value.poems[index.value]);
    const reading = computed(() => mode.value === modes[0]);
    const sorting = computed(() => mode.value === modes[2]);
    const matching = computed(() => mode.value === modes[3]);
    const finding = computed(() => mode.value === modes[4]);
    const guidance = computed(() => {
        if (reading.value) return poem.value.notes[current.value];
        if (done.value && finding.value) return '找对啦！' + poem.value.notes[current.value];
        if (done.value) return '整首诗读通啦！点诗句，再读一遍吧。';
        if (finding.value) {
            const hint = mistake.value ? poem.value.clue.hint : '点一幅相配的画。';
            return poem.value.lines[current.value] + ' ' + hint;
        }
        if (matching.value) {
            const clue = poem.value.notes[current.value];
            if (mistake.value)
                return '再想想，这句以“' + poem.value.lines[current.value][0] + '”开头。' + clue;
            return '找诗句（' + (matched.value.length + 1) + '/4）' + clue;
        }
        if (mistake.value) return '找找写这个意思的诗句吧。' + poem.value.notes[current.value];
        if (sorting.value) return '从头开始，选出第 ' + (current.value + 1) + ' 句。';
        return '空白处少了哪一句？';
    });

    const poemAction = {
        select(book, i) {
            progressAction.open(book.name, book.poems[i]?.title);
            poemAction.begin(mode.value);
        },

        next() {
            const next = index.value + 1;
            if (next < group.value.poems.length) poemAction.select(group.value, next);
            else
                poemAction.select(
                    collections[(collections.indexOf(group.value) + 1) % collections.length],
                    0
                );
        },

        begin(label) {
            voiceAction.stop();
            mode.value = label;
            mistake.value = '';
            done.value = false;
            current.value = 0;
            matched.value = [];
            if (reading.value) return;
            if (finding.value) {
                choices.value = shuffled(group.value.poems);
                // 只选画面中能找到具体景物的句子。
                const { lines } = poem.value.clue;
                current.value = lines[Math.floor(Math.random() * lines.length)];
                voiceAction.play(poem.value.lines[current.value]);
                return;
            }
            if (sorting.value || matching.value) {
                const lines = poem.value.lines;
                const indices = lines.map((_, i) => i);
                order.value = matching.value ? shuffled(indices) : indices;
                current.value = order.value[0];
                choices.value = shuffled(lines);
                if (choices.value.every((line, i) => line === lines[i])) choices.value.reverse();
                return;
            }
            current.value = 1 + Math.floor(Math.random() * 3);
            choices.value = shuffled(group.value.poems.map((item) => item.lines[current.value]));
        },

        visible(i) {
            if (reading.value || done.value) return true;
            if (sorting.value || matching.value) return matched.value.includes(poem.value.lines[i]);
            return i !== current.value;
        },

        read(i) {
            current.value = i;
            voiceAction.play(poem.value.lines[i]);
        },

        find(entry) {
            if (entry.title !== poem.value.title) {
                mistake.value = entry.title;
                progressAction.retry();
                voiceAction.play(poem.value.clue.hint);
                return;
            }
            done.value = true;
            progressAction.earn();
            voiceAction.play(poem.value.lines.join(''));
        },

        answer(line) {
            if (line !== poem.value.lines[current.value]) {
                progressAction.retry();
                mistake.value = line;
                voiceAction.play(poem.value.notes[current.value]);
                return;
            }
            mistake.value = '';
            voiceAction.play(line);
            if (sorting.value || matching.value) {
                matched.value.push(line);
                if (matched.value.length < order.value.length) {
                    current.value = order.value[matched.value.length];
                    return;
                }
            }
            done.value = true;
            progressAction.earn();
        }
    };
</script>
<style scoped lang="scss">
    .activity.poetry.classroom {
        --tint: #d9eadf;
        --wash: #f9ecd4;
        --accent: #31665e;
        --ink: #254740;
        :deep(.lesson-heading h1) {
            font-family: 'KaiTi', 'STKaiti', serif;
        }
        .picture-quiz {
            display: grid;
            grid-template: repeat(2, minmax(0, 1fr)) / repeat(2, minmax(0, 1fr));
            gap: var(--gap);
            button {
                position: relative;
                overflow: hidden;
                padding: 0;
                border: 3px solid white;
                display: grid;
                place-items: center;
                container-type: size;
                .backdrop {
                    position: absolute;
                    inset: 0;
                    filter: blur(10px);
                    opacity: 0.45;
                }
                .illustration {
                    position: relative;
                    width: min(100cqw, 106cqh);
                    height: min(100cqh, 106cqw);
                    border-radius: 10px;
                }
                &:hover {
                    border-color: var(--accent);
                }
                &.retry {
                    border-color: #d57742;
                }
                span {
                    position: absolute;
                    bottom: 6%;
                    left: 7%;
                    padding: 5px 12px;
                    background: #fff4d9;
                    border-radius: 20px;
                }
            }
        }
        .scroll {
            display: grid;
            container-type: size;
            grid-template: minmax(0, 1fr) / 50% minmax(0, 1fr);
            background: radial-gradient(ellipse at 70% 20%, #fffdf1, #f8edd7);
            border-radius: calc(var(--curve) * 0.73);
            overflow: hidden;
            .scenery {
                overflow: hidden;
                position: relative;
                mask-image: linear-gradient(90deg, black 78%, #000c 90%, transparent);
            }
            .verses {
                container-type: size;
                display: flex;
                align-items: center;
                justify-content: center;
                gap: 2cqh;
                text-align: center;
                flex-direction: column;
                font-family: 'KaiTi', 'STKaiti', serif;
                h2 {
                    font-size: min(10.5cqw, 10cqh, calc(88cqw / var(--letters)));
                    color: #314039;
                    letter-spacing: 0.06em;
                    line-height: 1.2;
                }
                p {
                    font-size: min(6cqw, 5.5cqh);
                    color: #826043;
                    letter-spacing: 0.08em;
                    margin: 1cqh 0 2cqh;
                }
                button {
                    background: transparent;
                    box-shadow: none;
                    border: 0;
                    border-radius: 0;
                    font:
                        400 min(9.6cqw, 9.5cqh)/1.25 'KaiTi',
                        'STKaiti',
                        serif;
                    min-height: 0;
                    width: 95%;
                    padding: 1cqh 1cqw;
                    opacity: 1;
                    &:is(:hover, [aria-pressed='true']) {
                        background: linear-gradient(
                            90deg,
                            transparent,
                            #ebcf9963 19% 80%,
                            transparent
                        );
                        color: #aa442e;
                    }
                }
                &.long button {
                    font-size: min(9.5cqw, 9.5cqh);
                }
            }
        }
        .practice {
            display: grid;
            gap: var(--gap);
            p {
                padding-inline: 4px;
                font-size: clamp(16px, 1.55vw, 22px);
                line-height: 1.45;
            }
            .prompt {
                display: flex;
                align-items: center;
                justify-content: space-between;
                gap: 4px;
                button {
                    flex: none;
                    font-size: 14px;
                    padding: 4px 8px;
                }
            }
            .bank {
                display: grid;
                grid-template-columns: repeat(2, 1fr);
                gap: var(--gap);
                button {
                    font-size: clamp(15px, 1.6vw, 22px);
                    padding-inline: 6px;
                    &.retry {
                        border-style: dashed;
                        background: #ffdbb9;
                        color: #673d2a;
                    }
                }
            }
        }
        h2 small {
            float: right;
            color: var(--accent);
            font-size: 17px;
        }
        .shelf,
        .contents {
            display: grid;
            gap: var(--gap);
            margin-top: var(--gap);
        }
        .shelf {
            grid-template-columns: repeat(2, minmax(0, 1fr));
            gap: clamp(5px, 1vh, 10px);
            button {
                min-height: clamp(33px, 5vh, 52px);
                font-size: clamp(14px, 1.2vw, 18px);
                .brief {
                    display: none;
                }
                padding-inline: 6px;
            }
        }
        .contents button {
            display: flex;
            align-items: center;
            gap: 7px;
            min-height: clamp(38px, 7vh, 78px);
            span {
                line-height: 1.15;
            }
            padding-inline: 7px;
            font-size: clamp(16px, 1.55vw, 21px);
            position: relative;
            .painting-scene {
                height: clamp(28px, 5.6vh, 55px);
                width: clamp(28px, 5.6vh, 55px);
                flex: none;
                border-radius: 10px;
            }
            b {
                position: absolute;
                left: 2px;
                top: -4px;
                font-size: 18px;
                color: #ffc652;
                text-shadow: 0 1px 3px #623822;
            }

            small {
                margin-left: auto;
                font-size: 13px;
            }
        }
        @media (max-width: 1180px) and (min-width: 761px) {
            .contents button small {
                display: none;
            }
        }
        .tip {
            margin-top: var(--gap);
            font-size: 14px;
            line-height: 1.8;
        }
        @media (max-width: 760px), (max-height: 520px) {
            .shelf button {
                span:first-child {
                    display: none;
                }
                .brief {
                    display: inline;
                }
            }
        }
        @media (max-width: 760px) and (min-height: 521px), (max-width: 480px) {
            :deep(.lesson-side h2),
            .tip {
                display: none;
            }
            .shelf,
            .contents {
                margin: 0;
                gap: 5px;
            }
            .shelf {
                grid-template-columns: repeat(5, minmax(0, 1fr));
                button {
                    min-height: 32px;
                    font-size: clamp(12px, 3.5vw, 16px);
                    padding: 5px 6px;
                }
            }
            .contents {
                grid-template-columns: repeat(2, 1fr);
                margin-top: 7px;
                button {
                    min-height: 36px;
                    gap: 4px;
                    font-size: clamp(14px, 3.7vw, 19px);
                    .painting-scene {
                        width: 30px;
                        height: 30px;
                        border-radius: 7px;
                    }
                    padding: 4px 8px;
                    small {
                        display: none;
                    }
                }
            }
            .scroll {
                grid-template-columns: 42% minmax(0, 1fr);
                .verses {
                    gap: 0.6vh;
                    h2 {
                        font-size: min(12cqw, 10cqh, calc(88cqw / var(--letters)));
                    }
                    p {
                        font-size: min(8cqw, 7cqh);
                    }
                    button {
                        font-size: min(13cqw, 10cqh);
                    }
                    &.long button {
                        font-size: min(11cqw, 10cqh);
                    }
                }
            }
            .practice {
                .ribbon {
                    gap: 3px;
                    button {
                        font-size: 14px;
                        padding: 6px 11px;
                    }
                }
                p {
                    font-size: 15px;
                }
            }
        }
        @media (min-width: 761px) and (max-aspect-ratio: 1/1) {
            &.choosing {
                :deep(.lesson-spread) {
                    grid-template: minmax(0, 1fr) auto / minmax(0, 1fr);
                }
                .shelf {
                    grid-template-columns: repeat(5, minmax(0, 1fr));
                }
                .contents {
                    grid-template-columns: repeat(4, minmax(0, 1fr));
                    button {
                        justify-content: center;
                        min-height: 48px;
                        small {
                            display: none;
                        }
                    }
                }
                .tip {
                    display: none;
                }
            }
        }
        @media (max-height: 765px) {
            .tip {
                display: none;
            }
        }
        @media (min-width: 761px) and (min-height: 521px) and (max-height: 690px) {
            .shelf,
            .contents {
                gap: 5px;
                margin-top: 5px;
            }
            .contents button {
                padding-block: 2px;
                min-height: 39px;
            }
        }
        @media (min-width: 761px) and (max-aspect-ratio: 1/1),
            (max-width: 500px) and (min-height: 760px) {
            .scroll {
                grid-template: 45% minmax(0, 1fr) / minmax(0, 1fr);
                .scenery {
                    mask-image: linear-gradient(black 80%, transparent);
                }
                .verses {
                    gap: 1cqh;
                }
            }
        }
        @media (max-height: 520px) and (min-width: 481px) {
            .shelf {
                grid-template-columns: repeat(5, minmax(0, 1fr));
            }
            .shelf,
            .contents {
                margin-top: 5px;
                gap: 4px;
                button {
                    font-size: 13px;
                    min-height: var(--tap);
                    padding: 4px 8px;
                    small {
                        display: none;
                    }
                    .painting-scene {
                        height: 23px;
                        width: 23px;
                        border-radius: 5px;
                    }
                    b {
                        font-size: 14px;
                    }
                }
            }
            .shelf button {
                padding-inline: 0;
                font-size: 12px;
            }
            .practice p {
                font-size: 14px;
            }
            .scroll .verses {
                gap: 0;
            }
        }
    }
</style>
