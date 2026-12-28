<template>
    <!-- 仅播放设备语音，不使用麦克风。当前课堂在弹窗背后保留原进度 -->
    <CodeDialog class="listening" title="小兔听音台" @close="emit('close')">
        <nav aria-label="听力练习">
            <button
                v-for="item in modes"
                :key="item.id"
                :aria-pressed="mode === item.id"
                :disabled="item.id === 'retry' && !section.pending.length"
                @click="labAction.start(item.id)"
                >{{ item.name
                }}{{ item.id === 'retry' ? ' ' + section.pending.length : '' }}</button
            >
        </nav>
        <div class="meter">
            <span
                >{{ years[grade] }} · 已听懂 {{ section.stars.length }} /
                {{ chapter.keys.length }} 句</span
            >
            <strong v-if="!finished">第 {{ index + 1 }} / {{ queue.length }} 句</strong>
            <span v-else>本轮完成</span>
        </div>

        <!-- 播放结束后开放独立听辨，未听清时可慢听或看原句 -->
        <template v-if="!finished">
            <div class="stage">
                <LessonToy :index="10" />
                <div>
                    <b v-if="shown || solved || !canSpeak || speechError" lang="en">{{
                        card.line
                    }}</b>
                    <div v-else class="wave" :class="{ playing }" aria-hidden="true">
                        <i
                            v-for="(size, i) in bars"
                            :key="i"
                            :style="{ '--h': size + '%', '--delay': -i * 0.13 + 's' }"
                        />
                    </div>
                    <p>{{ solved ? card.meaning : card.title }}</p>
                </div>
            </div>
            <div class="controls" v-if="canSpeak">
                <button @click="labAction.play(false)">{{
                    heard ? '再听一遍' : '▶ 听英文'
                }}</button>
                <button @click="labAction.play(true)">慢听</button>
                <button :disabled="shown || solved || !!speechError" @click="labAction.reveal"
                    >看原句</button
                >
            </div>
            <div class="options">
                <button
                    v-for="choice in choices"
                    :key="choice"
                    :disabled="solved || !ready"
                    :class="{ wrong: wrong === choice, win: solved && choice === card.meaning }"
                    @click="labAction.answer(choice)"
                    >{{ choice }}</button
                >
            </div>
            <footer>
                <p role="status">{{ feedback }}</p>
                <button v-if="solved" class="go" @click="labAction.next">{{
                    index + 1 === queue.length ? '看收获' : '下一句 ›'
                }}</button>
            </footer>
        </template>

        <!-- 听辨的独立答对、文字辅助和待练句子不改变课内星星 -->
        <section v-else class="summary">
            <h3>本轮独立听懂 {{ score }} / {{ queue.length }} 句</h3>
            <p>{{
                canSpeak ? '点一句再听听，试着换个词说给家人听。' : '试着换个词，说给家人听。'
            }}</p>
            <button
                v-for="item in queue"
                :key="item.line"
                :disabled="!canSpeak"
                @click="labAction.replay(item.line)"
            >
                <span lang="en">{{ item.line }}</span
                ><small>{{ item.meaning }}</small>
            </button>
            <button class="go" @click="labAction.start(section.pending.length ? 'retry' : 'mix')">{{
                section.pending.length ? '再听待练句' : '再来五句'
            }}</button>
        </section>
        <small v-if="!saved" role="status">进度暂时只保留在本页。</small>
        <small v-else-if="!canSpeak || speechError" role="status"
            >设备暂时无法朗读，可以看原句练习。</small
        >
    </CodeDialog>
