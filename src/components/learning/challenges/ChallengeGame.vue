<template>
    <!-- 独立的题目实例，教学示范、答题进度与短暂动画不会串到下一题 -->
    <article class="game" :class="[task.kind, { solved: done }]">
        <h3>{{ prompt }}</h3>
        <div class="scene">
            <LanguageStage v-if="language" :task="task" :answers="shown" :guide="demo || hint" />
            <DiscoveryStage
                v-else-if="discovery"
                :task="task"
                :answers="shown"
                :guide="demo || hint"
                @compare="comparison = $event"
            />
            <ToyStage v-else :task="task" :answers="shown" :watching="watching" />
        </div>

        <!-- 选对一步就留在场景里，失误只需要重试当前步骤 -->
        <div v-if="demo" class="choices demo">
            <button :disabled="demo === 1" @click="demo--">上一步</button>
            <button v-if="demo < task.steps.length" @click="demo++">下一步</button>
            <button v-else @click="demo = 1">再看一遍</button>
            <button class="gold" @click="demo = 0">自己试</button>
        </div>
        <div v-else-if="watching" class="choices">
            <button class="gold" @click="watching = false">记住了，开始</button>
        </div>
        <div
            v-else-if="task.kind !== 'type' && !done"
            class="choices"
            :class="{ many: options.length > 4 }"
        >
            <button
                v-for="choice in options"
                :key="choice"
                :aria-label="choice"
                :class="{ miss: wrong === choice, show: hint === 2 && targets.includes(choice) }"
                @click="gameAction.pick(choice)"
            >
                <WordPicture v-if="picture" :index="pictureIndex(task.set, choice)" />
                <i
                    v-if="task.kind === 'ink'"
                    :style="{ background: paints.find(([name]) => name === choice)[1] }"
                />
                <span>{{ choice }}</span>
            </button>
        </div>
        <div v-else-if="!done" class="choices keyboard-guide"
            >英文输入法 · 退格修改 · 完成按回车</div
        >
        <div v-else class="answered"
            >✓ {{ task.kind === 'shadow' ? '原题答案 ' : ''
            }}{{ task.kind === 'type' ? task.target : answers.join(' · ') }}</div
        >

        <footer>
            <p role="status">{{ message }}</p>
            <button v-if="done" class="gold next" @click="emit('next')">继续 ›</button>
            <button v-else-if="!watching && !demo" @click="gameAction.help">{{ helpLabel }}</button>
        </footer>
    </article>
