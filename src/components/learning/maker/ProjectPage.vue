<template>
    <!-- 屏幕任务与原理演示共用操作区，实测步骤独立记录 -->
    <div class="work">
        <TrialStage
            v-if="group.tip"
            ref="stage"
            :project="project"
            @advance="emit('advance', project)"
            @star="emit('star', project)"
            @stop="emit('stop')"
        />
        <ModelStage v-else :project="project" />
        <div class="instruction" ref="panel">
            <template v-if="round.step === 0">
                <b>{{ group.tip ? '线下实践' : '材料篮' }} · 请大人陪同</b>
                <p>{{ props.project.supply }}</p>
                <small>{{ group.safety }}</small>
                <p class="query">{{ project.prompt }}</p>
                <div class="answers">
                    <button
                        v-for="(answer, i) in options"
                        :key="answer"
                        :aria-pressed="round.guess === i"
                        @click="taskAction.guess(i)"
                        >{{ answer }}</button
                    >
                </div>
                <input
                    v-if="rounds.length > 1"
                    placeholder="这次我想改变…"
                    aria-label="本轮改进"
                    :value="round.change"
                    maxlength="80"
                    @input="taskAction.revise($event.target.value)"
                />
            </template>
            <template v-else-if="round.step === 1">
                <b>{{ nextStep < 0 ? '完成啦，可以记结果了' : '跟我做 · 完成一步，点一下' }}</b>
                <small>{{ props.project.supply }}。{{ group.safety }}</small>
                <div class="compare">
                    <span v-for="item in project.options" :key="item">{{ item }}</span>
                </div>
                <button
                    class="step"
                    v-for="(line, i) in project.steps"
                    :key="line"
                    :aria-pressed="!!(round.checks & (2 ** i))"
                    :aria-current="i === nextStep ? 'step' : undefined"
                    @click="taskAction.check(i)"
                >
                    <strong>{{ round.checks & (2 ** i) ? '✓' : i + 1 }}</strong
                    >{{ line }}
                </button>

                <button
                    v-if="project.seconds"
                    class="timer"
                    :aria-pressed="remaining > 0"
                    @click="timerAction.toggle"
                >
                    <span v-if="remaining > 0" role="timer">还剩 {{ remaining }} 秒 · 停止</span>
                    <span v-else aria-live="polite"
                        >{{ remaining === 0 ? '时间到！再计' : '开始计时' }}
                        {{ project.seconds }} 秒</span
                    >
                </button>
                <small>{{ group.demo }}</small>
            </template>
            <template v-else-if="round.step === 2">
                <b>我的实测 · {{ hasCounts(project) ? project.measure : '观察结果' }}</b>
                <p
                    >我猜{{ options[round.guess] }}。{{
                        hasCounts(project) ? '记录两次的数量。' : project.prompt
                    }}</p
                >
                <template v-if="hasCounts(project)">
                    <div class="counter" v-for="(item, i) in project.options" :key="item">
                        <strong>{{ item }}</strong>
                        <button
                            :aria-label="item + '减少'"
                            :disabled="!round.counts[i]"
                            @click="taskAction.count(i, -1)"
                            >−</button
                        >
                        <output>{{ round.counts[i] ?? '—' }}</output>
                        <button
                            :aria-label="item + '增加'"
                            :disabled="round.counts[i] === countLimit(project)"
                            @click="taskAction.count(i, 1)"
                            >＋</button
                        >
                    </div>
                    <ObservationBars
                        :labels="project.options"
                        :round="round"
                        :previous="rounds.at(-2)"
                    />
                    <button v-if="round.counts.includes(null)" @click="taskAction.zero"
                        >空格记作 0</button
                    >
                    <button :aria-pressed="round.result === 3" @click="taskAction.observe(3)"
                        >看不清</button
                    >
                </template>
                <div v-else class="answers">
                    <button
                        v-for="(answer, i) in observations"
                        :key="answer"
                        :aria-pressed="round.result === i"
                        @click="taskAction.observe(i)"
                        >{{ answer }}</button
                    >
                </div>
                <small>照实记录，和猜想不同也没关系。</small>
            </template>
            <template v-else>
                <b>★ 第 {{ rounds.length }} 轮 · {{ feedback }}</b>
                <p>{{ project.prompt }}</p>
                <ObservationBars
                    v-if="hasCounts(project)"
                    :labels="project.options"
                    :round="round"
                    :previous="rounds.at(-2)"
                />
                <p>{{ project.questions[0][1] }}</p>
                <small v-if="round.result === 2"
                    >两边很接近也是发现。再试一轮，结果还一样吗？</small
                >
                <small v-if="round.result === 3">没看清也可以记录。试试换一个观察位置。</small>
                <button v-for="q in related" :key="q.id" @click="emit('question', q)"
                    >{{ q.title }} ↗</button
                >
            </template>
        </div>
    </div>

    <!-- 每轮独立记录，允许重新设计 -->
    <footer>
        <div class="progress-steps">
            <span
                v-for="(step, i) in steps"
                :key="step"
                :aria-current="i === round.step ? 'step' : undefined"
                :class="{ lit: i <= round.step }"
                >{{ step }}</span
            >
        </div>
        <button v-if="round.step && round.step < 3" @click="taskAction.back">上一步</button>
        <button v-if="round.step === 3" @click="taskAction.again">再改一次</button>
        <button class="sunny" :disabled="!ready" @click="taskAction.advance"
            >{{ actions[round.step] }} →</button
        >
    </footer>
