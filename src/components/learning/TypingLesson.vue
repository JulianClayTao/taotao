<template>
    <!-- 触屏或小窗口也能看见要求，直接切换到适合的课程 -->
    <LessonFrame
        v-if="!ready"
        title="键盘小邮局"
        class="post"
        :remember="false"
        tools-label="其他课程"
    >
        <template #settings
            ><div class="routes"><strong>仅电脑 Web · 需实体键盘</strong></div></template
        >
        <div class="notice">
            <LessonToy :index="8" />
            <h2>请用电脑键盘来投信</h2>
            <p>在电脑浏览器打开本课，把手放到 F 和 J 键上，跟小兔练指法。</p>
            <p v-if="!wide">已在电脑上？请放大窗口，至少需要 900 × 520。</p>
        </div>
        <template #tools>
            <nav class="alternatives">
                <h2>现在就能玩</h2>
                <RouterLink to="/learn/pinyin">点图学拼音 ›</RouterLink>
                <RouterLink to="/learn/coding">小兔编程 ›</RouterLink>
            </nav>
        </template>
    </LessonFrame>

    <!-- 练习只响应当前练习区的按键，Tab 离开后保留本题进度 -->
    <LessonFrame v-else title="键盘小邮局" class="post" tools-label="信件列表" :temporary="!saved">
        <template #settings>
            <div class="routes" role="group" aria-label="投递难度">
                <button
                    v-for="mode in deliveries"
                    :key="mode.id"
                    :aria-pressed="mode.id === book.active"
                    @click="postAction.open(mode.id)"
                    >{{ mode.name }}</button
                >
            </div>
        </template>
        <div class="workshop">
            <section
                ref="desk"
                class="practice"
                tabindex="0"
                aria-label="打字练习区"
                @click="postAction.focus"
                @keydown="postAction.type"
                @focus="active = true"
                @blur="active = false"
            >
                <!-- 信封上显示读音、例字与逐个填入的字母 -->
                <div class="valley" :class="{ sent: complete }">
                    <img class="rabbit" src="@/assets/learning/buddy.svg" alt="" />
                    <div class="letter" :key="book.active + section.at">
                        <div v-if="card" class="picture">
                            <WordPicture :index="card.index" />
                            <span
                                ><b>{{ card.symbol }}</b
                                >{{ showAnswer ? card.reading : '拼一拼' }}</span
                            >
                        </div>
                        <div v-else class="stamp">{{ section.at }}</div>
                        <div class="slots">
                            <strong>{{ headline }}</strong>
                            <div
                                ><span
                                    v-for="(key, i) in target"
                                    :key="i"
                                    :class="{ entered: i < typed, next: i === typed }"
                                    >{{ i < typed || showAnswer ? key : '·' }}</span
                                ></div
                            >
                        </div>
                    </div>
                    <LessonToy class="office" :index="8" />
                </div>

                <!-- 只画出键位，不提供会绕开实体键盘的点击输入 -->
                <div class="board" aria-hidden="true">
                    <div class="key-row" v-for="row in rows" :key="row">
                        <kbd
                            v-for="key in row"
                            :key="key"
                            :class="{
                                home: key === 'F' || key === 'J',
                                current: showAnswer && key === target[typed],
                                miss: key === mistake
                            }"
                            >{{ key }}</kbd
                        >
                    </div>
                </div>
                <p role="status" :class="{ warn: mistake }">{{ feedback }}</p>
            </section>

            <!-- 提示和跟读不会替孩子输入答案 -->
            <div class="ribbon">
                <span>{{ speechError || tip }}</span>
                <button v-if="card && canSpeak" @click="postAction.listen">听一听</button>
                <button v-if="!showAnswer" @click="postAction.reveal">看提示</button>
                <button v-if="complete" class="sunny" @click="postAction.next"
                    >{{ nextLabel }} ↵</button
                >
                <button v-else @click="postAction.open(book.active, section.at)">重新练</button>
            </div>
        </div>

        <!-- 每种玩法独立收集邮票，可以直接重练某一封 -->
        <template #tools>
            <section class="mailbag">
                <strong class="platform">仅电脑 Web · 需实体键盘</strong>
                <div class="ribbon"
                    ><h2>我的邮袋</h2
                    ><b>已寄 {{ section.stars.length }} / {{ chapter.keys.length }}</b></div
                >
                <progress
                    :value="section.stars.length"
                    :max="chapter.keys.length"
                    aria-label="本组已寄"
                ></progress>
                <WordBooks
                    v-if="card"
                    :index="card.index"
                    @select="postAction.open(book.active, chapter.keys[$event])"
                />
                <div class="stamps" :class="{ illustrated: card }">
                    <button
                        v-for="key in stamps"
                        :key="key"
                        :aria-current="key === section.at ? 'step' : undefined"
                        :aria-label="key + (section.stars.includes(key) ? ' 已寄' : ' 待寄')"
                        @click="postAction.open(book.active, key)"
                    >
                        <WordPicture v-if="card" :index="mail[key].index" />
                        {{ key }}<i v-if="section.stars.includes(key)" aria-hidden="true">✓</i>
                    </button>
                </div>
                <p>请切换到英文输入法。按退格键改一个字母，寄出后按回车继续。</p>
            </section>
        </template>
    </LessonFrame>
