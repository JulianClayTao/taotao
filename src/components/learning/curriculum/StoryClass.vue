<template>
    <!-- 先跟读三张双语卡，或翻页读一个小故事 -->
    <div class="story" :class="{ english }">
        <p v-if="excerpt" class="guide clue">
            <span>原文</span>{{ excerpt.before }}<mark>{{ excerpt.word }}</mark
            >{{ excerpt.after }}
        </p>
        <p v-else class="guide">{{
            challenge && !english && phase === 'show'
                ? '读完三段，记下能回答问题的关键词。'
                : unit.guide
        }}</p>
        <section class="theatre">
            <WordPicture
                v-if="unit.picture !== undefined"
                :index="unit.picture"
                class="actor picture"
            />
            <LessonToy v-else :index="actor" class="actor" :key="cursor" />
            <div class="bubble" :key="phase + '-' + cursor">
                <small>{{ label }}</small>
                <strong :lang="english ? 'en' : 'zh'">{{ display }}</strong>
                <p v-if="meaning">{{ meaning }}</p>
                <div v-if="english && sound" class="speech"
                    ><button @click="storyAction.listen(false)">▶ 听英文</button
                    ><button @click="storyAction.listen(true)">慢速</button></div
                >
            </div>
        </section>
        <!-- 选意思、拼句子或还原三段原文，已排好的内容可回看 -->
        <div v-if="phase === 'show'" class="pages">
            <button
                v-for="(item, i) in source"
                :key="i"
                :aria-pressed="cursor === i"
                @click="storyAction.show(i)"
                >{{ i + 1 }} {{ english ? '句' : '段' }}</button
            >
        </div>
        <div
            v-else-if="phase === 'quiz' || phase === 'clue'"
            class="picks"
            :class="{ paragraph: phase === 'clue' }"
        >
            <button
                v-for="choice in phase === 'clue' ? clues : choices"
                :key="choice"
                :class="{ miss: wrong === choice }"
                @click="storyAction.choose(choice)"
                >{{ choice }}</button
            >
        </div>
        <div v-else-if="phase === 'sort'" class="picks" :class="{ paragraph: !english }">
            <button
                v-for="(piece, i) in pieces"
                :key="i"
                :disabled="used.includes(i)"
                :class="{ miss: wrong === piece }"
                @click="storyAction.place(i)"
                >{{ piece }}</button
            >
        </div>
        <div v-else class="insight">{{ english ? unit.guide : unit.reason }}</div>
        <footer
            ><p role="status">{{ message }}</p>
            <button v-if="phase === 'show'" class="sunny" @click="storyAction.advance">{{
                cursor === 2 ? '试一试' : '下一张 ›'
            }}</button>
            <button v-else-if="phase === 'done'" class="sunny" @click="emit('solve')"
                >去表达 ›</button
            >
            <button v-else @click="storyAction.hint">{{ helpLabel }}</button></footer
        >
    </div>