</template>

<script setup>
    import { ref, computed, onBeforeUnmount, defineAsyncComponent } from 'vue';

    import ModelStage from './ModelStage.vue';
    import ObservationBars from './ObservationBars.vue';

    import { projectQuestions } from '@/config/maker/catalog';
    import {
        newRound,
        hasCounts,
        countLimit,
        readRounds,
        saveRounds,
        compareCounts
    } from '@/services/learning/makerLog';

    const props = defineProps({ project: { type: Object, required: true } });
    const steps = ['猜想', '动手', '观察', '发现'];
    const actions = ['开始动手', '记结果', '收进笔记', '下一项'];
    const options = [...props.project.options, '差不多', '还没想好'];
    const observations = [...props.project.options, '差不多', '看不清'];
    const TrialStage = defineAsyncComponent(() => import('./TrialStage.vue'));
    const group = props.project.group;
    const related = projectQuestions(props.project);
    const remaining = ref(null);
    let timer;
    const stage = ref(null);
    const panel = ref(null);
    const rounds = ref(readRounds(props.project));

    const emit = defineEmits(['done', 'stop', 'next', 'question', 'temporary', 'star', 'advance']);

    const round = computed(() => rounds.value.at(-1));
    const sketch = computed(() => stage.value?.sketch);

    const nextStep = computed(() =>
        props.project.steps.findIndex((_, i) => !(round.value.checks & (2 ** i)))
    );
    const feedback = computed(() => {
        const r = round.value;
        if (r.result === 3) return observations[r.result];
        if (hasCounts(props.project))
            return props.project.options.map((label, i) => label + ' ' + r.counts[i]).join('，');
        return '我选了「' + observations[r.result] + '」';
    });
    const ready = computed(() => {
        const r = round.value;
        return [r.guess >= 0, r.checks === 7, r.result >= 0, true][r.step];
    });
    const reading = computed(() => {
        const r = round.value;
        const intro = [
            stage.value?.reading,
            props.project.supply,
            group.safety,
            props.project.prompt,
            options.join('，')
        ]
            .filter(Boolean)
            .join('。');
        const index = nextStep.value;
        let doIt = '完成啦，请记录观察结果。' + group.demo;
        if (index !== -1) {
            const reminder = index === 0 ? group.safety : '';
            doIt =
                reminder +
                '第' +
                (index + 1) +
                '步。' +
                props.project.steps[index] +
                '。完成后点一下这一步。';
        }
        return [
            intro,
            doIt,
            '请记录真实观察结果。' + props.project.prompt,
            feedback.value + '。' + props.project.questions[0][1]
        ][r.step];
    });

    onBeforeUnmount(() => timerAction.reset());

    // 倒计时仅由孩子主动启动，按实际经过时间更新，离开动手步骤时释放。
    const timerAction = {
        reset() {
            clearTimeout(timer);
            remaining.value = null;
        },

        toggle() {
            if (remaining.value > 0) return timerAction.reset();
            const deadline = performance.now() + props.project.seconds * 1000;
            const tick = () => {
                const left = deadline - performance.now();
                remaining.value = Math.max(0, Math.ceil(left / 1000));
                if (left > 0) timer = setTimeout(tick, left - (remaining.value - 1) * 1000);
            };
            tick();
        }
    };

    const taskAction = {
        save() {
            emit('stop');
            if (!saveRounds(props.project.id, rounds.value)) emit('temporary');
        },

        guess(i) {
            round.value.guess = i;
            taskAction.save();
        },

        revise(text) {
            round.value.change = text;
            taskAction.save();
        },

        check(i) {
            round.value.checks ^= 2 ** i;
            taskAction.save();
        },

        count(i, delta) {
            const r = round.value;
            r.counts[i] = (r.counts[i] ?? 0) + delta;
            taskAction.observe(compareCounts(r.counts));
        },

        zero() {
            const r = round.value;
            r.counts = r.counts.map((v) => v ?? 0);
            taskAction.observe(compareCounts(r.counts));
        },

        observe(i) {
            round.value.result = i;
            taskAction.save();
        },

        back() {
            timerAction.reset();
            round.value.step--;
            panel.value.scrollTop = 0;
            taskAction.save();
        },

        advance() {
            const r = round.value;
            if (r.finished) return emit('next');
            if (!ready.value) return;
            timerAction.reset();
            r.step++;
            r.finished = r.step === 3;
            panel.value.scrollTop = 0;
            taskAction.save();
            if (r.finished) emit('done');
        },

        again() {
            rounds.value.push(newRound());
            panel.value.scrollTop = 0;
            taskAction.save();
        }
    };

    defineExpose({ reading, rounds, sketch });
