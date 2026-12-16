<template>
    <LessonFrame
        :temporary="!saved"
        class="fieldbook classroom"
        title="数学启蒙"
        tools-label="数学提示"
    >
        <!-- 场景选择 -->
        <template #settings>
            <div class="routes" role="group" aria-label="数学活动">
                <button
                    aria-label="小鸭池塘"
                    :aria-pressed="book.active === pond"
                    @click="lessonAction.switchTo(null)"
                    ><span>小鸭池塘</span><span class="brief">小鸭</span></button
                >
                <button
                    v-for="entry in courses"
                    :key="entry.name"
                    :aria-pressed="entry === course"
                    @click="lessonAction.switchTo(entry)"
                    >{{ entry.name }}</button
                >
                <button
                    v-for="entry in marketGames"
                    :key="entry.name"
                    :aria-label="entry.name"
                    :aria-pressed="entry === game"
                    @click="lessonAction.switchTo(entry)"
                    ><span>{{ entry.name }}</span
                    ><span class="brief">{{ entry.short || entry.name }}</span></button
                >
            </div>
        </template>

        <!-- 心算和加减法按题切换，每次从所选模式的第一步开始 -->
        <MentalClass
            v-if="course"
            :key="section.at"
            :item="course.items[position]"
            :arithmetic="arithmetic"
            :next-card="path.next"
            :mode="lessonMode"
            :can-speak="canSpeak && sound"
            @mode="lessonMode = $event"
            @next="lessonAction.openCard(path.next.item)"
            @retry="progressAction.retry()"
            @earn="progressAction.earn()"
            @read="lessonAction.speak"
            @stop="voiceAction.stop"
        />

        <!-- 水果摊动手练习 -->
        <KeepAlive>
            <component
                v-if="game"
                :is="game.share ? PicnicShare : MathMarket"
                :key="game.name"
                :game="game"
                :initial-round="initialRound"
                @turn="progressAction.open(game.name, keys[$event])"
                @earned="progressAction.earn(keys[$event])"
                @retry="progressAction.retry(keys[$event])"
                @message="lessonAction.speak"
            />
        </KeepAlive>

        <!-- 观察页：从情境到数量，再把两者连成算式 -->
        <article v-if="book.active === pond" class="observation">
            <div class="modes levels" role="group" aria-label="小鸭池塘难度">
                <button
                    v-for="(name, i) in levels"
                    :key="name"
                    :aria-pressed="level === i"
                    @click="lessonAction.mode(adding, i)"
                    >{{ name }}</button
                >
            </div>
            <div class="modes" role="group" aria-label="练习内容">
                <button :aria-pressed="adding" @click="lessonAction.mode(true)">＋ 游来了</button>
                <button :aria-pressed="!adding" @click="lessonAction.mode(false)">− 游走了</button>
            </div>
            <DuckPond
                :start="round.start"
                :change="round.change"
                :adding="adding"
                :phase="phase"
                :counted="counted"
                :tap="tap"
                @pick="lessonAction.pick"
                @arrived="lessonAction.arrive"
            />

            <!-- 下一步和答案紧贴池塘，触屏上不用来回翻页 -->
            <div class="action-dock" :class="{ solved: phase === 'done' }">
                <strong>{{ dockTitle }}</strong>
                <button
                    v-if="phase === 'look' || phase === 'swim'"
                    class="primary sunny"
                    :disabled="phase === 'swim'"
                    @click="lessonAction.swim"
                    >{{
                        phase === 'swim'
                            ? '小鸭正在游泳…'
                            : adding
                              ? '看看谁游来了 →'
                              : '看看谁游走了 →'
                    }}</button
                >
                <div v-else class="answers" role="group" aria-label="选择小鸭数量">
                    <button
                        v-for="answer in round.choices"
                        :key="answer"
                        :class="{
                            correct: phase === 'done' && answer === round.answer,
                            retry: answer === retry
                        }"
                        :disabled="phase === 'done'"
                        @click="lessonAction.answer(answer)"
                        >{{ answer }}</button
                    >
                </div>
                <button v-if="phase === 'done'" class="primary sunny" @click="lessonAction.next"
                    >再来一题 →</button
                >
            </div>
        </article>

        <!-- 引导页：观察和点数均可重复，不限时、不扣分 -->
        <template #tools>
            <section v-if="course" class="methods" :class="{ arithmetic }">
                <h2
                    >{{ courseTitle }}
                    <small
                        >★ {{ starCount }} /
                        {{ arithmetic ? strategy.cards.length : keys.length }}</small
                    ></h2
                >

                <!-- 短屏使用原生选单，为彩珠和竖式留出高度 -->
                <div v-if="arithmetic" class="pickers">
                    <select
                        aria-label="选择关卡"
                        :value="strategy.number"
                        @change="
                            lessonAction.openCard(path.groups[$event.target.selectedIndex].first)
                        "
                    >
                        <option v-for="entry in path.groups" :key="entry.kind" :value="entry.number"
                            >{{ entry.name }}{{ entry.remaining.length ? '' : ' ✓' }}</option
                        >
                    </select>
                    <select
                        aria-label="选择题目"
                        :value="section.at"
                        @change="lessonAction.openCard(strategy.cards[$event.target.selectedIndex])"
                    >
                        <option
                            v-for="(entry, i) in strategy.cards"
                            :key="entry.key"
                            :value="entry.key"
                            >第{{ i + 1 }}题{{
                                section.stars.includes(entry.key) ? ' ★' : ''
                            }}</option
                        >
                    </select>
                </div>

                <!-- 按方法或关卡选题，已完成的题目标星 -->
                <div class="strategies">
                    <button
                        v-for="entry in path.groups"
                        :key="entry.name"
                        :aria-pressed="entry === strategy"
                        :aria-label="entry.name"
                        @click="entry !== strategy && lessonAction.openCard(entry.first)"
                        >{{ entry.name
                        }}<small v-if="arithmetic && !entry.remaining.length">✓</small></button
                    >
                </div>
                <p>{{ course.items[position].hint || strategy.hint }}</p>
                <div class="levels" role="group" :aria-label="course.name + '题目'">
                    <button
                        v-for="(entry, i) in strategy.cards"
                        :key="entry.key"
                        :aria-label="'第' + (i + 1) + '题'"
                        :aria-pressed="entry.key === section.at"
                        @click="lessonAction.openCard(entry)"
                        >{{ i + 1
                        }}<small v-if="section.stars.includes(entry.key)">★</small></button
                    >
                </div>
                <div class="voice"
                    ><button :aria-pressed="sound" @click="lessonAction.toggleSound"
                        >声音{{ sound ? '开' : '关' }}</button
                    ><small>{{ speechError || progressHint }}</small></div
                >
            </section>
            <section v-else class="guide">
                <div class="guidance">
                    <h2>{{ game ? game.name : heading }}</h2>
                    <p class="message" role="status">{{ game ? game.hint : message }}</p>
                </div>
                <div class="audio">
                    <button class="listen" :aria-pressed="sound" @click="lessonAction.toggleSound"
                        >声音{{ sound ? '开' : '关' }}</button
                    >
                    <button
                        v-if="canSpeak && sound"
                        class="listen"
                        @click="voiceAction.play(game ? game.question + game.hint : message)"
                        ><el-icon><Headset /></el-icon> 听提示</button
                    >
                    <p v-if="speechError" role="status">{{ speechError }}</p>
                </div>
                <div v-if="game" class="stamps">
                    <strong>★ {{ section.stars.length }} / {{ game.items.length }}</strong>
                    <div
                        ><i
                            v-for="n in game.items.length"
                            :key="n"
                            :class="{ filled: section.stars.includes(keys[n - 1]) }"
                        ></i
                    ></div>
                </div>
                <footer v-else class="equation" aria-label="本题算式">
                    <span>我的算式</span
                    ><strong
                        >{{ round.start }} <i>{{ adding ? '+' : '−' }}</i> {{ changeLabel }}
                        <i>=</i> <em>{{ resultLabel }}</em></strong
                    >
                </footer>
                <div v-if="!game && (phase === 'ask' || phase === 'done')" class="helpers">
                    <button v-if="phase === 'ask'" @click="lessonAction.count">{{
                        !counted.length
                            ? '一起数一数'
                            : counted.length === round.result
                              ? '重新点数'
                              : '数下一只'
                    }}</button>
                    <button @click="lessonAction.reset">↺ 重看这题</button>
                </div>
            </section>
        </template>
    </LessonFrame>
