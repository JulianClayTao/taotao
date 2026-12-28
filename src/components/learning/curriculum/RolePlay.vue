<template>
    <!-- 每个年级三幕短剧，同一幕可自由选择两个开场 -->
    <CodeDialog title="英语对话秀" class="role-play" @close="emit('close')">
        <RoleSwap
            v-if="swap"
            :scene="scene"
            :branch="branch"
            :alternative="plays[(index + 1) % plays.length].prompt"
            :bilingual="translate"
            @finish="talkAction.finishSwap"
            @back="swap = false"
        />
        <template v-else>
            <div class="stage-picker">
                <button
                    v-for="(scene, i) in plays"
                    :key="scene.title"
                    :aria-pressed="index === i"
                    @click="talkAction.open(i)"
                >
                    {{ scene.icon }} {{ scene.title }}
                </button>
            </div>
            <div class="playground">
                <button
                    class="reply"
                    v-if="branch"
                    :disabled="!canSpeak"
                    @click="talkAction.read(branch.line)"
                >
                    {{ branch.icon }} <b lang="en">{{ branch.line }}</b>
                    <small v-if="translate">{{ branch.meaning }}</small>
                </button>
                <div class="partner">
                    <LessonToy :index="10" />
                    <div class="speech" :key="line">
                        <b lang="en">{{ line }}</b>
                        <p v-if="translate">{{ branch ? branch.translation : scene.meaning }}</p>
                        <div class="listen">
                            <button v-if="canSpeak" @click="talkAction.read(line)">▶ 听一听</button>
                            <button v-if="canSpeak" @click="talkAction.read(line, true)"
                                >慢速</button
                            >
                            <button :aria-pressed="translate" @click="translate = !translate"
                                >中文</button
                            >
                        </div>
                    </div>
                </div>
            </div>

            <!-- 点喇叭先听，点句子作答，低龄孩子可配合图标跟读 -->
            <p role="status"
                >{{ message }}<small v-if="speechError">{{ speechError }}</small></p
            >
            <div v-if="!branch" class="starts">
                <button
                    v-for="path in scene.paths"
                    :key="path.line"
                    @click="talkAction.choose(path)"
                >
                    <span>{{ path.icon }}</span
                    ><b lang="en">{{ path.line }}</b>
                    <small v-if="translate">{{ path.meaning }}</small>
                    <em v-if="section.stars.includes(path.line)">★</em>
                </button>
            </div>
            <div v-else-if="!complete" class="answers">
                <div v-for="answer in options" :key="answer">
                    <button
                        v-if="canSpeak"
                        :aria-label="'试听 ' + answer"
                        @click="talkAction.read(answer)"
                        >▶</button
                    >
                    <button
                        :class="{ miss: mistake === answer }"
                        @click="talkAction.answer(answer)"
                        lang="en"
                        >{{ answer }}</button
                    >
                </div>
            </div>
            <div v-else class="finale">
                <button
                    class="correct"
                    :disabled="!canSpeak"
                    @click="talkAction.read(branch.answer)"
                >
                    <b lang="en">✓ {{ branch.answer }}</b>
                    <small v-if="translate">{{ branch.answerMeaning }}</small>
                </button>
                <p>{{ branch.ending }}</p>
                <div class="repeat">
                    <button v-if="canSpeak" @click="talkAction.replay">▶ 回听整段</button>
                    <button class="next" @click="talkAction.swap">{{
                        swapped ? '✓ 再换角色' : '换角色演'
                    }}</button>
                </div>
            </div>
            <footer>
                <small>{{
                    saved
                        ? '本年级 ★ ' + section.stars.length + ' / ' + chapter.keys.length
                        : '仅在本页保留'
                }}</small>
                <button v-if="branch" @click="talkAction.open(index)">换个选择</button>
                <button
                    v-if="complete"
                    class="next"
                    @click="talkAction.open((index + 1) % plays.length)"
                    >下一幕 ›</button
                >
                <button v-else-if="branch" @click="talkAction.help">提示</button>
            </footer>
        </template>
    </CodeDialog>
