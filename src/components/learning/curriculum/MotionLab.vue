<template>
    <!-- 左边是钟摆或啮合的轮子，右边保留两次观察 -->
    <div class="motion">
        <p class="mission">{{ instruction }}</p>
        <div class="scene">
            <svg
                v-if="swing"
                viewBox="0 0 410 262"
                role="img"
                aria-label="钟摆从右端出发，往返两次"
            >
                <defs>
                    <radialGradient id="bob" cx="32%" cy="28%" r="70%">
                        <stop stop-color="#fff9c4" />
                        <stop offset=".44" stop-color="#ffbe45" />
                        <stop offset="1" stop-color="#d66b29" />
                    </radialGradient>
                </defs>
                <rect x="54" y="11" width="300" height="25" rx="11" fill="#307177" />
                <path d="M73 20h262" stroke="#6ca4a1" stroke-width="4" stroke-linecap="round" />
                <g transform="translate(205 32)">
                    <path d="M0 0V202" stroke="#518381" stroke-width="2" stroke-dasharray="5 6" />
                    <path
                        :d="
                            'M' +
                            -offset +
                            ' ' +
                            bottom +
                            ' A' +
                            arm +
                            ' ' +
                            arm +
                            ' 0 0 0 ' +
                            offset +
                            ' ' +
                            bottom
                        "
                        fill="none"
                        stroke="#ff9a5b"
                        stroke-width="6"
                        stroke-linecap="round"
                    />
                    <g :transform="'rotate(' + angle + ')'">
                        <path :d="'M0 0V' + arm" stroke="#254c5d" stroke-width="5" />
                        <circle
                            :cy="arm"
                            r="21"
                            fill="url(#bob)"
                            stroke="#873d29"
                            stroke-width="2"
                        />
                        <g :transform="'translate(0 ' + arm + ')'" fill="#5b3630">
                            <circle v-for="x in [-7, 7]" :key="x" :cx="x" cy="-2" r="2.5" />
                            <path d="M-4 4Q0 9 4 4" fill="none" stroke="#5b3630" stroke-width="2" />
                        </g>
                    </g>
                    <circle r="7" fill="#fff4bd" stroke="#1d4957" stroke-width="3" />
                </g>
                <g
                    v-for="cm in lengths"
                    :key="cm"
                    :transform="'translate(86 ' + (32 + cm * 3) + ')'"
                    :opacity="cm === a ? 1 : 0.55"
                >
                    <path d="M0 0H25" stroke="#21546a" stroke-width="3" />
                    <text x="-38" y="6">{{ cm }} cm</text>
                </g>
                <text x="330" y="76">{{ b === 1 ? '轻球' : '重球' }}</text>
                <text x="330" y="108">{{ (seconds * progress).toFixed(2) }} 秒</text>
                <text x="330" y="140">{{ Math.floor(progress * 2) }} / 2 趟</text>
            </svg>
            <svg v-else viewBox="0 0 410 262" role="img" aria-label="蓝色主动轮带动橙色齿轮">
                <g :transform="'translate(205 134) scale(' + scale + ')'">
                    <g
                        v-for="(wheel, i) in wheels"
                        :key="i"
                        :transform="'translate(' + wheel.x + ' 0)'"
                    >
                        <g :transform="'rotate(' + wheel.angle + ')'">
                            <polygon
                                :points="wheel.outline"
                                :fill="i ? '#ffb641' : '#4ab3d6'"
                                :stroke="i ? '#ae581e' : '#195885'"
                                stroke-width=".85"
                            />
                            <circle :r="wheel.r - 6" :fill="i ? '#ffdc7f' : '#8adeef'" />
                            <circle
                                v-for="hole in 5"
                                :key="hole"
                                :transform="'rotate(' + hole * 72 + ')'"
                                :cy="wheel.r * 0.51"
                                :r="wheel.r * 0.125"
                                :fill="i ? '#e48634' : '#258fb6'"
                            />
                            <path
                                :transform="
                                    'translate(0 ' +
                                    -wheel.r * 0.57 +
                                    ') scale(' +
                                    wheel.r / 48 +
                                    ')'
                                "
                                d="M0 -10L3 -3L10 -2L5 3L6 10L0 6L-6 10L-5 3L-10 -2L-3 -3Z"
                                fill="white"
                                stroke="#775049"
                                stroke-width="1"
                            />
                        </g>
                        <circle :r="wheel.r * 0.23" fill="#24465d" />
                        <circle :r="wheel.r * 0.13" fill="#e7f5fb" />
                    </g>
                </g>
                <text x="98" y="23">蓝轮 · {{ a }} 齿</text>
                <text x="312" y="23">橙轮 · {{ b }} 齿</text>
                <text x="98" y="252">
                    {{ n > 0 ? '顺' : '逆' }}转 {{ (Math.abs(n) * progress).toFixed(2) }} 圈
                </text>
                <text x="312" y="252">
                    {{ n > 0 ? '逆' : '顺' }}转 {{ (Math.abs(output) * progress).toFixed(2) }} 圈
                </text>
            </svg>

            <div class="log">
                <strong>{{ swing ? '钟摆 · 往返一次是 1 趟' : '齿轮 · 盯住白星' }}</strong>
                <p
                    v-for="(sample, i) in unit.trials"
                    :key="i"
                    :class="{ active: i === notes.length }"
                >
                    {{ i + 1 }} · {{ trialLabel(unit.kind, sample) }}
                    <b v-if="notes[i]">{{ trialResult(unit.kind, sample) }}</b>
                </p>
                <small>{{ swing ? '小角度模型 · 忽略阻力' : '外啮合模型 · 忽略摩擦' }}</small>
            </div>
        </div>

        <!-- 预测不计错，必须按条件观察后才能选择结论 -->
        <div class="controls" v-if="testing">
            <div class="settings">
                <select
                    :aria-label="swing ? '摆长' : '蓝轮齿数'"
                    :value="a"
                    @change="motionAction.change(0, $event)"
                >
                    <option v-for="v in swing ? lengths : teeth" :key="v" :value="v">{{
                        swing ? v + ' 厘米' : '蓝 ' + v + ' 齿'
                    }}</option>
                </select>
                <select
                    :aria-label="swing ? '小球轻重' : '橙轮齿数'"
                    :value="b"
                    @change="motionAction.change(1, $event)"
                >
                    <option v-for="v in swing ? [1, 2] : teeth" :key="v" :value="v">{{
                        motionAction.second(v)
                    }}</option>
                </select>
                <select
                    v-if="!swing"
                    aria-label="蓝轮转动"
                    :value="n"
                    @change="motionAction.change(2, $event)"
                >
                    <option v-for="v in [-1, 1, 2, 3]" :key="v" :value="v"
                        >{{ v > 0 ? '顺' : '逆' }}转 {{ Math.abs(v) }} 圈</option
                    >
                </select>
                <button @click="play(seconds)" class="sunny">{{ playLabel }}</button>
            </div>
            <div class="timeline">
                <button @click="seek()">归零</button>
                <input
                    aria-label="观察进度"
                    type="range"
                    min="0"
                    max="1"
                    step="0.005"
                    :value="progress"
                    @input="seek(Number($event.target.value))"
                />
                <button v-if="!free" @click="motionAction.demo">{{
                    challenge ? '提示' : '示范'
                }}</button>
                <button v-if="!free" :disabled="!ready" @click="motionAction.note" class="sunny"
                    >记录</button
                >
                <button v-else @click="motionAction.back">回结论</button>
            </div>
        </div>
        <div v-else-if="!solved" class="choices">
            <button
                v-for="choice in options"
                :key="choice"
                :class="{ miss: wrong === choice }"
                @click="motionAction.choose(choice)"
                >{{ choice }}</button
            >
        </div>
        <div v-else class="choices">
            <button @click="free = true">自由实验</button>
            <button class="sunny" @click="emit('solve')">记下发现 ›</button>
        </div>
        <small aria-live="polite">{{ feedback }}</small>
    </div>