</template>
<script setup>
    import { ref, computed, shallowRef, onBeforeUnmount } from 'vue';
    import { Headset } from '@element-plus/icons-vue';

    import DuckPond from './DuckPond.vue';
    import MathMarket from './MathMarket.vue';
    import LessonFrame from './LessonFrame.vue';
    import MentalClass from './MentalClass.vue';
    import PicnicShare from './PicnicShare.vue';

    import { arithmeticCourse } from '@/config/arithmetic';
    import { marketGames } from '@/config/mathMarket';
    import { strategies, mentalCourse } from '@/config/mentalMath';
    import { useLessonVoice } from '@/hooks/useLessonVoice';
    import { useLessonProgress } from '@/hooks/useLessonProgress';
    import { pondRound } from '@/utils/learning/pondRound';
    import { playDuckCall } from '@/services/learning/duckCall';
    import { recordStudy } from '@/services/learning/studyLog';
    import { practicePath } from '@/utils/learning/practicePath';

    const numerals = ['零', '一', '二', '三', '四', '五', '六', '七', '八', '九', '十'];
    const pond = '小鸭池塘';
    const levels = ['5以内', '10以内', '猜变化'];
    const modes = ['游来', '游走', '十游来', '十游走', '猜游来', '猜游走'];
    const courses = [{ ...mentalCourse, topics: strategies }, arithmeticCourse];
    const chapters = [
        { id: pond, keys: modes },
        ...courses.map(({ name, items }) => ({ id: name, keys: items.map((item) => item.key) })),
        ...marketGames.map((entry) => ({
            id: entry.name,
            keys: entry.items.map((item) => JSON.stringify(item))
        }))
    ];
    const { book, section, chapter, position, saved, progressAction } = useLessonProgress(
        'numbers',
        chapters
    );
    const modeIndex = modes.indexOf(book.sections[pond].at);
    const adding = ref(modeIndex % 2 === 0);
    const level = ref(Math.floor(modeIndex / 2));
    const round = shallowRef(pondRound(adding.value, level.value, true));
    const phase = ref('look');
    const counted = ref([]);
    const tap = ref(null);
    const retry = ref(null);
    const sound = ref(true);
    const lessonMode = ref(0);
    let audio = null;
    const hint = ref('');
    const { canSpeak, speechError, voiceAction } = useLessonVoice();
    const keys = computed(() => chapter.value.keys);
    const course = computed(() => courses.find((entry) => entry.name === book.active));
    const arithmetic = computed(() => Boolean(course.value?.progressive));
    const path = computed(() => practicePath(course.value, position.value, section.value.stars));
    const strategy = computed(() => path.value.group);
    const courseTitle = computed(() => {
        if (!arithmetic.value) return '心算小课堂';
        return '第' + strategy.value.number + '关 · ' + strategy.value.title;
    });
    const starCount = computed(() => {
        if (!arithmetic.value) return section.value.stars.length;
        return strategy.value.cards.length - strategy.value.remaining.length;
    });
    const progressHint = computed(() => {
        if (!arithmetic.value || strategy.value.remaining.length) return '跟着算、自己算都能摘星';
        if (section.value.stars.length === keys.value.length) return '八关全部通过啦！';
        return '这一关的星星集齐啦！';
    });
    const game = computed(() => marketGames.find((entry) => entry.name === book.active));
    const initialRound = computed(() => {
        if (!section.value.stars.includes(section.value.at)) return position.value;
        const unplayed = keys.value.findIndex((key) => !section.value.stars.includes(key));
        return Math.max(0, unplayed);
    });
    const guessing = computed(() => level.value === 2);
    const changeLabel = computed(() => {
        if (phase.value === 'look' || phase.value === 'swim') return '□';
        if (guessing.value && phase.value === 'ask') return '?';
        return round.value.change;
    });
    const resultLabel = computed(() => {
        if (phase.value === 'done' || (guessing.value && phase.value === 'ask'))
            return round.value.result;
        return '?';
    });
    const dockTitle = computed(() => {
        if (guessing.value && phase.value === 'ask')
            return adding.value ? '游来几只？' : '游走几只？';
        if (phase.value === 'done') return `✓ 答对啦！一共 ${round.value.result} 只`;
        if (phase.value === 'ask') return retry.value === null ? '池里有几只？' : '再数数，试一次';
        if (phase.value === 'swim') return adding.value ? '看！小鸭来了' : '看！小鸭出发了';
        return counted.value.length === round.value.start ? '都点到啦！' : '先点点小鸭';
    });
    const heading = computed(
        () =>
            ({
                look: '池里有谁？',
                swim: '看，小鸭动了！',
                ask: guessing.value ? '变了几只？' : '现在有几只？',
                done: '你数对啦！'
            })[phase.value]
    );
    const message = computed(() => {
        const verb = adding.value ? '游来' : '游走';
        if (phase.value === 'look')
            return (
                hint.value || `池塘里有 ${round.value.start} 只小鸭。点点每只小鸭，听它叫，跟着数。`
            );
        if (guessing.value && phase.value === 'swim') return '仔细看，有几只小鸭' + verb + '了？';
        if (phase.value === 'swim')
            return `仔细看，${round.value.change} 只小鸭正从${adding.value ? '码头游进池塘' : '池心游向码头'}。`;
        if (phase.value === 'done')
            return `原来有 ${round.value.start} 只，${verb}了 ${round.value.change} 只，现在有 ${round.value.result} 只。`;
        if (hint.value) return hint.value;
        if (guessing.value)
            return `原来有 ${round.value.start} 只，现在有 ${round.value.result} 只。${verb}了几只呢？`;
        return `${verb}了 ${round.value.change} 只。点一点现在池里的每只小鸭，再选出数量。`;
    });

    onBeforeUnmount(() => audio?.close().catch(() => {}));

    const lessonAction = {
        switchTo(entry) {
            if (book.active === (entry?.name || pond)) return;
            voiceAction.stop();
            // 切走时池塘会卸载，先结束正在播放的游动。
            if (phase.value === 'swim') lessonAction.arrive();
            progressAction.open(entry?.name || pond);
        },

        openCard(item) {
            voiceAction.stop();
            progressAction.open(course.value.name, item.key);
        },

        speak(text) {
            if (!text) voiceAction.stop();
            else if (sound.value) voiceAction.play(text);
        },

        toggleSound() {
            sound.value = !sound.value;
            if (!sound.value) voiceAction.stop();
        },

        reset() {
            voiceAction.stop();
            phase.value = 'look';
            counted.value = [];
            tap.value = null;
            retry.value = null;
            hint.value = '';
        },

        mode(value, difficulty = level.value) {
            if (adding.value === value && difficulty === level.value) return;
            adding.value = value;
            level.value = difficulty;
            progressAction.open(pond, modes[difficulty * 2 + Number(!value)]);
            lessonAction.next();
        },

        next() {
            lessonAction.reset();
            round.value = pondRound(adding.value, level.value);
        },

        swim() {
            voiceAction.stop();
            tap.value = null;
            counted.value = [];
            hint.value = '';
            phase.value = 'swim';
        },

        arrive() {
            if (phase.value === 'swim') {
                voiceAction.stop();
                phase.value = 'ask';
            }
        },

        pick(slot) {
            if (phase.value !== 'look' && phase.value !== 'ask') return;
            const total = phase.value === 'look' ? round.value.start : round.value.result;
            if (!Number.isInteger(slot) || slot < 1 || slot > total) return;
            retry.value = null;
            if (sound.value)
                try {
                    audio ??= new AudioContext();
                    if (audio.state === 'suspended') audio.resume().catch(() => {});
                    playDuckCall(audio);
                } catch {
                    // 没有音频输出时仍保留点数和序号。
                }
            const repeated = counted.value.includes(slot);
            tap.value = { slot, repeated };
            if (repeated) {
                hint.value = '这只已经数过啦，数字不变。';
                return;
            }
            const enqueue = counted.value.length > 0;
            counted.value = [...counted.value, slot];
            const number = counted.value.length;
            if (sound.value) voiceAction.play(numerals[number], enqueue);
            if (guessing.value && phase.value === 'ask' && number === total) {
                hint.value =
                    '现在有 ' + total + ' 只。和原来的 ' + round.value.start + ' 只相差几只？';
                return;
            }
            hint.value =
                number === total
                    ? `一共 ${number} 只，每只都数到了！`
                    : `数到 ${number}，找找还没戴数字的小鸭。`;
        },

        count() {
            if (!round.value.result) {
                hint.value = '池塘空了，一只也没有，我们用 0 表示。';
                if (sound.value) voiceAction.play(numerals[0]);
                return;
            }
            if (counted.value.length === round.value.result) counted.value = [];
            for (let slot = 1; slot <= round.value.result; slot++) {
                if (!counted.value.includes(slot)) {
                    lessonAction.pick(slot);
                    break;
                }
            }
        },

        answer(value) {
            voiceAction.stop();
            const key = [section.value.at, round.value.start, round.value.change].join('-');
            if (value !== round.value.answer) {
                recordStudy('numbers', key, 'retry');
                retry.value = value;
                if (guessing.value) {
                    const low = Math.min(round.value.start, round.value.result);
                    const high = Math.max(round.value.start, round.value.result);
                    hint.value =
                        '从 ' + low + ' 数到 ' + high + '，要往前走几步？点“重看这题”再看一次吧。';
                    return;
                }
                hint.value =
                    counted.value.length === round.value.result
                        ? `我们数到了 ${round.value.result} 只，找找这个数字。`
                        : '试试点还没戴数字的小鸭，再选一次。';
                return;
            }
            tap.value = null;
            retry.value = null;
            recordStudy('numbers', key, 'completed');
            phase.value = 'done';
        }
    };
