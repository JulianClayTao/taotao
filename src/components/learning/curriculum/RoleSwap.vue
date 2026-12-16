<template>
    <!-- 两次主动开口，先根据任务发问，再听对方回答并接话 -->
    <section class="swap">
        <div class="cast">
            <LessonToy :index="10" />
            <div>
                <small>现在我来演小兔 · {{ scene.title }}</small>
                <h3>{{ cue }}</h3>
                <button v-if="canSpeak && !finished" @click="voiceAction.play(cue)">听任务</button>
            </div>
        </div>
        <div class="script" aria-live="polite">
            <button
                v-for="([english, meaning], i) in script"
                :key="i"
                :disabled="!canSpeak"
                :class="{ mine: i % 2 === 0 }"
                @click="swapAction.listen(english)"
            >
                <small>{{ i % 2 === 0 ? '我' : '朋友' }} {{ canSpeak ? '▶' : '' }}</small>
                <b lang="en">{{ english }}</b>
                <span v-if="translate">{{ meaning }}</span>
            </button>
        </div>

        <div v-if="!finished" class="options">
            <div v-for="choice in choices" :key="choice">
                <button
                    v-if="canSpeak"
                    :aria-label="'试听 ' + choice"
                    @click="swapAction.listen(choice)"
                    >▶</button
                >
                <button
                    lang="en"
                    :class="{ miss: wrong === choice }"
                    @click="swapAction.select(choice)"
                    >{{ choice }}</button
                >
            </div>
        </div>
        <p role="status">{{ feedback }}</p>
        <footer>
            <button @click="emit('back')">回到对话</button>
            <button :aria-pressed="translate" @click="translate = !translate">中文</button>
            <button v-if="finished" class="next" @click="swapAction.restart">再演一遍</button>
            <button v-else @click="hint = true">提示</button>
        </footer>
    </section>
</template>

<script setup>
    import { ref, computed } from 'vue';

    import LessonToy from '../LessonToy.vue';

    import { shuffled } from '@/utils/games/session';
    import { useLessonVoice } from '@/hooks/useLessonVoice';

    const props = defineProps({
        scene: { type: Object, required: true },
        branch: { type: Object, required: true },
        alternative: String,
        bilingual: Boolean
    });
    const lines = [
        [props.scene.prompt, props.scene.meaning],
        [props.branch.line, props.branch.meaning],
        [props.branch.reply, props.branch.translation],
        [props.branch.answer, props.branch.answerMeaning]
    ];
    const other = props.scene.paths.find((item) => item.line !== props.branch.line);
    const step = ref(0);
    const wrong = ref('');
    const translate = ref(props.bilingual);
    const hint = ref(false);
    const { canSpeak, speechError, voiceAction } = useLessonVoice();
    const emit = defineEmits(['back', 'finish']);
    const finished = computed(() => step.value === 2);
    const script = computed(() => lines.slice(0, 2 * step.value));
    const cue = computed(() => {
        if (finished.value) return '你完成了两轮对话！';
        return (step.value ? '接着说 · ' : '先开口 · ') + lines[step.value * 2][1];
    });
    const choices = computed(() => {
        if (finished.value) return [];
        const distractor = step.value ? other.reply : props.alternative;
        return shuffled([lines[step.value * 2][0], distractor]);
    });
    const feedback = computed(() => {
        if (speechError.value) return speechError.value;
        if (finished.value) return '换个词，和家人再演一遍。';
        if (hint.value) return '这句的开头是「' + lines[step.value * 2][0].split(' ')[0] + '」。';
        if (wrong.value) return '再看一眼任务，哪句英文表达了这个意思？';
        return '先自己说一遍，再选英文。';
    });
    const swapAction = {
        listen(text) {
            voiceAction.play(text, false, 'en-US', 0.8);
        },
        select(text) {
            const index = step.value * 2;
            if (text !== lines[index][0]) {
                wrong.value = text;
                voiceAction.stop();
                return;
            }
            swapAction.listen(text);
            voiceAction.play(lines[index + 1][0], true, 'en-US', 0.84);
            wrong.value = '';
            hint.value = false;
            step.value++;
            if (finished.value) emit('finish');
        },
        restart() {
            voiceAction.stop();
            step.value = 0;
        }
    };
</script>
<style scoped lang="scss">
    .swap.swap {
        display: grid;
        gap: 10px;
        .cast,
        footer,
        .options > div {
            display: flex;
            align-items: center;
            gap: 8px;
        }
        .cast {
            border-radius: 20px;
            padding: 14px;
            background: linear-gradient(120deg, #d3f5e5, #ffeec8);
            svg {
                width: 18%;
                flex-shrink: 0;
            }
            div {
                flex: 1;
            }
            h3 {
                font-size: clamp(17px, 3vw, 22px);
                margin: 3px 0;
            }
        }
        button {
            font: 700 16px/1.3 sans-serif;
            color: #215776;
            background: white;
            border: 1px solid #b8dce7;
            padding: 7px 10px;
            border-radius: 14px;
            min-height: 40px;
            cursor: pointer;
            &:disabled {
                opacity: 1;
            }
            &:hover {
                border-color: #358799;
            }
            &[aria-pressed='true'],
            &.next {
                color: white;
                background: #166780;
            }
        }
        .script,
        .options {
            display: grid;
            gap: 7px;
        }
        .script button {
            text-align: left;
            justify-self: end;
            background: #e3f2ff;
            max-width: 90%;
            &.mine {
                justify-self: start;
                background: #e8f5d9;
                color: #295538;
            }
            small {
                margin-right: 6px;
                display: inline-block;
                font-size: 12px;
            }
            span {
                display: block;
                font-size: 14px;
                font-weight: 400;
            }
        }
        .options button {
            &:last-child {
                flex: 1;
            }
            &.miss {
                background: #ffeccf;
            }
        }
        footer {
            justify-content: space-between;
        }
        p {
            margin: 0;
        }
        @media (max-width: 480px), (max-height: 600px) {
            gap: 6px;
            button {
                font-size: 14px;
                padding: 5px 7px;
            }
            .cast {
                padding: 8px;
            }
        }
    }
</style>
