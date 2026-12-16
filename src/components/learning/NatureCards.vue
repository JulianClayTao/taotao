<template>
    <!-- 排序与猜图共用同一组场景，图片顺序和出题顺序分别打乱 -->
    <article class="album">
        <header>
            <h2
                >{{ ordering ? '按故事顺序点图' : '我在哪张图里？'
                }}<small>{{ done }} / {{ steps.length }}</small></h2
            >
            <button v-if="canSpeak" :aria-pressed="reading" @click="emit('toggle')">
                <el-icon><Headset /></el-icon>{{ reading ? '关闭朗读' : '听题' }}
            </button>
        </header>
        <div class="photos">
            <button
                v-for="index in deck"
                :key="index"
                :class="{ right: cardsAction.marked(index), wrong: miss === index }"
                :aria-label="steps[index].name"
                :disabled="solved || (ordering && index < done)"
                @click="cardsAction.pick(index)"
            >
                <svg
                    viewBox="0 0 256 128"
                    :preserveAspectRatio="
                        story.photo === undefined ? 'xMidYMid meet' : 'xMidYMid slice'
                    "
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    aria-hidden="true"
                >
                    <StoryScene :key="story.id" :story="story" :step="index" />
                </svg>
                <strong>{{ steps[index].name }}</strong>
                <b v-if="cardsAction.marked(index)">{{ ordering ? index + 1 : '✓' }}</b>
            </button>
        </div>

        <!-- 线索答对后停下来讲知识点，下一题由孩子主动开始 -->
        <footer>
            <div role="status">
                <strong>{{ prompt }}</strong>
                <p v-if="speechError">{{ speechError }}</p>
                <p v-else-if="note">{{ note }}</p>
            </div>
            <div class="controls">
                <button v-if="!solved" @click="cardsAction.help">小提示</button>
                <button v-if="solved" class="sunny" @click="cardsAction.next"
                    >{{ finished ? '下个故事' : '下一题' }} →</button
                >
                <button v-if="ordering || finished" @click="cardsAction.reset">{{
                    finished ? '再玩一次' : '重排'
                }}</button>
            </div>
        </footer>
    </article>
</template>
<script setup>
    import { ref, watch, computed, onMounted } from 'vue';
    import { Headset } from '@element-plus/icons-vue';

    import StoryScene from './StoryScene.vue';

    import { shuffled } from '@/utils/games/session';

    const props = defineProps({
        story: { type: Object, required: true },
        ordering: Boolean,
        stars: { type: Array, required: true },
        reading: Boolean,
        canSpeak: Boolean,
        speechError: { type: String, default: '' }
    });
    const steps = props.story.steps;
    const indexes = steps.map((_, index) => index);
    const deck = ref([]);
    const tasks = ref(indexes);
    const done = ref(0);
    const miss = ref(null);
    const hint = ref(false);
    const answered = ref(false);

    const emit = defineEmits(['retry', 'earn', 'speak', 'toggle', 'next']);

    const finished = computed(() => done.value === steps.length);
    const solved = computed(() => finished.value || answered.value);
    const expected = computed(() => {
        if (props.ordering) return done.value;
        return tasks.value[answered.value ? done.value - 1 : done.value];
    });
    const entry = computed(() => steps[expected.value]);
    const award = computed(() => (props.ordering ? '排序' : '线索' + entry.value.name));
    const prompt = computed(() => {
        if (finished.value && props.ordering)
            return '排对啦！' + steps.map((item) => item.name).join(' → ');
        if (answered.value)
            return (finished.value ? '全找到了！' : '找到了！') + '这是' + entry.value.name + '。';
        if (!props.ordering) return entry.value.clue;
        if (done.value)
            return '第 ' + done.value + ' 步是' + steps[done.value - 1].name + '。接下来呢？';
        return '先点故事的第一张图。';
    });
    const note = computed(() => {
        if (answered.value) return entry.value.discovery;
        if (finished.value) return '试着按顺序说一遍吧！';
        if (hint.value) return props.ordering ? entry.value.clue : entry.value.discovery;
        if (miss.value !== null) {
            const choice = steps[miss.value];
            if (props.ordering) return choice.name + '还在后面哦，找找更早的那张图。';
            return choice.name + '不对哦。' + choice.clue;
        }
        return '';
    });

    watch(
        () => props.reading,
        (on) => {
            if (on) cardsAction.narrate();
        }
    );

    onMounted(() => cardsAction.reset());

    const cardsAction = {
        reset() {
            const cards = shuffled(indexes);
            if (cards.every((number, index) => number === index)) cards.reverse();
            deck.value = cards;
            // 优先练还没找到的线索，答过的排在后面复习。
            const learned = (index) => props.stars.includes('线索' + steps[index].name);
            tasks.value = shuffled(indexes).sort((a, b) => Number(learned(a)) - Number(learned(b)));
            done.value = 0;
            answered.value = false;
            miss.value = null;
            hint.value = false;
            cardsAction.narrate();
        },

        marked(index) {
            if (props.ordering) return index < done.value;
            return answered.value && index === expected.value;
        },

        narrate() {
            if (props.reading) emit('speak', prompt.value + '。' + note.value);
        },

        help() {
            if (!hint.value) emit('retry', award.value);
            hint.value = true;
            miss.value = null;
            cardsAction.narrate();
        },

        pick(index) {
            if (solved.value || cardsAction.marked(index)) return;
            hint.value = false;
            if (index !== expected.value) {
                miss.value = index;
                emit('retry', award.value);
            } else {
                miss.value = null;
                if (!props.ordering || done.value === steps.length - 1) emit('earn', award.value);
                done.value++;
                answered.value = !props.ordering;
            }
            cardsAction.narrate();
        },

        next() {
            if (finished.value) {
                emit('next');
                return;
            }
            answered.value = false;
            cardsAction.narrate();
        }
    };