</template>
<script setup>
    import { ref, watch, computed, nextTick, onMounted, onBeforeUnmount } from 'vue';

    import LessonToy from './LessonToy.vue';
    import WordBooks from './WordBooks.vue';
    import LessonFrame from './LessonFrame.vue';
    import WordPicture from './WordPicture.vue';

    import { wordPage } from '@/config/pinyin';
    import { mail, rows, deliveries } from '@/config/typing';
    import { useLessonVoice } from '@/hooks/useLessonVoice';
    import { useLessonProgress } from '@/hooks/useLessonProgress';
    import { fingerFor, nextLetter, practiceKey } from '@/utils/learning/keyboard';

    const pointer = window.matchMedia('(any-pointer: fine) and (any-hover: hover)');
    const viewport = window.matchMedia('(min-width: 900px) and (min-height: 520px)');
    const wide = ref(viewport.matches);
    const mouse = ref(pointer.matches);
    const { book, saved, chapter, section, progressAction } = useLessonProgress(
        'typing',
        deliveries
    );
    const { canSpeak, speechError, voiceAction } = useLessonVoice();
    const desk = ref(null);
    const typed = ref(0);
    const active = ref(false);
    const hint = ref(false);
    const mistake = ref('');
    const ready = computed(() => wide.value && mouse.value);
    const card = computed(() => mail[section.value.at]);
    const stamps = computed(() => {
        if (!card.value) return chapter.value.keys;
        return wordPage(card.value.index).map((item) => item.symbol);
    });
    const target = computed(() => card.value?.keys ?? section.value.at);
    const complete = computed(() => typed.value === target.value.length);
    const showAnswer = computed(() => book.active !== 'spell' || hint.value || complete.value);
    const remaining = computed(() =>
        chapter.value.keys.filter((key) => !section.value.stars.includes(key))
    );
    const nextLabel = computed(() => {
        if (remaining.value.length) return '下一封';
        return book.active === 'spell' ? '复习下一封' : '下一组';
    });
    const headline = computed(() => {
        if (complete.value) return remaining.value.length ? '信已送到！' : '本组全部送达！';
        if (!card.value) return '找到这个键';
        return showAnswer.value ? '跟着拼音打' : '拼出这个字';
    });
    const feedback = computed(() => {
        if (!active.value) return '点一下键盘区，继续投信';
        if (complete.value) return '太棒啦！按回车键，' + nextLabel.value;
        if (mistake.value)
            return '按到了 ' + mistake.value + '，再试试第 ' + (typed.value + 1) + ' 个字母';
        if (!showAnswer.value) return '试着拼出「' + card.value.symbol + '」，想不起来可以看提示';
        const key = target.value[typed.value];
        return '用' + fingerFor(key) + '按下 ' + key + ' 键';
    });
    const tip = computed(() => {
        if (!card.value) return '摸摸 F 和 J 上的小凸点，放好两只食指。';
        if (complete.value) return card.value.sentence;
        if (target.value.includes('V')) return '输入拼音时，ü 用 V 键。';
        return '只打拼音字母，不用打声调。';
    });

    watch(ready, (value) => {
        if (value) nextTick(postAction.focus);
        else voiceAction.stop();
    });
    onMounted(() => {
        pointer.addEventListener('change', postAction.device);
        viewport.addEventListener('change', postAction.device);
        postAction.focus();
    });
    onBeforeUnmount(() => {
        pointer.removeEventListener('change', postAction.device);
        viewport.removeEventListener('change', postAction.device);
    });

    const postAction = {
        device() {
            wide.value = viewport.matches;
            mouse.value = pointer.matches;
        },

        focus() {
            desk.value?.focus({ preventScroll: true });
        },

        open(id, key) {
            voiceAction.stop();
            progressAction.open(id, key);
            mistake.value = '';
            typed.value = 0;
            hint.value = false;
            postAction.focus();
        },

        listen() {
            voiceAction.play(complete.value ? card.value.sentence : card.value.word);
            postAction.focus();
        },

        reveal() {
            progressAction.retry();
            hint.value = true;
            mistake.value = '';
            postAction.focus();
        },

        type(event) {
            const key = practiceKey(event);
            if (!key) return;
            event.preventDefault();
            if (complete.value) {
                if (key === 'Enter') postAction.next();
                return;
            }
            if (key === 'Enter') return;
            const next = nextLetter(target.value, typed.value, key);
            if (key !== 'Backspace' && next === typed.value) {
                mistake.value = key;
                progressAction.retry();
                return;
            }
            mistake.value = '';
            typed.value = next;
            if (!complete.value) return;
            progressAction.earn();
            if (card.value) voiceAction.play(card.value.word);
        },

        next() {
            const current = section.value.at;
            const keys = chapter.value.keys;
            const order = keys.slice(keys.indexOf(current) + 1);
            const next = order.find((key) => remaining.value.includes(key)) ?? remaining.value[0];
            if (next) {
                postAction.open(book.active, next);
                return;
            }
            const index = deliveries.indexOf(chapter.value);
            if (index === deliveries.length - 1) {
                const nextIndex = (keys.indexOf(current) + 1) % keys.length;
                postAction.open(book.active, keys[nextIndex]);
                return;
            }
            const mode = deliveries[index + 1];
            postAction.open(
                mode.id,
                mode.keys.find((key) => !book.sections[mode.id].stars.includes(key)) ?? mode.keys[0]
            );
        }
    };
