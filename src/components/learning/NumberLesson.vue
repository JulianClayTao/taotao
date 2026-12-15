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
                <button :aria-pressed="!game" @click="lessonAction.switchTo(null)">小鸭池塘</button>
                <button
                    v-for="entry in marketGames"
                    :key="entry.name"
                    :aria-pressed="entry === game"
                    @click="lessonAction.switchTo(entry)"
                    >{{ entry.name }}</button
                >
            </div>
        </template>

        <!-- 水果摊动手练习 -->
        <KeepAlive>
            <MathMarket
                v-if="game"
                :key="game.name"
                :game="game"
                :initial-round="initialRound"
                @turn="progressAction.open(game.name, keys[$event])"
                @earned="progressAction.earn(keys[$event])"
                @message="lessonAction.speak"
            />
        </KeepAlive>

        <!-- 观察页：从情境到数量，再把两者连成算式 -->
        <article v-if="!game" class="observation">
            <header class="story-title">
                <h2>小鸭池塘</h2>
            </header>
            <div class="modes" role="group" aria-label="练习内容">
                <button :aria-pressed="adding" @click="lessonAction.mode(true)">＋ 游来了</button>
                <button :aria-pressed="!adding" @click="lessonAction.mode(false)">− 游走了</button>
            </div>
            <DuckPond
                :start="start"
                :change="change"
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
                        v-for="answer in choices"
                        :key="answer"
                        :class="{
                            correct: phase === 'done' && answer === result,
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
            <section class="guide">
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
                        >{{ start }} <i>{{ adding ? '+' : '−' }}</i>
                        {{ phase === 'look' ? '□' : change }} <i>=</i>
                        <em>{{ phase === 'done' ? result : '?' }}</em></strong
                    >
                </footer>
                <div v-if="!game && (phase === 'ask' || phase === 'done')" class="helpers">
                    <button v-if="phase === 'ask'" @click="lessonAction.count">{{
                        !counted.length
                            ? '一起数一数'
                            : counted.length === result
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
    import { ref, computed, onBeforeUnmount } from 'vue';
    import { Headset } from '@element-plus/icons-vue';

    import DuckPond from './DuckPond.vue';
    import MathMarket from './MathMarket.vue';
    import LessonFrame from './LessonFrame.vue';

    import { marketGames } from '@/config/mathMarket';
    import { shuffled } from '@/utils/games/session';
    import { useLessonVoice } from '@/hooks/useLessonVoice';
    import { useLessonProgress } from '@/hooks/useLessonProgress';
    import { playDuckCall } from '@/services/learning/duckCall';

    const numerals = ['零', '一', '二', '三', '四', '五', '六', '七', '八', '九', '十'];
    const pond = '小鸭池塘';
    const chapters = [
        { id: pond, keys: ['游来', '游走'] },
        ...marketGames.map((entry) => ({
            id: entry.name,
            keys: entry.items.map((item) => JSON.stringify(item))
        }))
    ];
    const { book, section, chapter, position, saved, progressAction } = useLessonProgress(
        'numbers',
        chapters
    );
    const adding = ref(book.sections[pond].at === '游来');
    const start = ref(adding.value ? 2 : 4);
    const change = ref(1);
    const choices = ref(shuffled([2, 3, 4]));
    const phase = ref('look');
    const counted = ref([]);
    const tap = ref(null);
    const retry = ref(null);
    const sound = ref(true);
    let audio = null;
    const hint = ref('');
    const { canSpeak, speechError, voiceAction } = useLessonVoice();
    const game = computed(() => marketGames.find((entry) => entry.name === book.active));
    const keys = computed(() => chapter.value.keys);
    const initialRound = computed(() => {
        if (!section.value.stars.includes(section.value.at)) return position.value;
        const unplayed = keys.value.findIndex((key) => !section.value.stars.includes(key));
        return Math.max(0, unplayed);
    });
    const result = computed(() =>
        adding.value ? start.value + change.value : start.value - change.value
    );
    const dockTitle = computed(() => {
        if (phase.value === 'done') return `✓ 答对啦！一共 ${result.value} 只`;
        if (phase.value === 'ask') return retry.value === null ? '池里有几只？' : '再数数，试一次';
        if (phase.value === 'swim') return adding.value ? '看！小鸭来了' : '看！小鸭出发了';
        return counted.value.length === start.value ? '都点到啦！' : '先点点小鸭';
    });
    const heading = computed(
        () =>
            ({
                look: '池里有谁？',
                swim: '看，小鸭动了！',
                ask: '现在有几只？',
                done: '你数对啦！'
            })[phase.value]
    );
    const message = computed(() => {
        const verb = adding.value ? '游来' : '游走';
        if (phase.value === 'look')
            return hint.value || `池塘里有 ${start.value} 只小鸭。点点每只小鸭，听它叫，跟着数。`;
        if (phase.value === 'swim')
            return `仔细看，${change.value} 只小鸭正从${adding.value ? '码头游进池塘' : '池心游向码头'}。`;
        if (phase.value === 'done')
            return `原来有 ${start.value} 只，${verb}了 ${change.value} 只，现在有 ${result.value} 只。`;
        if (hint.value) return hint.value;
        return `${verb}了 ${change.value} 只。点一点现在池里的每只小鸭，再选出数量。`;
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

        mode(value) {
            if (adding.value === value) return;
            adding.value = value;
            progressAction.open(pond, value ? '游来' : '游走');
            lessonAction.next();
        },

        next() {
            lessonAction.reset();
            start.value = 1 + Math.floor(Math.random() * (adding.value ? 9 : 10));
            const limit = adding.value ? 10 - start.value : start.value;
            change.value = 1 + Math.floor(Math.random() * limit);
            const other = Array.from({ length: 11 }, (_, index) => index).filter(
                (value) => value !== result.value
            );
            choices.value = shuffled([result.value, ...shuffled(other).slice(0, 2)]);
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
            const total = phase.value === 'look' ? start.value : result.value;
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
            hint.value =
                number === total
                    ? `一共 ${number} 只，每只都数到了！`
                    : `数到 ${number}，找找还没戴数字的小鸭。`;
        },

        count() {
            if (!result.value) {
                hint.value = '池塘空了，一只也没有，我们用 0 表示。';
                if (sound.value) voiceAction.play(numerals[0]);
                return;
            }
            if (counted.value.length === result.value) counted.value = [];
            for (let slot = 1; slot <= result.value; slot++) {
                if (!counted.value.includes(slot)) {
                    lessonAction.pick(slot);
                    break;
                }
            }
        },

        answer(value) {
            voiceAction.stop();
            if (value !== result.value) {
                retry.value = value;
                hint.value =
                    counted.value.length === result.value
                        ? `我们数到了 ${result.value} 只，找找这个数字。`
                        : '试试点还没戴数字的小鸭，再选一次。';
                return;
            }
            tap.value = null;
            retry.value = null;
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
        .observation {
            height: 100%;
            display: grid;
            grid-template: min-content minmax(0, 1fr) auto / 1fr auto;
            align-items: center;
            gap: var(--gap);
            .story-title h2 {
                font: 800 clamp(18px, 2.35vw, 30px)/1.15 var(--type);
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
                .story-title h2 {
                    font-size: 17px;
                }
                .modes button {
                    font-size: 14px;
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
            .observation .action-dock.solved .answers {
                display: none;
            }
        }
    }
</style>