</template>
<script setup>
    import { ref, computed } from 'vue';

    import LessonToy from '../LessonToy.vue';
    import WordPicture from '../WordPicture.vue';

    import { shuffled } from '@/utils/games/session';
    import { arrange, sentencePieces } from '@/utils/learning/curriculum';

    const props = defineProps({
        unit: { type: Object, required: true },
        grade: Number,
        challenge: Boolean,
        sound: Boolean
    });
    const { unit, grade } = props;
    const english = !!unit.cards;
    const source = unit.cards || unit.lines;
    const order = shuffled([0, 1, 2]);
    const cursor = ref(props.challenge && english ? order[0] : 0);
    const phase = ref(props.challenge && english ? 'quiz' : 'show');
    const round = ref(0);
    const sequence = ref(0);
    const clues = english ? [] : shuffled(unit.lines);
    const wrong = ref('');
    const used = ref([]);
    const suggested = ref(false);
    const guided = ref(false);
    const choices = shuffled(english ? unit.cards.map((pair) => pair[1]) : unit.choices);
    const emit = defineEmits(['read', 'assist', 'solve']);
    const actor = computed(() => (english ? [10, 4, 1][cursor.value] : [4, 5, 11][cursor.value]));
    const sentence = computed(() => (english ? unit.cards[cursor.value][0] : ''));
    const original = computed(() => (english ? sentencePieces(sentence.value, grade) : unit.lines));
    const pieces = computed(() => arrange(original.value));
    const target = computed(() => {
        if (english) return unit.cards[cursor.value][1];
        if (phase.value === 'clue') return unit.lines[unit.evidence];
        return unit.choices[0];
    });
    const label = computed(() => {
        if (phase.value === 'show')
            return english ? '听一句 · 跟着说' : '读一读 · 第 ' + (cursor.value + 1) + ' 段';
        if (phase.value === 'quiz')
            return english ? '找意思 · ' + (round.value + 1) + ' / 3' : '找线索';
        if (phase.value === 'clue') return '回到原文找证据';
        if (phase.value === 'sort' && english && props.challenge)
            return '拼句子 · ' + (sequence.value + 1) + ' / 3';
        if (phase.value === 'sort') return english ? '按顺序拼句子' : '哪一段在前面？';
        return '说说你是怎么想的';
    });
    const display = computed(() => {
        if (phase.value === 'sort') {
            if (!english)
                return used.value.length
                    ? original.value[used.value.length - 1]
                    : '按刚才的顺序还原短文';
            return original.value.slice(0, used.value.length).join(' ') + ' …';
        }
        if (english) return sentence.value;
        if (phase.value === 'clue') return unit.clue;
        if (phase.value === 'quiz') return unit.question;
        if (phase.value === 'done') return target.value;
        return unit.lines[cursor.value];
    });
    const meaning = computed(() => {
        if (!english) return '';
        return phase.value === 'quiz' ? '' : target.value;
    });
    const excerpt = computed(() => {
        if (english || !guided.value || phase.value === 'sort') return;
        const word = phase.value === 'clue' ? unit.proof : unit.cue;
        const line =
            phase.value === 'clue'
                ? unit.lines[unit.evidence]
                : unit.lines.find((line) => line.includes(word));
        const offset = line.indexOf(word);
        return {
            word,
            before: line.slice(0, offset),
            after: line.slice(offset + word.length),
            line
        };
    });
    const helpLabel = computed(() => {
        if (english) return '提示';
        if (suggested.value) return '收起答案';
        return guided.value ? '看答案' : '找线索';
    });
    const message = computed(() => {
        if (phase.value === 'done') return english ? '换一个角色再说说看。' : unit.project;
        if (phase.value === 'show')
            return english ? '你也可以扮演另一个角色。' : '边读边想，前后发生了什么？';
        if (suggested.value)
            return (
                '试一试「' +
                (phase.value === 'sort' ? original.value[used.value.length] : target.value) +
                '」'
            );
        if (!english && guided.value) {
            if (phase.value === 'quiz') return unit.nudge;
            if (phase.value === 'clue') return '找出带有标记词的那一段。';
            const next = original.value[used.value.length];
            return '第 ' + (used.value.length + 1) + ' 段以“' + next.slice(0, 2) + '”开头。';
        }
        if (wrong.value) return '再想想。' + unit.guide;
        if (phase.value === 'sort')
            return '已排好 ' + used.value.length + ' / ' + original.value.length;
        if (phase.value === 'clue') return '选一句最符合要求的原文。';
        return english ? '选出对应的中文意思。' : '想想文中的细节，选出你的判断。';
    });
    const speech = computed(() => {
        if (english) return '';
        if (phase.value === 'show') return display.value;
        if (phase.value === 'done') return [display.value, unit.reason, unit.project].join('。');
        const words = [display.value];
        if (excerpt.value) words.push(excerpt.value.line);
        if (guided.value) words.push(message.value);
        if (phase.value === 'quiz') words.push(...choices);
        if (phase.value === 'clue') words.push(...clues);
        if (phase.value === 'sort')
            words.push(...pieces.value.filter((_, i) => !used.value.includes(i)));
        return words.join('。');
    });
    const storyAction = {
        listen(slow) {
            emit('read', sentence.value, slow);
        },
        show(i) {
            cursor.value = i;
            if (english && props.sound) storyAction.listen(false);
        },
        advance() {
            if (cursor.value < 2) return storyAction.show(cursor.value + 1);
            cursor.value = order[0];
            phase.value = 'quiz';
        },
        hint() {
            if (!english && !guided.value) guided.value = true;
            else suggested.value = english || !suggested.value;
            emit('assist');
        },
        accept(choice, expected) {
            wrong.value = '';
            suggested.value = false;
            if (choice === expected) {
                guided.value = false;
                return true;
            }
            guided.value = !english;
            wrong.value = choice;
            emit('assist');
            return false;
        },
        choose(choice) {
            if (!storyAction.accept(choice, target.value)) return;
            if (english && round.value < 2) {
                round.value++;
                cursor.value = order[round.value];
                return;
            }
            if (!english && props.challenge && phase.value === 'quiz') {
                phase.value = 'clue';
                return;
            }
            if (english && props.challenge) cursor.value = order[0];
            phase.value = 'sort';
        },
        place(i) {
            if (
                used.value.includes(i) ||
                !storyAction.accept(pieces.value[i], original.value[used.value.length])
            )
                return;
            used.value.push(i);
            if (used.value.length < original.value.length) return;
            if (english && props.challenge && sequence.value < order.length - 1) {
                sequence.value++;
                cursor.value = order[sequence.value];
                used.value = [];
                return;
            }
            phase.value = 'done';
        }
    };

    defineExpose({ speech });