</script>
<style scoped lang="scss">
    .album {
        height: 100%;
        display: grid;
        grid-template: auto minmax(0, 1fr) auto / minmax(0, 1fr);
        gap: var(--gap);
        header,
        footer,
        .controls {
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: var(--gap);
            h2 {
                font-size: clamp(17px, 2vw, 28px);
                small {
                    font-size: 0.78em;
                    margin-left: 8px;
                    color: var(--accent);
                }
            }
            button {
                flex-shrink: 0;
                display: inline-flex;
                align-items: center;
                justify-content: center;
                gap: 4px;
            }
        }
        .photos {
            display: grid;
            grid-template: repeat(2, minmax(0, 1fr)) / repeat(2, minmax(0, 1fr));
            gap: var(--gap);
            button {
                position: relative;
                display: grid;
                min-height: 0;
                padding: 0;
                overflow: hidden;
                grid-template: minmax(0, 1fr) / minmax(0, 1fr);
                place-items: center;
                background: #b8e296 url('@/assets/learning/hills.webp') center / cover;
                border: 3px solid var(--edge);
                &:not(:disabled):is(:hover, :focus-visible) {
                    background: #b8e296 url('@/assets/learning/hills.webp') center / cover;
                    border-color: #d27b32;
                }
                svg {
                    width: 100%;
                    height: 100%;
                    min-height: 0;
                }
                b,
                strong {
                    position: absolute;
                    padding: 5px 12px;
                    bottom: 5px;
                    left: 5px;
                    background: #fff8e3;
                    color: var(--ink);
                    border-radius: 24px;
                    font-size: clamp(14px, 1.5vw, 20px);
                    box-shadow: 0 2px 6px #23461729;
                }
                b {
                    inset: 6px 6px auto auto;
                    color: white;
                    background: var(--accent);
                }
                &.wrong {
                    border-color: #c35024;
                    strong {
                        background: #ffdfb5;
                    }
                }
                &.right {
                    opacity: 1;
                    border-color: var(--accent);
                    strong {
                        background: #c8f8ce;
                    }
                }
            }
        }
        footer {
            min-height: 75px;
            strong {
                font-size: clamp(17px, 1.7vw, 22px);
            }
            p {
                margin-top: 4px;
                line-height: 1.45;
            }
            .controls {
                flex-shrink: 0;
            }
        }
        @media (max-width: 760px), (max-height: 560px) {
            header button,
            footer button {
                padding: 4px 7px;
                font-size: 14px;
                min-height: 34px;
            }
            .photos button {
                strong,
                b {
                    font-size: 13px;
                    padding: 3px 7px;
                }
            }
            footer {
                flex-wrap: wrap;
                min-height: 0;
                gap: 5px;
                strong {
                    font-size: 15px;
                }
                p {
                    font-size: 13px;
                    line-height: 1.35;
                }
                .controls {
                    margin-left: auto;
                }
            }
        }
        @media (max-height: 560px) and (orientation: landscape) {
            grid-template: auto minmax(0, 1fr) / minmax(0, 1fr) minmax(212px, 37%);
            header {
                grid-column: 2;
                h2 {
                    font-size: 14px;
                }
                button {
                    font-size: 12px;
                    gap: 2px;
                }
            }
            .photos {
                grid-area: 1 / 1 / 3 / 2;
            }
            footer {
                align-content: center;
                gap: 6px;
            }
        }
    }
</style>
