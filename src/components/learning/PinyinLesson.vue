<template>
    <LessonFrame
        :temporary="!saved"
        class="classroom phonics"
        title="拼音启蒙"
        tools-label="拼音表"
    >
        <!-- 从拼读场景进入各类字卡 -->
        <template #settings>
            <div class="routes" role="group" aria-label="学习内容">
                <button
                    v-for="entry in topics"
                    :key="entry.name"
                    :aria-pressed="entry === topic"
                    @click="cardAction.changeTopic(entry)"
                    >{{ entry.name }}</button
                >
            </div>
        </template>

        <!-- 车厢显示拼音的组成，选对后列车开动 -->
        <article class="workshop">
            <div class="station" :class="{ go: solved }">
                <div class="sign"
                    ><span>{{ sectionName }}　{{ position + 1 }} / {{ cards.length }}</span>
                    <button
                        v-if="canSpeak"
                        @click="voiceAction.play(blending && solved ? card.sentence : card.word)"
                        ><el-icon><Headset /></el-icon>
                        {{ blending && solved ? '听例句' : '听例词' }}</button
                    ></div
                >
                <div class="word">
                    <WordPicture v-if="blending" :index="position" />
                    <ruby
                        v-for="(character, index) in card.word"
                        :key="index"
                        :class="{ highlight: index === target }"
                        >{{ character }}<rt v-if="index === target">{{ clue }}</rt></ruby
                    >
                </div>
                <div class="track"></div>
                <div class="train" lang="zh-Latn">
                    <template v-if="blending"
                        ><b :class="{ waiting: needInitial }">{{
                            needInitial ? '?' : card.initial
                        }}</b
                        ><i>+</i
                        ><b :class="{ waiting: !needInitial && !solved }">{{
                            solved || stage === 1 ? card.final : '?'
                        }}</b
                        ><i>=</i><b>{{ solved ? card.reading : '?' }}</b></template
                    >
                    <b v-else>{{ quiz || isTone ? card.reading : card.symbol }}</b>
                    <img src="@/assets/learning/train.svg" alt="" />
                </div>
            </div>

            <!-- 每题可多次尝试 -->
            <div class="practice">
                <p role="status">{{ speechError || feedback }}</p>
                <div class="ribbon">
                    <template v-if="quiz">
                        <div class="choices" role="group" aria-label="选择答案">
                            <button
                                v-for="choice in choices"
                                :key="choice"
                                :disabled="solved"
                                :class="{
                                    right: solved && choice === answer,
                                    retry: !solved && choice === answer
                                }"
                                @click="quizAction.pick(choice)"
                                >{{ choice }}</button
                            >
                        </div>
                        <button v-if="!blending" @click="cardAction.select(card)">认读</button>
                        <button class="sunny" @click="quizAction.next">{{
                            solved ? '下一题' : '换一题'
                        }}</button>
                    </template>
                    <template v-else>
                        <button @click="cardAction.step(-1)">上一张</button>
                        <button @click="cardAction.step(1)">下一张</button>
                        <button class="sunny" @click="quizAction.next">试试小测</button>
                    </template>
                </div></div
            >
        </article>

        <!-- 认读索引保持教材顺序 -->
        <template #tools>
            <div class="index-title">
                <div v-if="blending" class="levels" role="group" aria-label="拼读难度">
                    <button
                        v-for="(label, i) in stages"
                        :key="label"
                        :aria-pressed="stage === i"
                        @click="cardAction.level(i)"
                        >{{ label }}</button
                    >
                </div>
                <h2 v-else>{{ topic.name }}表</h2
                ><span>★ {{ section.stars.length }} / {{ cards.length }}</span></div
            >
            <WordBooks
                v-if="blending"
                :index="position"
                @select="cardAction.select(blends[$event])"
            />
            <div class="chart" :class="{ wide: isTone }">
                <button
                    v-for="entry in visibleCards"
                    :key="entry.symbol"
                    :aria-label="entry.symbol"
                    :aria-pressed="card === entry && (!quiz || blending)"
                    :class="{ earned: section.stars.includes(entry.symbol) }"
                    @click="cardAction.select(entry)"
                    ><WordPicture v-if="blending" :index="entry.index" />{{ entry.symbol
                    }}<small v-if="isTone">{{ entry.reading }}</small></button
                >
            </div>
            <p class="note">{{
                blending ? '按亮起的车厢拼读，每种玩法都能摘星。' : '点选字卡，读完来试试小测吧。'
            }}</p>
        </template>
    </LessonFrame>