</template>
<script setup>
    import { ref, computed } from 'vue';

    import { shuffled } from '@/utils/games/session';
    import { useMotionPreview } from '@/hooks/useMotionPreview';
    import {
        period,
        gearTurns,
        trialLabel,
        gearOutline,
        trialResult
    } from '@/utils/learning/hobbies';

    const props = defineProps({ unit: { type: Object, required: true }, challenge: Boolean });
    const lengths = [16, 25, 36, 64];
    const teeth = [12, 18, 24, 36];
    const { unit } = props;
    const swing = unit.kind === 'swing';
    const options = shuffled(unit.choices);
    const challengeStart = swing ? [36, 2] : [24, 24, 1];
    const settings = ref(props.challenge ? challengeStart : [...unit.trials[0]]);
    const guess = ref('');
    const notes = ref([]);
    const wrong = ref('');
    const solved = ref(false);
    const free = ref(false);
    const { progress, playing, seek, play } = useMotionPreview();
    const emit = defineEmits(['assist', 'edit', 'solve']);
    const a = computed(() => settings.value[0]);
    const b = computed(() => settings.value[1]);
    const n = computed(() => settings.value[2]);
    const arm = computed(() => a.value * 3);
    const offset = computed(() => arm.value * Math.sin(Math.PI / 15));
    const bottom = computed(() => arm.value * Math.cos(Math.PI / 15));
    const angle = computed(() => -12 * Math.cos(4 * Math.PI * progress.value));
    const output = computed(() => gearTurns(settings.value));
    const scale = computed(() =>
        Math.min(84 / (2 * Math.max(a.value, b.value) + 3), 192 / (2 * (a.value + b.value) + 3))
    );
    const outlines = computed(() => [gearOutline(a.value), gearOutline(b.value)]);
    const wheels = computed(() => [
        {
            x: -2 * b.value,
            r: 2 * a.value,
            angle: 360 * n.value * progress.value,
            outline: outlines.value[0]
        },
        {
            x: 2 * a.value,
            r: 2 * b.value,
            angle: 180 / b.value + 360 * output.value * progress.value,
            outline: outlines.value[1]
        }
    ]);
    const seconds = computed(() => (swing ? period(a.value) * 2 : Math.abs(n.value) * 2.6));
    const stage = computed(() => unit.trials[notes.value.length]);
    const testing = computed(() => free.value || (!!guess.value && !!stage.value));
    const matches = computed(() => stage.value?.every((v, i) => v === settings.value[i]));
    const ready = computed(() => matches.value && progress.value === 1);
    const playLabel = computed(() => {
        if (playing.value) return '暂停';
        if (progress.value === 1) return '重播';
        return progress.value ? '继续' : '启动';
    });
    const instruction = computed(() => {
        if (free.value) return '自由实验 · 只改变一个条件，再观察一次。';
        if (solved.value) return unit.reason;
        if (testing.value) return unit.guide;
        return (guess.value ? '再判断 · ' : '先猜猜 · ') + unit.question;
    });
    const feedback = computed(() => {
        if (free.value) {
            if (progress.value === 1) return trialResult(unit.kind, settings.value);
            return '换条件，点启动，试着预测结果。';
        }
        if (solved.value)
            return guess.value === unit.choices[0]
                ? '猜对了，实验也支持你的想法。'
                : '你根据观察修正了猜想！';
        if (!guess.value) return '选一个猜想，接下来亲手验证。';
        if (wrong.value) return '再比一比两条记录，哪一项发生了变化？';
        if (!testing.value) return '根据两次记录，选择结论。';
        if (ready.value) return trialResult(unit.kind, settings.value) + ' · 可以记录啦';
        if (progress.value === 1)
            return (
                '这次是 ' +
                trialResult(unit.kind, settings.value) +
                '，再调到第 ' +
                (notes.value.length + 1) +
                ' 组。'
            );
        if (!matches.value)
            return (
                '先调到第 ' +
                (notes.value.length + 1) +
                ' 组，' +
                trialLabel(unit.kind, stage.value) +
                '。'
            );
        return '点启动，或拖动进度条到终点。';
    });
    const speech = computed(() => {
        const prompts = [instruction.value];
        if (!guess.value || (!testing.value && !solved.value)) prompts.push(options.join('，'));
        if (testing.value && !free.value) prompts.push(trialLabel(unit.kind, stage.value));
        if (guess.value && !testing.value) prompts.push(...notes.value);
        prompts.push(feedback.value);
        return prompts.join('。');
    });
    const motionAction = {
        second(v) {
            if (!swing) return '橙 ' + v + ' 齿';
            return v === 1 ? '轻球' : '重球';
        },
        change(index, event) {
            seek();
            settings.value[index] = Number(event.target.value);
        },
        demo() {
            emit('assist');
            settings.value = [...stage.value];
            seek();
            play(seconds.value);
        },
        back() {
            seek(1);
            free.value = false;
            settings.value = [...unit.trials.at(-1)];
        },
        note() {
            if (!ready.value) return;
            notes.value.push(
                trialLabel(unit.kind, settings.value) +
                    ' → ' +
                    trialResult(unit.kind, settings.value)
            );
            emit('edit', { evidence: ['我猜 · ' + guess.value, ...notes.value] });
            if (stage.value) seek();
        },
        choose(choice) {
            if (!guess.value) {
                guess.value = choice;
                return;
            }
            if (choice !== unit.choices[0]) {
                wrong.value = choice;
                emit('assist');
                return;
            }
            wrong.value = '';
            solved.value = true;
            emit('edit', {
                evidence: ['我猜 · ' + guess.value, ...notes.value, '结论 · ' + choice]
            });
        }
    };
    defineExpose({ speech });