</script>
<style scoped lang="scss">
    .post.school.activity {
        --tint: #dbf1fa;
        --wash: #fff2dc;
        --accent: #1e6886;
        --ink: #22435a;
        .routes strong,
        .platform {
            padding: 7px 12px;
            background: #ffdf99;
            color: #714314;
            border-radius: 24px;
            font-size: clamp(12px, 1.2vw, 16px);
            text-align: center;
        }
        .notice,
        .alternatives {
            height: 100%;
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: center;
            gap: var(--gap);
            text-align: center;
            h2,
            p {
                margin: 0;
            }
            h2 {
                font-size: clamp(17px, 2.2vw, 28px);
            }
            p {
                font-size: clamp(13px, 1.5vw, 18px);
                max-width: 23em;
            }
        }
        .notice {
            background: linear-gradient(#ddf6ff, #fff2c9);
            border-radius: var(--curve);
            padding: 8px;
            svg {
                width: min(70%, 38vh, 350px);
                min-height: 0;
                object-fit: contain;
            }
        }
        .alternatives {
            a {
                padding: 12px;
                font-weight: 700;
                color: white;
                background: var(--accent);
                text-decoration: none;
                border-radius: 14px;
                &:last-child {
                    background: #b74d29;
                }
            }
            @media (max-width: 760px) and (min-height: 521px), (max-width: 480px) {
                flex-direction: row;
                flex-wrap: wrap;
                h2 {
                    width: 100%;
                }
                a {
                    padding: 10px;
                    font-size: 14px;
                }
            }
        }
        .practice {
            display: grid;
            min-height: 0;
            grid-template-rows: minmax(0, 1fr) minmax(0, 1fr) auto;
            border-radius: 18px;
            gap: var(--gap);
            cursor: pointer;
            &:focus {
                outline: none;
            }
            &:focus-visible .board {
                outline: 3px solid #5998c5;
                outline-offset: 1px;
            }
            p {
                text-align: center;
                font-size: clamp(16px, 2.6vh, 24px);
                font-weight: 800;
                &.warn {
                    color: #af3927;
                }
            }
        }
        .valley {
            position: relative;
            display: grid;
            place-items: center;
            background: #8ad3ed url('@/assets/learning/hills.webp') center 63% / cover;
            border-radius: 18px;
            container-type: size;
            overflow: hidden;
            > img,
            .office {
                position: absolute;
                bottom: 4%;
                width: 16%;
                height: 64%;
                object-fit: contain;
            }
            .office {
                right: 2%;
                filter: drop-shadow(0 4px 6px #74422040);
            }
            .rabbit {
                left: 2%;
            }
            &.sent .letter {
                background: #e8ffcf;
                @media (prefers-reduced-motion: no-preference) {
                    animation: delivered 0.5s ease;
                }
            }
            .letter {
                position: relative;
                display: flex;
                justify-content: space-evenly;
                align-items: center;
                width: 62%;
                height: 80%;
                border: clamp(5px, 3cqh, 12px) solid transparent;
                border-radius: 6cqh;
                background:
                    linear-gradient(#fffef5, #fff8d6) padding-box,
                    repeating-linear-gradient(
                            125deg,
                            #d35440 0 14px,
                            #fff 14px 28px,
                            #478aad 28px 42px,
                            #fff 42px 56px
                        )
                        border-box;
                box-shadow: 0 5px 12px #37564236;
                @media (prefers-reduced-motion: no-preference) {
                    animation: arrive 0.28s ease-out;
                }
                .stamp {
                    display: grid;
                    place-items: center;
                    width: min(18cqw, 56cqh);
                    aspect-ratio: 1;
                    background: #ffda75;
                    color: #884022;
                    border-radius: 24%;
                    border: 3px dashed #e68a36;
                    font: 900 min(13cqw, 40cqh)/1 system-ui;
                }
                .picture {
                    display: flex;
                    align-items: center;
                    text-align: center;
                    gap: 1cqw;
                    font-size: min(3cqw, 11cqh);
                    font-weight: 700;
                    svg {
                        width: min(12cqw, 47cqh);
                        height: min(12cqw, 47cqh);
                    }
                    b {
                        display: block;
                        font-size: min(8cqw, 27cqh);
                        line-height: 1.3;
                    }
                }
                .slots {
                    text-align: center;
                    font-size: min(3.4cqw, 13cqh);
                    div {
                        display: flex;
                        justify-content: center;
                        gap: 0.6cqw;
                        margin-top: 4cqh;
                    }
                    span {
                        display: grid;
                        place-items: center;
                        width: min(5.6cqw, 28cqh);
                        aspect-ratio: 1;
                        border-radius: 18%;
                        background: #dceaf3;
                        font: bold min(4.6cqw, 18cqh)/1 system-ui;
                        &.next {
                            background: #ffdb70;
                        }
                        &.entered {
                            color: white;
                            background: #288264;
                        }
                    }
                }
            }
        }
        .board {
            border-radius: 18px;
            background: #ddeef3;
            container-type: size;
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: center;
            gap: 3cqh;
            .key-row {
                display: flex;
                gap: 0.9cqw;
                &:nth-child(2) {
                    padding-right: 3cqw;
                }
                &:last-child {
                    padding-right: 9cqw;
                }
            }
            kbd {
                position: relative;
                display: grid;
                place-items: center;
                width: min(8.3cqw, 38cqh);
                height: min(7.6cqw, 26cqh);
                font: 800 min(3.3cqw, 14cqh)/1 system-ui;
                background: white;
                border-radius: min(1.6cqw, 5cqh);
                box-shadow: 0 1.7cqh #a5bec9;
                &.home::after {
                    content: '';
                    position: absolute;
                    bottom: 8%;
                    width: 32%;
                    height: 6%;
                    background: currentColor;
                    border-radius: 5px;
                }
                &.current {
                    background: #ffd24c;
                    color: #592f13;
                    box-shadow: 0 2cqh #cc8235;
                }
                &.miss {
                    background: #ffe4d7;
                    color: #a73119;
                    box-shadow: 0 2cqh #da8973;
                }
            }
        }
        .ribbon span {
            margin-right: auto;
            font-size: clamp(14px, 1.25vw, 18px);
        }
        .mailbag {
            display: flex;
            flex-direction: column;
            height: 100%;
            gap: var(--gap);
            progress {
                width: 100%;
                height: 8px;
                accent-color: #1e886b;
            }
            .word-books {
                margin: 0;
            }
            .stamps {
                &.illustrated {
                    grid-template-columns: repeat(3, minmax(0, 1fr));
                    button {
                        container-type: size;
                        display: flex;
                        flex-direction: column;
                        align-items: center;
                        justify-content: center;
                        svg {
                            width: min(76cqw, 60cqh);
                            height: min(76cqw, 60cqh);
                        }
                        @media (max-height: 650px) {
                            flex-direction: row;
                            gap: 4px;
                            svg {
                                width: min(50cqw, 72cqh);
                                height: min(50cqw, 72cqh);
                            }
                        }
                    }
                }
                display: grid;
                grid-template-columns: repeat(5, minmax(0, 1fr));
                grid-auto-rows: minmax(0, 1fr);
                gap: clamp(6px, 1.3vh, 12px) 6px;
                flex: 1;
                min-height: 0;
                button {
                    min-height: 0;
                    position: relative;
                    padding: 0;
                    font-size: clamp(16px, 2.5vh, 23px);
                    i {
                        position: absolute;
                        bottom: -1px;
                        right: -1px;
                        width: 1.3em;
                        font: bold 12px/1.3 system-ui;
                        color: #fff;
                        background: #22835a;
                        border-radius: 100%;
                    }
                }
            }
            p {
                margin: 0;
                font-size: clamp(13px, 1.3vw, 17px);
                line-height: 1.6;
            }
        }
        @media (max-height: 560px) and (min-width: 900px) {
            .mailbag {
                gap: 6px;
            }
            .practice {
                grid-template-rows: minmax(0, 0.87fr) minmax(0, 1fr) auto;
            }
        }
    }
    @keyframes delivered {
        40% {
            transform: translate(10%, -3%) scale(0.87) rotate(4deg);
        }
        80% {
            transform: scale(1.03);
        }
    }
    @keyframes arrive {
        from {
            transform: translateY(-24%) rotate(-4deg);
            opacity: 0.3;
        }
    }
</style>