</template>
<script setup>
    import { ref, computed, shallowRef } from 'vue';
    import { Headset } from '@element-plus/icons-vue';

    import WordBooks from './WordBooks.vue';
    import LessonFrame from './LessonFrame.vue';
    import WordPicture from './WordPicture.vue';

    import { blends, wordPage, pinyinTopics } from '@/config/pinyin';
    import { shuffled } from '@/utils/games/session';
    import { useLessonVoice } from '@/hooks/useLessonVoice';
    import { useLessonProgress } from '@/hooks/useLessonProgress';

    const stages = ['选韵母', '选声母', '自己拼'];
    const topics = [{ name: '拼读列车', sections: [{ cards: blends }] }, ...pinyinTopics];
    const trainIds = [topics[0].name, ...stages.slice(1)];
    const similar = [
        ['b', 'p', 'm', 'f'],
        ['d', 't', 'n', 'l'],
        ['g', 'k', 'h'],
        ['j', 'q', 'x'],
        ['zh', 'ch', 'sh', 'r'],
        ['z', 'c', 's']
    ];
    const chapters = topics.map((entry) => ({
        id: entry.name,
        keys: entry.sections.flatMap((group) => group.cards.map((item) => item.symbol))
    }));
    const { book, section, position, saved, progressAction } = useLessonProgress('pinyin', [
        ...chapters,
        ...trainIds.slice(1).map((id) => ({ id, keys: chapters[0].keys }))
    ]);
    const quiz = ref(trainIds.includes(book.active));
    const assembled = ref(false);
    const symbols = shallowRef([]);
    const answer = ref('');
    const { canSpeak, speechError, voiceAction } = useLessonVoice();

    const stage = computed(() => trainIds.indexOf(book.active));
    const blending = computed(() => stage.value >= 0);
    const topic = computed(() =>
        blending.value ? topics[0] : topics.find((entry) => entry.name === book.active)
    );
    const cards = computed(() => topic.value.sections.flatMap((section) => section.cards));
    const card = computed(() => cards.value[position.value]);
    const visibleCards = computed(() => (blending.value ? wordPage(position.value) : cards.value));
    const sectionName = computed(() => {
        const group = topic.value.sections.find((entry) => entry.cards.includes(card.value));
        return group.name || topic.value.name;
    });
    const needInitial = computed(() => stage.value > 0 && !assembled.value);
    const choices = computed(() => {
        if (!blending.value) return symbols.value;
        if (stage.value === 0 || (stage.value === 2 && assembled.value))
            return shuffled(card.value.choices);
        const initial = card.value.initial;
        const group = similar.find((items) => items.includes(initial));
        const others = shuffled(group.filter((item) => item !== initial));
        return shuffled([initial, ...others.slice(0, 2)]);
    });
    const isTone = computed(() => topic.value.name === '声调');
    const target = computed(() => (card.value.symbol === '轻声' ? 1 : 0));
    const solved = computed(() => {
        if (stage.value === 1) return assembled.value;
        if (needInitial.value) return false;
        return answer.value === (card.value.final || card.value.symbol);
    });
    const clue = computed(() => {
        if (quiz.value && !solved.value) return '？';
        return isTone.value ? card.value.symbol : card.value.reading;
    });
    const feedback = computed(() => {
        const entry = card.value;
        if (solved.value) {
            if (blending.value) return `开车啦！${entry.reading}，${entry.word}。${entry.sentence}`;
            return '答对了！' + entry.symbol + '，跟着读一遍“' + entry.word + '”。';
        }
        if (!quiz.value)
            return entry.symbol === 'ün'
                ? 'ün 跟 y 拼成 yun 时，ü 上的两点省去。'
                : topic.value.hint;
        if (needInitial.value)
            return answer.value
                ? '慢慢读“' + entry.reading + '”，听听开头的声音。'
                : '“' + entry.symbol + '”的声母是什么？先装好第一节车厢。';
        if (assembled.value && !answer.value)
            return '声母选对了！再给“' + entry.symbol + '”装上韵母。';
        if (blending.value)
            return answer.value
                ? '跟着读“' + entry.reading + '”，找找后半段。'
                : '“' + entry.symbol + '”怎么拼？选一个韵母装进车厢。';
        if (answer.value) return '再读一读 ' + entry.reading + '，试试另一个答案。';
        return topic.value.question;
    });

    const cardAction = {
        changeTopic(entry) {
            if (topic.value === entry) return;
            progressAction.open(entry.name);
            cardAction.select(card.value);
        },

        level(i) {
            if (stage.value === i) return;
            progressAction.open(trainIds[i], card.value.symbol);
            cardAction.select(card.value);
        },

        select(entry) {
            voiceAction.stop();
            progressAction.open(book.active, entry.symbol);
            quiz.value = blending.value;
            assembled.value = false;
            answer.value = '';
        },

        step(offset) {
            const size = cards.value.length;
            cardAction.select(cards.value[(position.value + offset + size) % size]);
        }
    };

    const quizAction = {
        pick(choice) {
            if (solved.value) return;
            if (needInitial.value && choice === card.value.initial) {
                assembled.value = true;
                if (stage.value === 2) {
                    answer.value = '';
                    voiceAction.play(card.value.word);
                    return;
                }
            }
            answer.value = choice;
            if (!solved.value) return progressAction.retry();
            progressAction.earn();
            voiceAction.play(
                blending.value ? card.value.word + '。' + card.value.sentence : card.value.word
            );
        },

        next() {
            if (blending.value) {
                const rest = cards.value
                    .slice(position.value + 1)
                    .concat(cards.value.slice(0, position.value));
                cardAction.select(
                    rest.find((entry) => !section.value.stars.includes(entry.symbol)) || rest[0]
                );
                return;
            }
            const pool = shuffled(cards.value.filter((entry) => entry !== card.value));
            const target =
                pool.find((entry) => !section.value.stars.includes(entry.symbol)) || pool[0];
            const others = cards.value.filter((entry) => entry !== target);
            cardAction.select(target);
            symbols.value = shuffled([target, ...shuffled(others).slice(0, 2)]).map(
                (entry) => entry.symbol
            );
            quiz.value = true;
        }
    };
