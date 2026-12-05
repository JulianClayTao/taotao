<template>
    <LessonFrame title="拼音启蒙" tools-label="拼音表">
        <!-- 切换学习内容，右页同步展示对应的拼音表 -->
        <template #settings>
            <div class="topics" role="group" aria-label="学习内容">
                <button
                    v-for="entry in pinyinTopics"
                    :key="entry.name"
                    :aria-pressed="topic === entry"
                    @click="cardAction.changeTopic(entry)"
                    >{{ entry.name }}</button
                >
            </div>
        </template>

        <!-- 认读卡用例词标出对应音节，自测时隐藏卡片答案 -->
        <template #default>
            <article class="flashcard">
                <header>
                    <h2>{{ topic.name }}{{ quiz ? '小测' : '认读卡' }}</h2>
                    <span v-if="!quiz">{{ cards.indexOf(card) + 1 }} / {{ cards.length }}</span>
                </header>
                <p v-if="quiz" class="prompt">{{ topic.question }}</p>
                <div class="ruled">
                    <strong lang="zh-Latn">{{
                        quiz || isTone ? card.reading : card.symbol
                    }}</strong>
                </div>
                <div class="example">
                    <span class="word">
                        <span
                            v-for="(character, index) in card.word"
                            :key="index"
                            :class="{ target: index === (card.symbol === '轻声' ? 1 : 0) }"
                            >{{ character }}</span
                        >
                    </span>
                    <span v-if="!quiz" class="reading">{{
                        isTone ? card.symbol : card.reading
                    }}</span>
                    <button v-if="canSpeak" class="listen" @click="voiceAction.play(card.word)">
                        <el-icon aria-hidden="true"><Headset /></el-icon>听例词
                    </button>
                </div>
                <p v-if="speechError" role="status">{{ speechError }}</p>
            </article>

            <!-- 答错后可重选，切换布局时保留作答状态 -->
            <div v-if="quiz" class="practice">
                <div class="choices" role="group" aria-label="选择答案">
                    <button
                        v-for="choice in choices"
                        :key="choice.symbol"
                        :aria-pressed="answer === choice"
                        :disabled="solved"
                        @click="answer = choice"
                        >{{ choice.symbol }}</button
                    >
                </div>
                <p role="status">{{ feedback }}</p>
                <div class="controls">
                    <button @click="quizAction.next">换一题</button>
                    <button @click="cardAction.select(card)">回到认读</button>
                </div>
            </div>
            <div v-else class="practice">
                <p>{{ topic.hint }}</p>
                <p v-if="card.symbol === 'ün'">ün 跟 y 拼成 yun 时，ü 上的两点省去。</p>
                <div class="controls">
                    <button @click="cardAction.step(-1)">上一张</button>
                    <button @click="cardAction.step(1)">下一张</button>
                    <button @click="quizAction.next">试试小测</button>
                </div>
            </div>
        </template>

        <!-- 按教材常见分组排列，点击任意一项即可回到该认读卡 -->
        <template #tools>
            <h2>{{ topic.name }}表</h2>
            <div class="chart">
                <div v-for="section in topic.sections" :key="section.name" class="chart-group">
                    <h3>{{ section.name }}</h3>
                    <div class="symbols">
                        <button
                            v-for="entry in section.cards"
                            :key="entry.symbol"
                            :aria-pressed="!quiz && card === entry"
                            @click="cardAction.select(entry)"
                            >{{ entry.symbol }}</button
                        >
                    </div>
                </div>
            </div>
        </template>
    </LessonFrame>
</template>
<script setup>
    import { ref, computed, shallowRef } from 'vue';
    import { Headset } from '@element-plus/icons-vue';

    import LessonFrame from './LessonFrame.vue';

    import { pinyinTopics } from '@/config/pinyin';
    import { shuffled } from '@/utils/games/session';
    import { useLessonVoice } from '@/hooks/useLessonVoice';

    const topic = shallowRef(pinyinTopics[0]);
    const card = shallowRef(topic.value.sections[0].cards[0]);
    const quiz = ref(false);
    const choices = shallowRef([]);
    const answer = shallowRef(null);
    const { canSpeak, speechError, voiceAction } = useLessonVoice();

    const cards = computed(() => topic.value.sections.flatMap((section) => section.cards));
    const isTone = computed(() => topic.value.name === '声调');
    const solved = computed(() => answer.value === card.value);
    const feedback = computed(() => {
        if (!answer.value) return '';
        if (solved.value) return '答对了！';
        return '再读一读标出的音节，试试另一个答案。';
    });

    const cardAction = {
        changeTopic(entry) {
            if (topic.value === entry) return;
            topic.value = entry;
            cardAction.select(cards.value[0]);
        },

        select(entry) {
            voiceAction.stop();
            card.value = entry;
            quiz.value = false;
            answer.value = null;
        },

        step(offset) {
            const index = cards.value.indexOf(card.value);
            const size = cards.value.length;
            cardAction.select(cards.value[(index + offset + size) % size]);
        }
    };

    const quizAction = {
        next() {
            const pool = shuffled(cards.value.filter((entry) => entry !== card.value));
            cardAction.select(pool[0]);
            choices.value = shuffled(pool.slice(0, 3));
            quiz.value = true;
        }
    };
</script>
<style scoped lang="scss">
    .topics,
    .controls,
    .choices,
    .symbols {
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
    }
    .topics {
        margin-bottom: 16px;
    }
    .flashcard {
        padding: clamp(16px, 3vw, 32px);
        border: 1px solid #c6b79c;
        border-top: 5px solid #ae6650;
        border-radius: 5px;
        background: #fcf1dc;
        header,
        .example {
            display: flex;
            align-items: center;
            flex-wrap: wrap;
            gap: 12px;
        }
        header {
            justify-content: space-between;
            h2 {
                font-size: clamp(16px, 2vw, 21px);
            }
            span {
                font-variant-numeric: tabular-nums;
                color: #69594b;
            }
        }
        .prompt {
            margin-top: 12px;
        }
        .ruled {
            margin: 22px auto;
            width: min(100%, 440px);
            text-align: center;
            font:
                600 clamp(64px, 10vw, 100px) / 1.5 'Century Gothic',
                sans-serif;
            background: repeating-linear-gradient(to bottom, #d8be9d 0 1px, transparent 1px 0.36em)
                center / 100% calc(1.08em + 1px) no-repeat;
            strong {
                font-weight: inherit;
                color: #864632;
            }
        }
        .example {
            justify-content: center;
            .word {
                font-size: 24px;
                letter-spacing: 0.08em;
                .target {
                    color: #864632;
                    border-bottom: 2px solid;
                }
            }
            .reading {
                font-size: 20px;
            }
            .listen {
                display: inline-flex;
                align-items: center;
                gap: 6px;
            }
        }
    }
    .practice {
        margin-top: 16px;
        p {
            line-height: 1.65;
            margin-bottom: 12px;
        }
        .choices button {
            min-width: 64px;
            font-size: 20px;
            &[aria-pressed='true']:disabled {
                opacity: 1;
            }
        }
    }
    .chart {
        display: flex;
        flex: 1 1 100%;
        flex-wrap: wrap;
        gap: 14px 18px;
        .chart-group {
            h3 {
                font-size: 13px;
                color: #596a57;
                margin-bottom: 6px;
            }
            .symbols {
                gap: 5px;
                button {
                    min-width: 42px;
                    padding-inline: 8px;
                    font-size: 18px;
                }
            }
        }
    }
</style>