</template>
<script setup>
    import { ref, computed } from 'vue';

    import RoleSwap from './RoleSwap.vue';
    import LessonToy from '../LessonToy.vue';
    import CodeDialog from '../coding/CodeDialog.vue';

    import { shuffled } from '@/utils/games/session';
    import { useLessonVoice } from '@/hooks/useLessonVoice';
    import { useLessonProgress } from '@/hooks/useLessonProgress';
    import { recordStudy } from '@/services/learning/studyLog';
    import { dialogues } from '@/config/curriculum/dialogues';

    const props = defineProps({ grade: { type: Number, required: true }, topic: String });
    const chapters = dialogues.map((scenes, i) => ({
        id: String(i),
        keys: scenes.flatMap((scene) => scene.paths.map((path) => path.line)),
        restore(keys, saved) {
            const done = Array.isArray(saved?.swaps) ? saved.swaps : [];
            return { swaps: keys.filter((key) => done.includes(key)) };
        }
    }));
    const plays = dialogues[props.grade];
    const { canSpeak, speechError, voiceAction } = useLessonVoice();
    const { book, section, chapter, saved, progressAction } = useLessonProgress(
        'english.talk',
        chapters
    );
    const initial = plays.findIndex((scene) => scene.title === props.topic);
    const last = book.sections[props.grade].at;
    const resume = plays.findIndex((scene) => scene.paths.some((path) => path.line === last));
    const index = ref(initial === -1 ? resume : initial);
    const translate = ref(props.grade < 3);
    const branch = ref(null);
    const complete = ref(false);
    const swap = ref(false);
    const hint = ref(false);
    const mistake = ref('');
    const emit = defineEmits(['close']);
    const swapped = computed(() => section.value.swaps.includes(branch.value?.line));
    const scene = computed(() => plays[index.value]);
    const line = computed(() => branch.value?.reply || scene.value.prompt);
    const options = computed(() =>
        branch.value ? shuffled([branch.value.answer, branch.value.other]) : []
    );
    const message = computed(() => {
        if (complete.value) return '接得好！换个角色，试试主动提问。';
        if (!branch.value) return '选一句你想说的话，看看小兔怎么回答。';
        if (hint.value || mistake.value) return branch.value.hint;
        return '小兔在说什么？挑一句合适的话回应它。';
    });
    progressAction.open(String(props.grade));

    const talkAction = {
        read(text, slow = false) {
            voiceAction.play(text, false, 'en-US', slow ? 0.6 : 0.86);
        },
        open(i) {
            index.value = i;
            branch.value = null;
            complete.value = false;
            mistake.value = '';
            hint.value = false;
            talkAction.read(line.value);
        },
        choose(path) {
            branch.value = path;
            progressAction.open(String(props.grade), path.line);
            talkAction.read(path.line);
            voiceAction.play(path.reply, true, 'en-US', 0.86);
        },
        help() {
            if (!hint.value) progressAction.retry();
            hint.value = true;
        },
        answer(answer) {
            if (answer !== branch.value.answer) {
                mistake.value = answer;
                voiceAction.stop();
                talkAction.help();
                return;
            }
            complete.value = true;
            progressAction.earn();
            talkAction.read(answer);
        },
        swap() {
            voiceAction.stop();
            swap.value = true;
        },
        finishSwap() {
            if (!swapped.value) section.value.swaps.push(branch.value.line);
            recordStudy('english.talk', props.grade + '-swap-' + branch.value.line, 'completed');
        },
        replay() {
            const path = branch.value;
            talkAction.read(scene.value.prompt);
            for (const text of [path.line, path.reply, path.answer])
                voiceAction.play(text, true, 'en-US', 0.8);
        }
    };