</script>
<style scoped lang="scss">
    .phonics.classroom {
        --tint: #dcf2ff;
        --wash: #f9f8ea;
        --accent: #2167ac;
        --ink: #234369;
        .station {
            position: relative;
            container-type: size;
            display: grid;
            place-items: center;
            overflow: hidden;
            border-radius: calc(var(--curve) * 0.72);
            background: #8ad3ed url('@/assets/learning/hills.webp') center / cover no-repeat;
            .sign {
                position: absolute;
                top: var(--gap);
                left: var(--gap);
                right: var(--gap);
                display: flex;
                align-items: center;
                justify-content: space-between;
                span {
                    background: #ffffffdc;
                    border-radius: 24px;
                    padding: 7px 12px;
                    font: 700 clamp(13px, 1.5vw, 17px)/1 var(--type);
                    color: var(--ink);
                }
                button {
                    min-height: 32px;
                    display: flex;
                    align-items: center;
                    gap: 5px;
                    font-size: 14px;
                }
            }
            .word {
                display: flex;
                align-items: baseline;
                justify-content: center;
                gap: 0.18em;
                position: absolute;
                bottom: 43%;
                padding: 0.13em 0.44em 0.18em 0.27em;
                background: white;
                border-radius: 0.43em;
                font:
                    bold min(15cqh, 14cqw)/1.08 'KaiTi',
                    'STKaiti',
                    serif;
                box-shadow:
                    inset 0 -0.06em #f3e9d2,
                    0 0.1em 0.28em #60492a26;
                svg {
                    width: 1.82em;
                    height: 1.82em;
                    align-self: center;
                    overflow: hidden;
                }
                .highlight {
                    color: #d85330;
                }
                rt {
                    font:
                        600 0.52em/1.2 Arial,
                        sans-serif;
                }
            }
            .track {
                position: absolute;
                bottom: 0;
                width: 100%;
                height: 9%;
                border-block: 0.8cqh solid #734731;
                background: repeating-linear-gradient(
                    90deg,
                    #b7764e 0 3.5%,
                    #77482e 3.5% 4.5%,
                    #604246 4.5% 6%
                );
                box-shadow:
                    inset 0 1.2cqh #d8e2e3,
                    inset 0 1.6cqh #485866;
            }
            .train {
                position: absolute;
                bottom: 8%;
                width: min(95cqw, 165cqh);
                display: flex;
                justify-content: center;
                align-items: center;
                font:
                    700 min(6cqw, 10cqh)/1 Arial,
                    sans-serif;
                b {
                    position: relative;
                    min-width: 18%;
                    text-align: center;
                    padding: 0.22em 0.16em;
                    background: linear-gradient(white, #fff7d8);
                    border: 0.07em solid #df833a;
                    border-radius: 0.25em;
                    box-shadow:
                        inset 0 -0.12em #ebc486,
                        0 0.14em #20877c,
                        0 0.22em #2d5161;
                    &.waiting {
                        color: #933d11;
                        border-color: #bc580c;
                        background: #ffdf7d;
                    }
                    &::before,
                    &::after {
                        content: '';
                        position: absolute;
                        width: 0.43em;
                        aspect-ratio: 1;
                        background: radial-gradient(#ffc362 0 18%, #577285 19% 40%, #29394f 42%);
                        bottom: -0.57em;
                        left: 9%;
                        border-radius: 50%;
                    }
                    &::after {
                        left: auto;
                        right: 9%;
                    }
                    &:last-of-type {
                        min-width: 25%;
                        background: linear-gradient(#ffed99, #ffbe4f);
                    }
                }
                i {
                    font-style: normal;
                    text-shadow: 0 2px #fff6c1;
                }
                img {
                    width: 25%;
                    align-self: end;
                }
            }
            @media (prefers-reduced-motion: no-preference) {
                &.go .train {
                    animation: depart 1.2s ease-in-out;
                }
            }
        }
        .practice {
            display: grid;
            gap: var(--gap);
            p {
                font-size: clamp(16px, 1.6vw, 23px);
                font-weight: 700;
                line-height: 1.35;
            }
            .choices {
                display: flex;
                gap: var(--gap);
                flex: 1;
                button {
                    flex: 1;
                    font-size: clamp(20px, 2vw, 30px);
                    min-height: clamp(44px, 7.6vh, 78px);
                    background: #edf6ff;
                    color: var(--accent);
                    border-color: #badbf5;
                    box-shadow: 0 3px #b0d6f4;
                    &.retry {
                        background: #ffd5ab;
                        color: #7c3827;
                    }
                    &.right {
                        opacity: 1;
                        background: #216557;
                        color: white;
                    }
                }
            }
        }
        .index-title {
            display: flex;
            .levels {
                display: flex;
                gap: 3px;
                button {
                    padding: 6px clamp(7px, 0.7vw, 12px);
                    min-height: 38px;
                    font-size: clamp(13px, 1.1vw, 16px);
                    white-space: nowrap;
                }
            }
            align-items: center;
            justify-content: space-between;
            span {
                font-weight: 700;
                font-size: clamp(13px, 1.15vw, 17px);
                color: #8f4d17;
                white-space: nowrap;
            }
        }
        .chart {
            container-type: inline-size;
            display: grid;
            grid-template-columns: repeat(4, minmax(0, 1fr));
            gap: var(--gap);
            margin-top: var(--gap);
            button {
                position: relative;
                padding: 3px 1px;
                font-size: clamp(16px, 8cqw, 26px);
                min-height: clamp(36px, 10vh, 94px);
                display: flex;
                align-items: center;
                justify-content: center;
                flex-direction: column;
                gap: 1px;
                svg {
                    height: clamp(20px, 5.3vh, 49px);
                    width: clamp(20px, 5.3vh, 49px);
                    overflow: hidden;
                }
                &:has(svg) {
                    font-size: clamp(14px, 2.35vh, 21px);
                    background: white;
                    color: var(--ink);
                }
                &:has(svg):is(:hover, [aria-pressed='true']) {
                    border-color: var(--accent);
                    box-shadow: 0 0 0 2px var(--accent);
                }
                @media (max-height: 620px), (max-width: 359px) {
                    svg {
                        display: none;
                    }
                }
                @media (min-width: 360px) and (max-width: 760px) and (min-height: 621px) {
                    &:has(svg) {
                        flex-direction: row;
                        font-size: 16px;
                        gap: 2px;
                    }
                    svg {
                        width: clamp(19px, 6.2cqw, 28px);
                        height: auto;
                        aspect-ratio: 1;
                    }
                }

                &.earned::after {
                    content: '★';
                    position: absolute;
                    top: 0;
                    right: 1px;
                    font-size: 12px;
                    color: #e49420;
                }
            }
            &.wide {
                grid-template-columns: repeat(2, minmax(0, 1fr));
                button {
                    flex-direction: row;
                    font-size: 18px;
                    small {
                        margin-left: 4px;
                    }
                }
            }
        }
        .word-books + .chart {
            @media (min-width: 761px) and (min-height: 621px) {
                grid-template-columns: repeat(3, minmax(0, 1fr));
                button {
                    min-height: clamp(66px, 13vh, 122px);
                    svg {
                        width: clamp(32px, 7.6vh, 75px);
                        height: clamp(32px, 7.6vh, 75px);
                    }
                }
            }
        }
        .note {
            margin-top: var(--gap);
            text-align: center;
            font-size: 14px;
            color: #496983;
        }
        @media (max-height: 600px) {
            .note {
                display: none;
            }
        }
        @media (max-width: 760px) and (min-height: 521px), (max-width: 480px) {
            .chart {
                grid-template-columns: repeat(6, minmax(0, 1fr));
                gap: 5px;
                button {
                    min-height: clamp(32px, 5vh, 49px);
                    font-size: clamp(14px, 4.8cqw, 17px);
                }
                &.wide {
                    grid-template-columns: repeat(3, minmax(0, 1fr));
                    button {
                        font-size: 16px;
                    }
                }
            }
            .note {
                display: none;
            }
            .practice {
                p {
                    font-size: 14px;
                }
                .choices button {
                    min-height: var(--tap);
                    padding: 5px 7px;
                    font-size: 17px;
                }
                .ribbon {
                    gap: 5px;
                    button {
                        padding: 6px 10px;
                    }
                }
            }
        }
        @media (max-height: 520px) and (min-width: 481px) {
            .index-title {
                .levels {
                    flex: 1;
                    button {
                        flex: 1;
                        padding: 3px 0;
                        min-height: 31px;
                        font-size: 12px;
                    }
                }
                .levels + span {
                    font-size: 12px;
                    margin-left: 2px;
                    word-spacing: -2px;
                }
            }
            .chart {
                gap: 5px;
                button {
                    min-height: clamp(28px, 9vh, 38px);
                    font-size: clamp(12px, 7.5cqw, 15px);
                }
            }
            .practice {
                p {
                    font-size: 14px;
                }
                .choices button {
                    font-size: 16px;
                    min-height: var(--tap);
                }
            }
        }
    }
    @keyframes depart {
        0%,
        100% {
            transform: translateX(0);
        }
        48% {
            transform: translateX(150%);
        }
        49% {
            opacity: 0;
        }
        50% {
            transform: translateX(-150%);
            opacity: 0;
        }
        51% {
            opacity: 1;
        }
    }
</style>
