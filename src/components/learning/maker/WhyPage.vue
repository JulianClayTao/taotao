<template>
    <!-- 先观察，再解释，最后从三个问题里找出线索的主人 -->
    <div class="why-content">
        <TrialStage
            v-if="question.group.tip"
            ref="model"
            :project="question.project"
            @advance="emit('advance', question.project)"
            @star="emit('star', question.project)"
            @stop="emit('stop')"
        />
        <ModelStage v-else ref="model" :project="question.project" />
        <section class="response" ref="panel">
            <b>{{ ['想一想', '原来如此', '线索找主人', '找到啦'][phase] }}</b>
            <template v-if="!phase">
                <p>先说说你的想法，再听听答案。</p>
                <button class="sunny" @click="whyAction.show">揭晓答案</button>
                <div v-if="observe" class="observe">
                    <b>试试模型</b>
                    <p>{{ observe.prompt }}</p>
                    <div>
                        <button
                            v-for="(label, i) in question.group.modes"
                            :key="label"
                            :aria-pressed="prediction === i"
                            @click="whyAction.observe(i)"
                            >{{ label }}</button
                        >
                    </div>
                    <small role="status">{{ hint }}</small>
                </div>
                <div v-else class="observe">
                    <b>去探索岛试试</b>
                    <p>{{ question.group.tip }}</p>
                    <small>动手想一想，{{ question.project.prompt }}</small>
                </div>
            </template>
            <p v-else>{{ clue.answer }}</p>
            <template v-if="phase === 2">
                <small>这条线索回答了哪个问题？</small>
                <button v-for="item in choices" :key="item.id" @click="whyAction.guess(item)">{{
                    item.title
                }}</button>
                <strong role="status">{{ wrong ? '再读一下线索，换一个试试。' : '' }}</strong>
            </template>
            <template v-else-if="phase === 3">
                <h3>{{ clue.title }}</h3>
                <button @click="whyAction.play">再抽一条线索</button>
                <button @click="whyAction.show">回到原问题</button>
            </template>
            <button v-else-if="phase" @click="whyAction.play">玩线索配对</button>
        </section>
    </div>

    <!-- 回到线下实践或继续探索 -->
    <footer>
        <button class="practice" @click="emit('open', practice)"
            >动手做 · {{ practice.title }} ↗</button
        >
        <button @click="emit('next')">下一问 →</button>
    </footer>
</template>

<script setup>
    import { ref, computed, shallowRef, defineAsyncComponent } from 'vue';

    import ModelStage from './ModelStage.vue';

    import { shuffled } from '@/utils/games/session';
    import { questions } from '@/config/maker/catalog';

    const props = defineProps({ question: { type: Object, required: true } });
    const TrialStage = defineAsyncComponent(() => import('./TrialStage.vue'));
    const observe = props.question.group.observe;
    const model = ref(null);
    const panel = ref(null);
    const prediction = ref(-1);
    const phase = ref(0);
    const clue = shallowRef(props.question);
    const choices = shallowRef([]);
    const wrong = ref(false);

    const emit = defineEmits(['done', 'next', 'open', 'stop', 'star', 'advance']);

    const practice = computed(() =>
        phase.value === 3 ? clue.value.project : props.question.project
    );
    const hint = computed(() => {
        if (prediction.value < 0) return '选一个猜想，看看动画。';
        if (prediction.value !== observe.answer) return observe.hint;
        return '观察得真仔细！' + props.question.group.demo;
    });

    const reading = computed(() => {
        if (!phase.value && !observe) return model.value?.reading || props.question.group.tip;
        if (!phase.value)
            return [
                '先说说你的想法。试试模型',
                observe.prompt,
                ...props.question.group.modes,
                hint.value
            ].join('。');
        if (phase.value === 2)
            return (
                clue.value.answer +
                '这条线索回答了哪个问题？' +
                choices.value.map((v) => v.title).join('')
            );
        if (phase.value === 3) return '找到啦！' + clue.value.title + clue.value.answer;
        return clue.value.answer;
    });

    const whyAction = {
        observe(i) {
            emit('stop');
            prediction.value = i;
            model.value.demonstrate(i);
        },

        show() {
            emit('stop');
            panel.value.scrollTop = 0;
            phase.value = 1;
            clue.value = props.question;
            emit('done');
        },

        play() {
            emit('stop');
            wrong.value = false;
            const group = props.question.group;
            const siblings = questions.filter((q) => q.group === group && q.id !== clue.value.id);
            const others = shuffled(
                questions.filter((q) => q.section === props.question.section && q.group !== group)
            );
            clue.value = shuffled(siblings)[0];
            choices.value = shuffled([clue.value, ...others.slice(0, 2)]);
            panel.value.scrollTop = 0;
            phase.value = 2;
        },

        guess(item) {
            emit('stop');
            wrong.value = item.id !== clue.value.id;
            if (!wrong.value) {
                panel.value.scrollTop = 0;
                phase.value = 3;
            }
        }
    };

    defineExpose({ reading });
</script>

<style scoped lang="scss">
    .why-content {
        flex: 1;
        min-height: 0;
        display: grid;
        grid-template: minmax(0, 1fr) / minmax(0, 1fr) 36%;
        gap: var(--gap);
        .response {
            display: flex;
            flex-direction: column;
            justify-content: safe center;
            overflow: auto;
            gap: 12px;
            background: var(--paper);
            border-radius: 14px;
            padding: clamp(12px, 1.5vw, 24px);
            b {
                color: var(--accent);
                font-size: 18px;
            }
            p,
            h3 {
                font-size: clamp(17px, 1.55vw, 24px);
                font-weight: 700;
                margin: 0;
                line-height: 1.6;
            }
            button {
                font-size: 16px;
                padding: 8px;
                flex-shrink: 0;
            }
            .observe {
                display: grid;
                gap: 8px;
                border-top: 1px dashed var(--edge);
                padding-top: 12px;
                div {
                    display: grid;
                    grid-template-columns: repeat(2, minmax(0, 1fr));
                    gap: 6px;
                }
                small {
                    font-size: 14px;
                    line-height: 1.55;
                    font-weight: 600;
                }
            }
            strong {
                color: #9a4519;
            }
        }
    }
    footer {
        display: flex;
        gap: 7px;
        button {
            font-size: clamp(14px, 1.2vw, 18px);
        }
        .practice {
            flex: 1;
            background: var(--accent);
            color: white;
        }
    }
    @media (max-width: 700px) and (min-height: 521px) {
        .why-content {
            grid-template: minmax(0, 1fr) auto/minmax(0, 1fr);
            .response {
                gap: 6px;
                padding: 10px;
                max-height: min(36dvh, max(122px, 100dvh - 425px));
                .observe {
                    gap: 5px;
                    padding-top: 6px;
                }
                p,
                h3,
                button {
                    font-size: 15px;
                }
                b {
                    font-size: 14px;
                }
            }
        }
    }
    @media (max-height: 600px) {
        .why-content .response {
            gap: 5px;
            padding: 8px;
            p,
            b,
            h3,
            button {
                font-size: 14px;
            }
        }
        footer button {
            font-size: 13px;
            padding: 4px 7px;
        }
    }
</style>