</template>
<script setup>
    import { ref, watch, computed } from 'vue';

    import ToyStage from './ToyStage.vue';
    import WordPicture from '../WordPicture.vue';
    import LanguageStage from './LanguageStage.vue';
    import DiscoveryStage from './DiscoveryStage.vue';

    import { shuffled } from '@/utils/games/session';
    import { paints } from '@/config/challengePaths';
    import { pictureIndex } from '@/utils/learning/challenges/games';
    import { targetsFor } from '@/utils/learning/challenges/rounds';

    const props = defineProps({ task: { type: Object, required: true } });
    const { task } = props;
    const language = ['type', 'sound', 'verse'].includes(task.kind);
    const discovery = ['identify', 'field', 'lab', 'shadow'].includes(task.kind);
    const picture = ['pattern', 'memory'].includes(task.kind);
    const watching = ref(task.kind === 'memory');
    const answers = ref([]);
    const demo = ref(0);
    const comparison = ref('');
    const wrong = ref('');
    const hint = ref(0);
    const options = ref([]);
    const emit = defineEmits(['solve', 'next', 'read', 'assist']);

    // 示范只借用同一套插图和动画，孩子自己答过的步骤保持不变。
    const multi = task.steps.length > 1;
    const shown = computed(() =>
        demo.value ? task.steps.slice(0, demo.value).map((item) => item.answer) : answers.value
    );
    const done = computed(() => answers.value.length === task.steps.length);
    const targets = computed(() => (done.value ? [] : targetsFor(task, answers.value)));
    const step = computed(() => task.steps[answers.value.length]);
    const prompt = computed(() => {
        if (demo.value) return '示范 · 第 ' + demo.value + ' / ' + task.steps.length + ' 步';
        if (comparison.value) return '比一比，影子怎么变了？';
        if (done.value) return task.kind === 'verse' ? '连起来，读一读这句诗' : '完成啦！';
        if (watching.value) return '记住从左到右的图片顺序';
        if (task.kind === 'identify' && answers.value.length) return '它有什么特别的本领？';
        if (task.kind === 'field' && task.level === 2 && answers.value.length)
            return '再往前一步，是什么？';
        if (task.kind === 'sound') {
            if (answers.value.length === task.steps.length - 1)
                return task.level === 2 ? '第一个字读第几声？' : '选声调，让小鸟沿着调号飞';
            if (task.level === 1 && task.whole) return '找出整体认读音节';
            if (task.level === 1) return answers.value.length ? '再选韵母' : '先选声母';
            return answers.value.length ? '给第二个字选拼音' : '给第一个字选拼音';
        }
        if (task.kind === 'lab' && task.level === 1)
            return task.names[answers.value.length] + ' · ' + task.prompt;
        return task.prompt;
    });
    const message = computed(() => {
        if (comparison.value) return comparison.value;
        if (done.value || demo.value === task.steps.length) return task.fact;
        if (demo.value) {
            const item = shown.value.at(-1);
            if (task.kind === 'type') return '按下 ' + item + '，再找下一个发光的键。';
            if (task.kind === 'route') return '跟着 ' + item + ' 走，看看小兔停在哪一格。';
            if (task.kind === 'lab')
                return task.names[demo.value - 1] + '的实验结果是「' + item + '」。';
            if (task.kind === 'verse')
                return '这里填「' + item + '」。' + task.poem.notes[task.line];
            if (task.kind === 'ink') return '先放入' + item + '色，看看下一步加什么。';
            return '选「' + item + '」。' + task.tip;
        }
        if (watching.value) return '看仔细，再点「记住了」。';
        if (hint.value === 2) return '这一步试试「' + targets.value.join('」或「') + '」。';
        if (hint.value) return task.tip;
        if (wrong.value) return '再试一次！' + task.tip;
        if (task.kind === 'verse') return task.poem.notes[task.line];
        if (task.kind === 'field') {
            if (task.level === 2 && answers.value.length)
                return '找一找「' + answers.value[0] + '」之前的那一幅。';
            return task.story.steps[task.index].clue;
        }
        if (task.kind === 'ink' && task.level)
            return task.level === 1
                ? '在调色盘里选两种原色，先后都可以。'
                : '先选底色，再加白色或黑色。';
        if (task.kind === 'type') return '双手先找到 F 和 J。键盘上的 ü 用 V 来打。';
        if (task.kind === 'lab') return task.labName + '实验 · ' + task.names.join('、');
        if (task.kind === 'memory')
            return (
                '已经找回 ' +
                answers.value.length +
                ' 张，还差 ' +
                (task.steps.length - answers.value.length) +
                ' 张。'
            );
        if (task.kind === 'route') return '点方向箭头走一步。走错了可以再试。';
        if (task.kind === 'shadow') return task.details;
        return '先自己试一试，卡住时点「学一学」。';
    });
    const helpLabel = computed(() => {
        if (task.kind === 'memory') return '再看一遍';
        if (!hint.value) return '学一学';
        return multi ? '看示范' : '看这一步';
    });
    watch(
        step,
        (now, previous) => {
            if (!now) return;
            // 连续拼字与走迷宫时保持按钮的位置，避免孩子重新找同一张卡。
            if (previous && previous.choices.join('|') === now.choices.join('|')) return;
            const fixed = ['route', 'ink'].includes(task.kind) || now.choices[0] === '一声';
            options.value = fixed ? now.choices : shuffled(now.choices);
        },
        { immediate: true }
    );
    const gameAction = {
        pick(value) {
            if (demo.value || done.value || watching.value) return;
            if (!targets.value.includes(value)) {
                wrong.value = value;
                emit('assist');
                return;
            }
            hint.value = 0;
            wrong.value = '';
            answers.value.push(value);
            if (done.value) emit('solve');
        },

        typeKey(key) {
            if (done.value || demo.value) return;
            if (key === 'Backspace') {
                answers.value.pop();
                wrong.value = '';
                return;
            }
            gameAction.pick(key);
        },

        help() {
            emit('assist');
            if (task.kind === 'memory') {
                wrong.value = '';
                watching.value = true;
                return;
            }
            if (multi && hint.value) {
                demo.value = 1;
                wrong.value = '';
                return;
            }
            hint.value = hint.value === 1 ? 2 : 1;
            if (task.kind === 'verse' && hint.value === 1) emit('read', task.poem.lines[task.line]);
        },

        listen() {
            if (done.value || hint.value) emit('read', message.value);
            else
                emit(
                    'read',
                    (task.speech ?? '') + (task.speech === prompt.value ? '' : '。' + prompt.value)
                );
        }
    };
    defineExpose({ listen: gameAction.listen, typeKey: gameAction.typeKey });