</script>
<style scoped lang="scss">
    .story {
        height: 100%;
        min-height: 0;
        display: grid;
        grid-template: auto minmax(0, 1fr) auto auto/minmax(0, 1fr);
        gap: var(--gap);
        text-align: center;
        p,
        .insight {
            font-size: clamp(15px, 2.6cqw, 23px);
            line-height: 1.42;
        }
        .guide.clue {
            color: #28454a;
            span {
                color: #994622;
                font-weight: 700;
                margin-right: 0.4em;
            }
            mark {
                color: #713d10;
                background: #ffe28c;
                border-radius: 5px;
                padding-inline: 2px;
            }
        }
        .theatre {
            display: flex;
            align-items: center;
            justify-content: center;
            gap: 3cqw;
            padding: 2cqw;
            background:
                linear-gradient(#f9ffff44, #fff9ed33),
                url('@/assets/learning/hills.webp') center/cover;
            border-radius: 24px;
            min-height: 0;
            .actor {
                width: min(32%, 35cqh);
                max-height: 95%;
                &.picture {
                    aspect-ratio: 1;
                    border-radius: 50%;
                    box-shadow: 0 5px 0 #686f4722;
                    background: white;
                }
            }
            .bubble {
                background: #fffffff2;
                box-shadow: 0 5px 0 #686f4722;
                border-radius: 26px;
                padding: clamp(8px, 3cqw, 26px);
                flex: 1;
                max-width: 75%;
                position: relative;
                &::before {
                    content: '';
                    position: absolute;
                    left: -10px;
                    top: 45%;
                    border-right: 13px solid white;
                    border-block: 9px solid transparent;
                }
                small {
                    font-size: clamp(13px, 2.6cqw, 22px);
                    color: var(--accent);
                    font-weight: 700;
                }
                strong {
                    display: block;
                    font-size: clamp(18px, min(4.5cqw, 6cqh), 44px);
                    line-height: 1.3;
                    margin: 1.5cqh 0;
                    text-wrap: balance;
                }
                .speech {
                    display: flex;
                    justify-content: center;
                    gap: 6px;
                    margin-top: 1.5cqh;
                }
            }
        }
        .pages,
        .picks,
        footer {
            display: flex;
            gap: var(--gap);
            justify-content: center;
            align-items: center;
        }
        .pages button,
        .picks button {
            flex: 1;
            align-self: stretch;
            font-size: clamp(15px, 2.6cqw, 22px);
        }
        .picks {
            flex-wrap: wrap;
            button {
                padding: 5px 7px;
                &:disabled {
                    opacity: 0.45;
                }
                &.miss {
                    background: #ffddd1;
                    color: #9e351d;
                }
            }
        }
        .insight,
        footer {
            border-radius: 14px;
            background: color-mix(in srgb, var(--tint) 60%, white);
            padding: 8px;
        }
        footer {
            justify-content: space-between;
            button {
                flex-shrink: 0;
            }
            p {
                text-align: left;
                font-size: clamp(14px, 2.3cqw, 20px);
            }
        }
        @media (prefers-reduced-motion: no-preference) {
            .actor,
            .bubble {
                animation: enter 0.35s both;
            }
            @keyframes enter {
                from {
                    transform: translateY(8px) scale(0.94);
                    opacity: 0.3;
                }
            }
        }
    }
    @container (max-width:520px) {
        .story {
            .theatre {
                flex-direction: column;
                gap: 6px;
                .actor {
                    max-height: 34%;
                }
                .bubble {
                    flex: 0 1 auto;
                    max-width: 100%;
                    width: 100%;
                    padding: 8px;
                    &::before {
                        display: none;
                    }
                }
            }
            .picks.paragraph {
                display: grid;
                grid-template-columns: 1fr;
            }
            .picks button {
                font-size: 14px;
                padding: 3px;
                min-height: 32px;
            }
        }
    }
    @container (max-height:430px) {
        .story {
            gap: 5px;
            p,
            .insight,
            footer p {
                font-size: 13px;
            }
            button,
            .pages button,
            .picks button {
                padding: 3px;
                font-size: 13px;
                min-height: 28px;
            }
            .picks {
                gap: 4px;
            }
            footer,
            .insight {
                padding: 3px 6px;
            }
            .theatre {
                flex-direction: row;
                padding: 3px;
                .actor {
                    max-height: 88%;
                    width: 20%;
                }
                .bubble {
                    padding: 5px;
                    max-width: 100%;
                    strong {
                        font-size: 16px;
                        margin: 2px;
                    }
                    small {
                        font-size: 12px;
                    }
                    .speech {
                        margin-top: 4px;
                    }
                }
            }
        }
    }
    @container (max-height:295px) {
        .story {
            .theatre .bubble {
                small {
                    display: none;
                }
                strong {
                    font-size: 14px;
                }
            }
            .picks.paragraph {
                display: flex;
            }
            .picks button {
                font-size: 12px;
            }
            .guide {
                font-size: 12px;
            }
        }
    }
</style>