</script>

<style scoped lang="scss">
    .work {
        display: grid;
        grid-template: minmax(0, 1fr) / minmax(0, 1fr) minmax(275px, 37%);
        gap: var(--gap);
        min-height: 0;
        flex: 1;
        .instruction {
            min-height: 0;
            display: flex;
            flex-direction: column;
            gap: clamp(8px, 1.45vh, 16px);
            overflow: auto;
            background: var(--paper);
            border-radius: 15px;
            padding: clamp(12px, 1.45vw, 22px);
            justify-content: safe center;
            scrollbar-width: thin;
            b {
                color: var(--accent);
                font-size: clamp(17px, 1.38vw, 22px);
            }
            p {
                font-weight: 600;
                line-height: 1.6;
                font-size: clamp(15px, 1.2vw, 20px);
                margin: 0;
            }
            .query {
                padding-top: 10px;
                border-top: 1px dashed var(--edge);
            }
            small {
                line-height: 1.5;
                font-weight: 600;
                font-size: 14px;
                color: #734621;
            }
            button {
                font-size: 15px;
                flex-shrink: 0;
                padding: 7px 9px;
            }
            .compare {
                display: grid;
                grid-template-columns: repeat(2, 1fr);
                gap: 8px;
                span {
                    border-radius: 8px;
                    padding: 6px;
                    text-align: center;
                    color: var(--accent);
                    background: var(--tint);
                    font-weight: 700;
                    font-size: 14px;
                }
            }
            .timer {
                font-variant-numeric: tabular-nums;
                background: var(--tint);
                color: var(--accent);
                &[aria-pressed='true'] {
                    background: var(--accent);
                    color: white;
                }
            }
            button.step {
                &[aria-current='step'] {
                    background: white;
                    color: var(--ink);
                    outline: 2px solid var(--accent);
                    outline-offset: -2px;
                    strong {
                        color: white;
                        background: var(--accent);
                    }
                }
                &[aria-pressed='true'] {
                    background: #dcf3e4;
                    border-color: #a7d7bc;
                    color: #1b6046;
                    strong {
                        background: #1a7951;
                        color: white;
                    }
                }
                display: flex;
                text-align: left;
                gap: 10px;
                align-items: center;
                line-height: 1.45;
                strong {
                    background: var(--tint);
                    color: var(--accent);
                    border-radius: 50%;
                    width: 26px;
                    line-height: 26px;
                    text-align: center;
                    flex-shrink: 0;
                }
            }
            .answers {
                display: grid;
                grid-template-columns: repeat(2, minmax(0, 1fr));
                gap: 7px;
            }
            .counter {
                display: flex;
                align-items: center;
                gap: 6px;
                strong {
                    flex: 1;
                }
                output {
                    min-width: 3ch;
                    text-align: center;
                }
                button {
                    min-width: 39px;
                    font-size: 20px;
                }
            }
            input {
                font: inherit;
                padding: 9px;
                border-radius: 10px;
                border: 1px solid var(--edge);
                color: var(--ink);
                background: white;
                min-width: 0;
            }
        }
    }
    footer {
        display: flex;
        align-items: center;
        gap: 7px;
        .progress-steps {
            display: flex;
            gap: 5px;
            flex: 1;
            max-width: 480px;
            margin-right: auto;
            span {
                flex: 1;
                text-align: center;
                background: #f3f3eb;
                color: #516163;
                font-size: 14px;
                font-weight: 700;
                padding: 8px 0;
                border-radius: 8px;
            }
            .lit {
                color: white;
                background: var(--accent);
            }
        }
        button {
            font-size: clamp(14px, 1.2vw, 18px);
        }
    }
    @media (max-width: 720px) and (min-height: 521px) {
        .work {
            grid-template: minmax(0, 1fr) auto/minmax(0, 1fr);
            .instruction {
                gap: 6px;
                max-height: min(35dvh, max(122px, 100dvh - 435px));
                padding: 10px;
                p,
                button {
                    font-size: 14px;
                }
                small {
                    font-size: 13px;
                }
                .query {
                    padding-top: 5px;
                }
            }
        }
    }
    @media (max-width: 720px), (max-height: 600px) {
        .work .instruction {
            padding: 9px;
            gap: 6px;
            button {
                font-size: 14px;
                padding: 5px 6px;
            }
            p {
                font-size: 14px;
            }
        }
        footer {
            gap: 5px;
            .progress-steps {
                gap: 2px;
                span {
                    font-size: 12px;
                    padding: 6px 0;
                }
            }
            button {
                font-size: 13px;
                padding: 4px 7px;
            }
        }
    }
    @media (max-width: 380px) {
        footer .progress-steps span {
            &:not([aria-current]) {
                display: none;
            }
            &[aria-current] {
                padding: 8px 5px;
            }
        }
    }
    @media (max-height: 520px) {
        .work {
            grid-template-columns: minmax(0, 1fr) 44%;
        }
    }
</style>