</template>
<script setup>
    import { ref, computed, shallowRef } from 'vue';

    import LessonToy from '../LessonToy.vue';
    import CodeDialog from '../coding/CodeDialog.vue';

    import { shuffled } from '@/utils/games/session';
    import { useLessonVoice } from '@/hooks/useLessonVoice';
    import { years } from '@/config/curriculum/paths';
    import { useLessonProgress } from '@/hooks/useLessonProgress';
    import { markListening, listeningBooks, listeningRound } from '@/utils/learning/listening';
    import { recordStudy } from '@/services/learning/studyLog';

    const props = defineProps({
        grade: { type: Number, required: true },
        topic: { type: String, required: true }
    });
    const modes = [
        { id: 'lesson', name: '本课三句' },
        { id: 'mix', name: '随机五句' },
        { id: 'retry', name: '再练' }
    ];
    const bars = [24, 38, 67, 40, 76, 92, 58, 36, 72, 94, 42, 66, 50, 30, 20];
    const chapter = listeningBooks[props.grade];
    const { canSpeak, speechError, voiceAction } = useLessonVoice();
    const { book, saved, progressAction } = useLessonProgress('english.listen', listeningBooks);
    const section = book.sections[chapter.id];
    const mode = ref('lesson');
    const queue = shallowRef(listeningRound(chapter.cards, section, props.topic, mode.value));
    const index = ref(0);
    const score = ref(0);
    const heard = ref(false);
    const playing = ref(false);
    const wrong = ref('');
    const shown = ref(false);
    const solved = ref(false);
    const finished = ref(false);
    const emit = defineEmits(['close']);
    const card = computed(() => queue.value[index.value]);
    const choices = computed(() => shuffled(card.value.choices));
    const ready = computed(() => heard.value || shown.value || !canSpeak || !!speechError.value);
    const feedback = computed(() => {
        if (solved.value) {
            if (!canSpeak || shown.value) return '看原句完成了，下次试试只听声音。';
            return wrong.value ? '找到啦！这句可以再练一次。' : '听对啦！跟小兔再说一遍。';
        }
        if (wrong.value && !shown.value) return '再慢听一次，留意不同的词。';
        if (shown.value || !canSpeak || speechError.value)
            return '读英文，选意思。这次不计独立听辨。';
        if (playing.value) return '仔细听一听……';
        if (heard.value) return '选出刚才听到的意思。';
        return '点听英文，再选意思。慢听也算独立完成。';
    });

    progressAction.open(chapter.id);
    const labAction = {
        start(id) {
            const list = listeningRound(chapter.cards, section, props.topic, id);
            if (!list.length) return;
            mode.value = id;
            queue.value = list;
            index.value = 0;
            score.value = 0;
            finished.value = false;
            labAction.reset();
        },
        reset() {
            voiceAction.stop();
            heard.value = false;
            playing.value = false;
            shown.value = false;
            wrong.value = '';
            solved.value = false;
        },
        play(slow) {
            if (!canSpeak) return;
            if (speechError.value) shown.value = true;
            playing.value = true;
            voiceAction.play(card.value.line, false, 'en-US', slow ? 0.6 : 0.88, () => {
                heard.value = true;
                playing.value = false;
            });
        },
        reveal() {
            shown.value = true;
            if (solved.value) return;
            markListening(section, card.value.line, false);
        },
        answer(choice) {
            if (!ready.value || solved.value) return;
            const { line, meaning } = card.value;
            if (speechError.value || !canSpeak) shown.value = true;
            voiceAction.stop();
            playing.value = false;
            if (choice !== meaning) {
                wrong.value = choice;
                markListening(section, line, false);
                return;
            }
            solved.value = true;
            const independent = heard.value && !shown.value && !wrong.value;
            markListening(section, line, independent);
            if (independent) {
                score.value++;
                progressAction.earn(line);
            }
            recordStudy(
                'english.listen',
                chapter.id + '-' + line,
                independent ? 'independent' : 'guided'
            );
        },
        next() {
            voiceAction.stop();
            if (index.value + 1 === queue.value.length) {
                finished.value = true;
                return;
            }
            index.value++;
            labAction.reset();
        },
        replay(line) {
            voiceAction.play(line, false, 'en-US', 0.8);
        }
    };
</script>
<style scoped lang="scss">
    .listening.listening {
        --ink: #193f55;
        --gap: 12px;
        --tap: 38px;
        width: min(620px, 96vw);
        font:
            600 16px/1.4 'Microsoft Yahei',
            sans-serif;
        p,
        h3 {
            margin: 0;
        }
        button,
        :deep(header button) {
            border: 1px solid #bddde6;
            border-radius: var(--control-radius);
            background: white;
            color: #215473;
            padding: 7px 10px;
            min-height: 42px;
            font: inherit;
            cursor: pointer;
            &[aria-pressed='true'],
            &.win {
                background: #146f71;
                color: white;
                border-color: transparent;
            }
            &.wrong {
                background: #ffe5d2;
                color: #9a3b19;
            }
            &:disabled {
                cursor: default;
            }
            &:disabled:not(.win, .wrong) {
                opacity: 0.62;
            }
            &.go {
                background: #ffdb78;
                border-color: #f7c459;
                color: #6c420a;
                white-space: nowrap;
            }
            &:hover:enabled {
                border-color: #1b7f8e;
            }
        }
        .meter,
        .controls,
        nav,
        .stage,
        footer {
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 8px;
        }
        nav button,
        .controls button {
            flex: 1;
        }
        .meter {
            font-size: 14px;
        }
        .stage {
            min-height: 154px;
            border-radius: 22px;
            padding: 12px;
            background: linear-gradient(130deg, #cceffb, #e1f8eb);
            svg {
                width: 25%;
            }
            > div {
                flex: 1;
                text-align: center;
            }
            b {
                font-size: clamp(19px, 4vw, 26px);
                line-height: 1.2;
                text-wrap: balance;
            }
            p {
                margin-top: 8px;
            }
            .wave {
                display: flex;
                height: 60px;
                justify-content: center;
                align-items: center;
                gap: 4px;
                i {
                    width: clamp(4px, 1vw, 8px);
                    height: var(--h);
                    border-radius: 8px;
                    background: #258f98;
                    &:nth-child(3n) {
                        background: #ed9742;
                    }
                }
                @media (prefers-reduced-motion: no-preference) {
                    &.playing i {
                        animation: sound 0.65s var(--delay) infinite alternate ease-in-out;
                    }
                }
            }
        }
        .options,
        .summary {
            display: grid;
            gap: 8px;
        }
        .summary {
            text-align: center;
            button {
                display: grid;
                gap: 2px;
            }
        }
        footer {
            padding: 10px;
            border-radius: 16px;
            background: #fff1cc;
            min-height: 50px;
        }
        @media (max-width: 520px), (max-height: 660px) {
            --gap: 8px;
            font-size: 14px;
            .stage {
                min-height: 108px;
                padding: 8px;
            }
            .meter {
                font-size: 13px;
            }
            button {
                min-height: 36px;
                padding: 5px;
            }
            nav,
            .controls {
                gap: 4px;
            }
        }
        @media (max-height: 590px) {
            --gap: 5px;
            .stage {
                min-height: 90px;
                svg {
                    width: 20%;
                }
            }
            .summary,
            .options {
                gap: 4px;
            }
            .summary button {
                font-size: 13px;
            }
            footer {
                min-height: 36px;
                padding: 6px;
            }
        }
        @keyframes sound {
            from {
                transform: scaleY(0.35);
            }
            to {
                transform: scaleY(1);
            }
        }
    }
</style>