</script>
<style scoped lang="scss">
    .school.activity.fieldbook.classroom {
        --tint: #d7f2ec;
        --wash: #fff3d8;
        --accent: #117568;
        --ink: #26494d;
        :deep(.lesson-spread) {
            background: #ffffffdc;
            border-radius: var(--curve);
            box-shadow: var(--shadow);
            gap: 0;
            .lesson-main,
            .lesson-side {
                background: transparent;
                box-shadow: none;
            }
        }
        .routes button .brief {
            display: none;
        }
        @media (max-width: 690px) {
            .routes button {
                span:first-child {
                    display: none;
                }
                .brief {
                    display: inline;
                }
            }
        }
        .methods {
            display: grid;
            gap: var(--gap);
            align-content: center;
            height: 100%;
            h2,
            .voice {
                display: flex;
                justify-content: space-between;
                align-items: center;
                gap: 4px;
            }
            h2 small {
                font-size: 16px;
                color: #9c571b;
            }
            .strategies,
            .levels {
                display: grid;
                grid-template-columns: repeat(2, minmax(0, 1fr));
                gap: 7px;
            }
            button {
                padding-inline: 2px;
                font-size: clamp(14px, 1.25vw, 19px);
                position: relative;
            }
            p {
                font-size: clamp(15px, 1.25vw, 19px);
                line-height: 1.5;
                background: #e0f6ea;
                border-radius: 15px;
                padding: 10px;
            }
            .levels {
                grid-template-columns: repeat(4, minmax(0, 1fr));
                small {
                    position: absolute;
                    right: 0;
                    top: 0;
                    color: #ffa923;
                    font-size: 12px;
                }
            }
            &.arithmetic {
                h2 {
                    font-size: clamp(16px, 1.45vw, 21px);
                }
                .strategies small {
                    position: absolute;
                    top: 2px;
                    right: 4px;
                    color: #be6c14;
                }
                @media (max-height: 755px) {
                    p {
                        display: none;
                    }
                    gap: 8px;
                    button {
                        min-height: 37px;
                    }
                }
                .strategies button[aria-pressed='true'] small {
                    color: #ffe180;
                }
                .pickers {
                    display: none;
                }
                @media (max-height: 560px), (max-width: 760px) and (max-height: 735px) {
                    .strategies,
                    .levels {
                        display: none;
                    }
                    .pickers {
                        display: grid;
                        grid-template-columns: repeat(2, minmax(0, 1fr));
                        gap: var(--gap);
                        select {
                            width: 100%;
                            padding: 2px 5px;
                            background: #e5f6ef;
                            font-size: 15px;
                            color: var(--accent);
                        }
                    }
                    @media (max-height: 520px) and (min-width: 481px) {
                        .pickers {
                            grid-template-columns: 1fr;
                        }
                        h2 {
                            flex-wrap: wrap;
                            font-size: 14px;
                            justify-content: center;
                        }
                        .voice {
                            flex-direction: column;
                            text-align: center;
                        }
                    }
                }
            }
            .voice button {
                flex: none;
                padding-inline: 7px;
            }
            @media (max-width: 760px) and (min-height: 521px), (max-width: 480px) {
                .strategies {
                    grid-template-columns: repeat(4, minmax(0, 1fr));
                    gap: 4px;
                }
                .levels {
                    grid-template-columns: repeat(8, minmax(0, 1fr));
                    gap: 4px;
                }
                button {
                    font-size: clamp(13px, 3.5vw, 17px);
                    min-height: 34px;
                }
                p {
                    display: none;
                }
                .voice {
                    justify-content: space-around;
                }
                h2 {
                    font-size: 16px;
                }
            }
            @media (max-height: 665px) {
                gap: 5px;
                p {
                    display: none;
                }
                .levels,
                .strategies {
                    gap: 4px;
                }
                button {
                    min-height: 29px;
                    padding: 2px;
                    font-size: 13px;
                }
                h2,
                h2 small {
                    font-size: 14px;
                }
                .voice small {
                    font-size: 11px;
                }
            }
            @media (max-height: 405px) {
                .voice small {
                    display: none;
                }
                .voice button {
                    flex: 1;
                    min-height: 25px;
                }
            }
        }
        .observation {
            height: 100%;
            display: grid;
            grid-template: min-content minmax(0, 1fr) auto / 1fr auto;
            align-items: center;
            gap: var(--gap);
            .levels {
                justify-self: start;
                button {
                    font-size: clamp(14px, 1.35vw, 18px);
                }
            }
            .modes {
                display: flex;
                gap: 6px;
                button {
                    padding-inline: 6px;
                }
            }
            .pond {
                grid-column: 1/-1;
                height: 100%;
                border-radius: calc(var(--curve) * 0.75);
            }
            .action-dock {
                display: flex;
                justify-content: space-between;
                align-items: center;
                gap: var(--gap);
                grid-column: 1/-1;
                strong {
                    font-size: clamp(15px, 1.6vw, 23px);
                }

                .answers {
                    display: flex;
                    gap: var(--gap);
                    button {
                        font-size: 20px;
                        min-width: 42px;
                        &.retry {
                            background: #ffe6bd;
                            color: #733510;
                        }
                        &.correct {
                            background: var(--accent);
                            color: white;
                            opacity: 1;
                        }
                    }
                }
            }
        }
        @media (max-width: 1200px) {
            .routes button {
                padding-inline: 3px;
                font-size: clamp(12px, 1.55vw, 16px);
            }
        }
        @media (max-width: 365px), (max-height: 520px) and (max-width: 560px) {
            .routes button {
                padding-inline: 1px;
            }
        }
        .guide {
            display: grid;
            gap: var(--gap);
            align-content: center;
            height: 100%;
            @media (min-width: 761px) and (min-height: 640px) {
                .guidance::before {
                    content: '';
                    display: block;
                    width: clamp(88px, 15vh, 158px);
                    aspect-ratio: 1;
                    margin: 0 auto var(--gap);
                    background: url('@/assets/learning/buddy.svg') center / contain no-repeat;
                }
                .guidance {
                    text-align: center;
                }
                .audio,
                .helpers {
                    justify-content: center;
                }
                .equation {
                    text-align: center;
                }
            }
            .message {
                margin-top: var(--gap);
                font-size: clamp(16px, 1.45vw, 22px);
                line-height: 1.6;
            }
            .audio,
            .helpers {
                display: flex;
                gap: 6px;
                flex-wrap: wrap;
                button {
                    display: inline-flex;
                    align-items: center;
                    gap: 3px;
                    font-size: 14px;
                    padding-inline: 6px;
                }
                p {
                    font-size: 13px;
                }
            }
            .equation,
            .stamps {
                color: var(--ink);
                background: #fff7d4;
                border: 1px solid #f3dbad;
                border-radius: 16px;
                padding: var(--pad);
                margin-top: var(--gap);
                display: grid;
                gap: var(--gap);
                strong {
                    font: 800 clamp(22px, 2.4vw, 36px)/1.1 var(--type);
                    white-space: nowrap;
                }
                i,
                em {
                    font-style: normal;
                    color: #ac4b1f;
                }
            }
            .stamps div {
                display: flex;
                gap: 3px;
                i {
                    flex: 1;
                    height: 16px;
                    background: #e1d6b0;
                    border-radius: 12px;
                    &.filled {
                        background: #ffac3f;
                    }
                }
            }
        }
        @media (max-width: 760px) and (min-height: 521px), (max-width: 480px) {
            .guide {
                grid-template-columns: 1fr auto;
                .guidance {
                    grid-column: 1/-1;
                    h2 {
                        display: none;
                    }
                    .message {
                        font-size: 14px;
                        line-height: 1.3;
                        margin: 0;
                    }
                }
                .equation,
                .stamps {
                    order: 1;
                    padding: 6px;
                    margin: 0;
                    span {
                        display: none;
                    }
                    strong {
                        font-size: 18px;
                    }
                }
                .stamps {
                    display: flex;
                    align-items: center;
                    div {
                        flex: 1;
                        i {
                            height: 11px;
                        }
                    }
                }
                .audio {
                    order: 2;
                    button {
                        padding-inline: 3px;
                        font-size: 13px;
                    }
                }
                .helpers {
                    order: 3;
                    grid-column: 1/-1;
                    button {
                        flex: 1;
                    }
                }
            }
            .observation {
                .modes {
                    gap: 3px;
                    button {
                        font-size: clamp(12px, 3.65vw, 15px);
                        padding-inline: 3px;
                        white-space: nowrap;
                    }
                }
                .action-dock {
                    strong {
                        font-size: 14px;
                    }
                    button {
                        font-size: 14px;
                        padding-inline: 5px;
                    }
                    &.solved .answers {
                        display: none;
                    }
                }
            }
        }
        @media (max-height: 520px) and (min-width: 481px) {
            .guide {
                .message {
                    font-size: 13px;
                    line-height: 1.35;
                    margin-top: 3px;
                }
                .equation,
                .stamps {
                    margin-top: 0;
                    span {
                        display: none;
                    }
                    strong {
                        font-size: 19px;
                    }
                }
                .audio,
                .helpers {
                    button {
                        padding-inline: 3px;
                        font-size: 12px;
                    }
                }
            }
            .observation .modes {
                gap: 3px;
                button {
                    font-size: 13px;
                    padding-inline: 4px;
                }
            }
            .observation .action-dock.solved .answers {
                display: none;
            }
        }
    }
</style>