</script>
<style scoped lang="scss">
    .role-play.role-play {
        --ink: #22435e;
        --gap: 12px;
        --tap: 38px;
        width: min(670px, 96vw);
        font:
            16px/1.45 'Microsoft YaHei',
            sans-serif;
        text-align: center;
        p {
            margin: 0;
        }
        .stage-picker,
        .partner,
        .listen,
        footer,
        .answers > div {
            display: flex;
            align-items: center;
            justify-content: center;
            gap: 8px;
        }
        button,
        :deep(header button) {
            color: var(--ink);
            background: white;
            font: 700 16px/1.25 sans-serif;
            border: 1px solid #b6d8e4;
            border-radius: var(--control-radius);
            min-height: 40px;
            padding: 6px 10px;
            cursor: pointer;
            &:hover {
                border-color: #2482a4;
            }
            &:is([aria-pressed='true'], .next) {
                color: white;
                background: #166780;
            }
        }
        .repeat {
            display: flex;
            gap: 6px;
            justify-content: center;
            flex-wrap: wrap;
        }
        .stage-picker button {
            flex: 1;
            min-width: 0;
        }
        small {
            display: block;
            font-size: 14px;
            font-weight: 400;
            margin-top: 3px;
        }
        .playground {
            border-radius: 24px;
            padding: 16px;
            background: url('@/assets/learning/hills.webp') center/cover;
            display: grid;
            gap: 10px;
            .reply {
                background: #efffe9;
                justify-self: end;
                max-width: 90%;
            }
            .partner {
                svg {
                    width: 22%;
                    max-width: 130px;
                }
                .speech {
                    flex: 1;
                    border-radius: 20px;
                    background: #ffffffef;
                    padding: 14px;
                    box-shadow: 0 4px #315a6f1f;
                    animation: arrive 0.25s ease-out;
                    b {
                        font-size: clamp(19px, 3.5vw, 28px);
                        line-height: 1.18;
                    }
                    p {
                        margin-top: 5px;
                    }
                }
            }
            .listen {
                margin-top: 10px;
                button {
                    font-size: 14px;
                    min-height: 34px;
                }
            }
        }
        .starts {
            display: grid;
            grid-template-columns: repeat(2, minmax(0, 1fr));
            gap: 10px;
            button {
                position: relative;
                box-shadow: 0 3px #dfecf1;
                span {
                    display: block;
                    font-size: 34px;
                    margin-bottom: 5px;
                }
                em {
                    position: absolute;
                    top: 6px;
                    right: 10px;
                    color: #ca740b;
                }
            }
        }
        .answers {
            display: grid;
            gap: 10px;
            button {
                min-height: 48px;
                &:first-child:not(:last-child) {
                    color: #246581;
                    background: #d6f0ff;
                    min-width: 46px;
                }
                &:last-child {
                    flex: 1;
                }
                &.miss {
                    background: #ffefd6;
                    border-color: #efb363;
                }
            }
        }
        .finale {
            display: grid;
            gap: 8px;
            justify-items: center;
            .correct {
                background: #dcf7e7;
                color: #146343;
            }
        }
        footer {
            small {
                margin-right: auto;
            }
        }
        @media (max-width: 560px), (max-height: 640px) {
            --gap: 8px;
            font-size: 14px;
            .playground {
                padding: 8px;
                .partner {
                    gap: 3px;
                    svg {
                        width: 16%;
                    }
                    .speech {
                        padding: 8px;
                    }
                }
                .listen {
                    gap: 4px;
                    button {
                        padding-inline: 6px;
                        font-size: 12px;
                    }
                }
            }
            button {
                font-size: 14px;
                padding-inline: 6px;
            }
            small {
                font-size: 12px;
            }
            footer {
                gap: 4px;
            }
        }
        @media (prefers-reduced-motion: reduce) {
            .playground .partner .speech {
                animation: none;
            }
        }
    }
    @keyframes arrive {
        from {
            transform: translateY(8px);
            opacity: 0.3;
        }
    }
</style>