</script>
<style scoped lang="scss">
    .game {
        display: grid;
        min-height: 0;
        min-width: 0;
        grid-template: auto minmax(0, 1fr) auto auto/minmax(0, 1fr);
        gap: var(--gap);
        text-align: center;
        h3 {
            font-size: clamp(18px, 2vw, 30px);
            line-height: 1.3;
            margin: 0;
            text-wrap: balance;
        }
        .scene {
            position: relative;
            container-type: size;
            display: grid;
            place-items: center;
            grid-template: minmax(0, 1fr) / minmax(0, 1fr);
            background:
                radial-gradient(ellipse at center, #fffefb 3%, #fffeeccc 62%, #fff7),
                url('@/assets/learning/hills.webp') center/cover;
            border-radius: clamp(14px, 2vw, 26px);
            overflow: hidden;
        }
        .choices,
        .answered {
            display: flex;
            justify-content: center;
            align-items: stretch;
            gap: clamp(4px, 1vw, 12px);
            button {
                font-size: clamp(17px, 2vw, 29px);
                padding: 4px;
                flex: 1;
                min-width: 0;
                &.miss {
                    background: #ffe0d6;
                    color: #933d27;
                }
                &.show {
                    background: #b9efd8;
                    color: #164d44;
                    box-shadow: inset 0 0 0 2px #269477;
                }
                svg {
                    display: block;
                    width: min(100%, 9vh);
                    aspect-ratio: 1;
                    overflow: hidden;
                    margin: auto;
                }
                i {
                    display: block;
                    width: 1.36em;
                    height: 1.36em;
                    margin: auto;
                    border: 1px solid #3645493b;
                    border-radius: 50%;
                }
            }
        }
        .demo button {
            font-size: clamp(15px, 1.6vw, 22px);
        }
        .answered {
            color: #146957;
            align-items: center;
            background: #e3f8eb;
            border-radius: 18px;
            font-size: 1.15em;
            min-height: 2em;
        }
        &.verse .choices:not(.demo) button {
            font-size: clamp(22px, 2.2vw, 36px);
        }
        &.route .choices:not(.demo) button {
            font-size: clamp(24px, 2vw, 36px);
            line-height: 1;
        }
        &:is(.memory, .pattern, .ink) .choices button {
            font-size: clamp(12px, 1.2vw, 18px);
        }
        &.identify .choices button {
            font-size: clamp(14px, 1.6vw, 23px);
        }
        footer {
            display: flex;
            align-items: center;
            gap: var(--gap);
            text-align: left;
            background: color-mix(in srgb, var(--tint) 42%, white);
            padding: 7px 12px;
            border-radius: 16px;
            p {
                font: 700 clamp(14px, 1.4vw, 21px)/1.45 var(--type);
                margin: 0;
                flex: 1;
            }
        }
        @media (max-width: 640px), (max-height: 540px) {
            h3 {
                font-size: 16px;
            }
            .choices {
                gap: 4px;
                button {
                    font-size: 16px;
                }
            }
            footer {
                padding: 4px 6px;
                p {
                    font-size: 13px;
                }
            }
            &.identify .choices button {
                font-size: 13px;
                padding-inline: 1px;
            }
            &:is(.memory, .pattern) .choices button {
                padding: 1px;
                svg {
                    width: min(100%, 7vh);
                }
            }
        }
        @media (max-height: 480px) {
            .choices button {
                padding: 1px;
            }
            &.verse .choices button,
            &.route .choices button {
                font-size: 20px;
            }
            &.ink .choices button i {
                display: inline-block;
                vertical-align: middle;
                margin-right: 4px;
            }
            footer {
                padding: 2px 5px;
            }
        }
        @media (prefers-reduced-motion: no-preference) {
            .scene {
                animation: enter 0.28s ease-out;
            }
            .answered {
                animation: pop 0.4s ease-out;
            }
            @keyframes enter {
                from {
                    opacity: 0.45;
                    transform: scale(0.975);
                }
            }
            @keyframes pop {
                from {
                    transform: scale(0.9);
                }
                60% {
                    transform: scale(1.035);
                }
            }
        }
    }
</style>