</script>
<style scoped lang="scss">
    .motion.motion {
        display: grid;
        height: 100%;
        min-height: 0;
        text-align: center;
        grid-template: auto minmax(0, 1fr) auto auto / minmax(0, 1fr);
        gap: clamp(5px, 1.6cqh, 15px);
        p {
            margin: 0;
        }
        .mission {
            font: 700 clamp(16px, 2.4cqw, 24px)/1.3 sans-serif;
        }
        small {
            font-size: clamp(14px, 2cqw, 18px);
            color: #375863;
        }
        .scene {
            background: linear-gradient(150deg, #dbf4f5, #ffefd0);
            border-radius: 22px;
            display: grid;
            grid-template: minmax(0, 1fr) / minmax(0, 1fr) 33%;
            min-height: 0;
            padding: 1.2cqw;
            gap: 1cqw;
            svg {
                height: 100%;
                width: 100%;
                min-height: 0;
                text {
                    fill: #21465d;
                    font: 700 17px sans-serif;
                    text-anchor: middle;
                }
            }
            .log {
                display: grid;
                align-content: center;
                gap: 1cqh;
                font: 700 clamp(14px, 2cqw, 19px)/1.4 sans-serif;
                p {
                    padding: 10px;
                    background: #fffaf1;
                    border-radius: 14px;
                    border: 2px solid transparent;
                    &.active {
                        border-color: #d48627;
                        background: white;
                    }
                    b {
                        color: #116451;
                        display: block;
                    }
                }
                small {
                    font-size: 0.85em;
                }
            }
        }
        .controls {
            display: grid;
            grid-template-columns: minmax(0, 1fr);
            gap: 1.6cqh;
        }
        .choices,
        .settings,
        .timeline {
            display: flex;
            gap: 1.2cqw;
            justify-content: center;
            align-items: center;
        }
        .choices button {
            flex: 1;
            align-self: stretch;
            &.miss {
                background: #ffd7c7;
            }
        }
        .settings select,
        .timeline input {
            min-width: 0;
            flex: 1;
            accent-color: #107568;
        }
        button,
        select {
            font-size: clamp(14px, 2.3cqw, 20px);
        }
        button {
            padding: 5px 10px;
        }
        @container (max-width:610px) and (min-height:355px) {
            .scene {
                grid-template: minmax(0, 1fr) auto / minmax(0, 1fr);
                .log {
                    grid-template-columns: repeat(2, 1fr);
                    gap: 3px;
                    strong,
                    small {
                        display: none;
                    }
                    p {
                        padding: 4px;
                        font-size: 12px;
                    }
                }
            }
        }
        @container (max-width:430px) {
            .settings:has(select:nth-of-type(3)) {
                display: grid;
                grid-template-columns: repeat(2, minmax(0, 1fr));
            }
            .settings select {
                width: 100%;
                font-size: 12px;
            }
            .timeline button,
            .settings button {
                font-size: 12px;
                padding-inline: 7px;
            }
            .timeline input {
                width: 0;
            }
            .mission {
                font-size: 14px;
            }
            button,
            select {
                font-size: 12px;
                min-height: 32px;
            }
            button {
                padding: 4px 6px;
            }
            small {
                font-size: 12px;
            }
        }
        @container (max-height:355px) {
            .mission,
            small {
                font-size: 12px;
            }
            .scene {
                padding: 3px;
                grid-template-columns: minmax(0, 1fr) 42%;
                .log {
                    strong,
                    small {
                        display: none;
                    }
                    p {
                        font-size: 11px;
                        padding: 2px;
                        line-height: 1.14;
                    }
                }
            }
            button,
            select {
                min-height: 25px;
                font-size: 12px;
                padding-block: 3px;
            }
            .controls {
                gap: 4px;
            }
        }
        @container (max-width:390px) and (min-height:280px) and (max-height:355px) {
            .scene {
                grid-template: minmax(0, 1fr) auto / minmax(0, 1fr);
                .log {
                    grid-template-columns: repeat(2, minmax(0, 1fr));
                    gap: 3px;
                }
            }
        }
    }
</style>
