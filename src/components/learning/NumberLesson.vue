<template>
    <LessonFrame class="fieldbook" title="数学启蒙" tools-label="小鸭老师的引导">
        <!-- 观察页：从情境到数量，再把两者连成算式 -->
        <article class="observation">
            <header class="story-title">
                <h2>小鸭池塘<span>观察课</span></h2>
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
                    class="primary"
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
                <button v-if="phase === 'done'" class="primary" @click="lessonAction.next"
                    >再来一题 →</button
                >
            </div>
        </article>

        <!-- 引导页：观察和点数均可重复，不限时、不扣分 -->
        <template #tools>
            <section class="guide">
                <h2>{{ heading }}</h2>
                <p class="message" role="status">{{ message }}</p>
                <button class="listen" :aria-pressed="sound" @click="lessonAction.toggleSound"
                    >声音{{ sound ? '开' : '关' }}</button
                >
                <button v-if="canSpeak && sound" class="listen" @click="voiceAction.play(message)"
                    ><el-icon><Headset /></el-icon> 听提示</button
                >
                <p v-if="speechError" role="status">{{ speechError }}</p>
                <footer class="equation" aria-label="本题算式">
                    <span>我的算式</span
                    ><strong
                        >{{ start }} <i>{{ adding ? '+' : '−' }}</i>
                        {{ phase === 'look' ? '□' : change }} <i>=</i>
                        <em>{{ phase === 'done' ? result : '?' }}</em></strong
                    >
                </footer>
                <div v-if="phase === 'ask' || phase === 'done'" class="helpers">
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
    import LessonFrame from './LessonFrame.vue';

    import { shuffled } from '@/utils/games/session';
    import { useLessonVoice } from '@/hooks/useLessonVoice';
    import { playDuckCall } from '@/services/learning/duckCall';

    const numerals = ['零', '一', '二', '三', '四', '五', '六', '七', '八', '九', '十'];
    const adding = ref(true);
    const start = ref(2);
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
    .fieldbook {
        --pond-ink: #215847;
        --pond-orange: #ad5127;
        :deep(.lesson-side) {
            align-content: center;
            background: #f7f2df;
            border-radius: 0 12px 12px 0;
        }
        @media (max-width: 720px) {
            :deep(.lesson-side) {
                border-radius: 0 0 12px 12px;
            }
        }
    }
    .observation {
        display: grid;
        grid-template-columns: 1fr auto;
        gap: 16px;
        align-items: end;
        .story-title {
            h2 {
                margin: 5px 0 0;
                font-size: clamp(28px, 3.4vw, 50px);
                line-height: 1.18;
                letter-spacing: -0.04em;
                color: var(--pond-ink);
                span {
                    display: inline-block;
                    margin-left: 10px;
                    padding: 4px 7px;
                    vertical-align: middle;
                    border: 1px solid #d6ac73;
                    border-radius: 5px;
                    color: #875327;
                    font-size: 13px;
                    letter-spacing: 0.08em;
                    transform: rotate(-4deg);
                }
            }
        }
        .modes {
            display: flex;
            gap: 3px;
            padding: 3px;
            border: 1px solid #c7d2b9;
            border-radius: 26px;
            background: #f2f3df;
            button {
                border: 0;
                border-radius: 20px;
                min-height: 44px;
                padding: 6px 12px;
                background: transparent;
                color: #385b48;
                font-weight: 700;
                &[aria-pressed='true'] {
                    background: var(--pond-ink);
                    color: white;
                }
            }
        }
        .pond {
            grid-column: 1 / -1;
        }
        @media (max-width: 1000px) {
            grid-template-columns: 1fr;
            .modes {
                justify-self: start;
            }
        }
    }
    .action-dock {
        grid-column: 1 / -1;
        display: flex;
        align-items: center;
        justify-content: space-between;
        flex-wrap: wrap;
        gap: 10px;
        border-radius: 14px;
        padding: 12px 16px;
        background: #edf4df;
        color: var(--pond-ink);
        &.solved {
            background: #fff0ba;
        }
        > strong {
            font-size: clamp(17px, 2vw, 23px);
        }
        .primary {
            display: block;
            min-width: 128px;
            padding: 12px;
            border-radius: 12px;
            border: 0;
            background: var(--pond-ink);
            color: #fff8d9;
            font-weight: 700;
            box-shadow: 0 3px #133f34;
        }
        .answers {
            display: grid;
            grid-template-columns: repeat(3, 1fr);
            gap: 7px;
            min-width: 150px;
            button {
                padding: 8px 0;
                border-radius: 10px;
                font:
                    800 26px/1.3 Consolas,
                    monospace;
                &.correct {
                    background: var(--pond-ink);
                    color: white;
                    opacity: 1;
                }
                &.retry {
                    border-style: dashed;
                    background: #ffebc8;
                    color: #764420;
                }
            }
        }
        @media (max-width: 540px) {
            padding: 10px;
            .answers {
                flex: 1;
            }
            &.solved .answers {
                display: none;
            }
        }
    }
    .guide {
        color: var(--pond-ink);
        .equation {
            display: flex;
            align-items: center;
            justify-content: space-between;
            flex-wrap: wrap;
            gap: 10px;
            padding: 6px 3px;
            span {
                font-weight: 700;
                color: #506555;
            }
            strong {
                font:
                    800 clamp(24px, 3vw, 40px)/1.2 Consolas,
                    monospace;
                color: var(--pond-ink);
            }
            i {
                font-style: normal;
                color: #708775;
            }
            em {
                font-style: normal;
                color: var(--pond-orange);
            }
        }
        h2 {
            font-size: clamp(20px, 2vw, 28px);
            margin: 0 0 6px;
        }
        .message {
            margin: 0;
            line-height: 1.7;
            color: #385247;
        }
        .listen,
        .helpers button {
            display: inline-flex;
            gap: 4px;
            align-items: center;
            border: 0;
            background: transparent;
            padding: 5px 0;
            color: #35624f;
            font-size: 14px;
            text-decoration: underline;
            text-underline-offset: 4px;
        }
        .helpers {
            display: flex;
            flex-wrap: wrap;
            gap: 12px;
            margin-top: 8px;
        }
        .listen {
            margin-right: 12px;
        }
    }
</style>
