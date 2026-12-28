<template>
    <!-- 一次比较只改变目标变量，允许自由试验后再回到任务 -->
    <section class="water-lab">
        <p class="guide">{{ testing ? prompt : unit.guide }}</p>
        <figure>
            <svg viewBox="0 0 480 198" role="img" :aria-label="readout">
                <rect width="480" height="198" fill="#d5f4fe" rx="20" />
                <circle cx="421" cy="38" r="23" fill="#ffd568" />
                <path d="M0 140Q90 80 205 133T480 112V198H0Z" fill="#9ddab1" />
                <path d="M0 166Q86 115 251 167T480 141V198H0Z" fill="#6cc89b" />
                <path
                    d="M0 32H188V59"
                    fill="none"
                    stroke="#407791"
                    stroke-width="21"
                    stroke-linejoin="round"
                />
                <path
                    d="M0 29H188V59"
                    fill="none"
                    stroke="#9ad8e8"
                    stroke-width="10"
                    stroke-linejoin="round"
                />
                <rect x="60" y="5" width="44" height="10" fill="#d65e44" rx="4" />
                <rect x="77" y="12" width="10" height="12" fill="#d65e44" />
                <rect x="131" y="61" width="181" height="113" fill="#fff" opacity=".72" rx="6" />
                <path
                    v-if="settings.inlet && flowing"
                    :d="'M188 59V' + surface"
                    stroke="#259ddd"
                    :stroke-width="settings.inlet * 4"
                />
                <rect
                    x="131"
                    :y="surface"
                    width="181"
                    :height="170 - surface"
                    rx="3"
                    fill="#4cb6ec"
                />
                <path
                    d="M130 60V171H313V60"
                    stroke-width="6"
                    stroke="#376481"
                    stroke-linejoin="round"
                    fill="none"
                />
                <g v-for="i in capacity" :key="i">
                    <path
                        :d="'M134 ' + (170 - i * 9) + 'h' + (i % 3 ? 9 : 22)"
                        stroke="#295676"
                        stroke-width="2"
                    />
                    <text v-if="i % 3 === 0" x="102" :y="176 - i * 9">{{ i }}</text>
                </g>
                <path
                    v-if="result.overflow"
                    d="M311 64Q335 60 330 128T354 184"
                    fill="none"
                    stroke="#2196d3"
                    stroke-width="6"
                    stroke-dasharray="9 6"
                />
                <path
                    d="M312 164H368V116H397"
                    stroke="#44637b"
                    stroke-width="14"
                    fill="none"
                    stroke-linejoin="round"
                />
                <path
                    v-if="result.used && flowing && (result.level || settings.inlet)"
                    d="M397 116q20 1 20 27"
                    stroke="#1581c8"
                    stroke-width="6"
                    fill="none"
                    stroke-dasharray="5 3"
                />
                <g
                    :transform="
                        'translate(436 169) scale(' +
                        (0.65 + Math.min(result.used, 10) * 0.04) +
                        ')'
                    "
                >
                    <path d="M0 0V-66" stroke="#2e844c" stroke-width="7" />
                    <path
                        d="M0 -18Q-34 -16 -25 -41Q-10 -41 0 -18M0 -37Q12 -65 30 -53Q28 -33 0 -37"
                        fill="#17805b"
                    />
                    <g transform="translate(0 -72)">
                        <ellipse
                            v-for="i in 6"
                            :key="i"
                            :transform="'rotate(' + i * 60 + ')'"
                            cy="-13"
                            rx="9"
                            ry="14"
                            fill="#ff8875"
                        />
                        <circle r="11" fill="#ffdb55" />
                    </g>
                    <path d="M-26 -9H26L17 20H-17Z" fill="#c96547" />
                </g>
                <text x="221" y="128" text-anchor="middle" class="value">
                    {{ Math.round(result.level * 10) / 10 }} 格
                </text>
                <text x="325" y="32">{{ time ? '第 ' + Math.ceil(time) + ' 拍' : '准备' }}</text>
                <text x="14" y="67">进 {{ settings.inlet }} 格</text>
            </svg>
            <div class="meter">
                <div
                    ><b>水位</b><meter :value="result.level" min="0" :max="capacity" /><span
                        >{{ Math.round(result.level * 10) / 10 }} / 12 格</span
                    ></div
                >
                <p v-if="testing">{{ meterTip }}</p>
                <p v-else-if="guess">把两次记录放在一起看，哪里变了？</p>
                <p v-else>蓝色是桶里的水，每条短线相隔一格。</p>
            </div>
            <figcaption>
                <span v-if="notes.length && !free" class="log">
                    <span v-for="(entry, i) in notes" :key="i"
                        >第 {{ i + 1 }} 次 · {{ entry.summary }}</span
                    >
                </span>
                <span v-if="testing || !guess">{{ readout }}</span>
            </figcaption>
        </figure>

        <!-- 预测不计分。必须先完成两次实测，才可提交结论 -->
        <template v-if="testing">
            <div class="sliders">
                <label v-for="field in fields" :key="field.key">
                    {{ field.label }}
                    <select
                        v-model.number="settings[field.key]"
                        :aria-label="field.label"
                        @change="seek()"
                    >
                        <option v-for="n in field.options" :key="n" :value="n">{{ n }}</option>
                    </select>
                </label>
            </div>
            <div class="tools">
                <button v-if="!free" @click="flowAction.example">按目标设置</button>
                <button v-else @click="flowAction.returnToTask">回到结论</button>
                <button @click="play(settings.beats * 0.85)">{{ actionLabel }}</button>
                <input
                    type="range"
                    min="0"
                    max="1"
                    step="0.01"
                    :value="progress"
                    aria-label="实验进度"
                    @input="seek(+$event.target.value)"
                />
                <button class="sunny" v-if="!free" :disabled="!ready" @click="flowAction.record"
                    >记录 {{ notes.length + 1 }}/2</button
                >
            </div>
        </template>
        <template v-else>
            <p role="status">{{ status }}</p>
            <div class="choices" v-if="!solved">
                <button
                    v-for="choice in options"
                    :key="choice"
                    @click="flowAction.choose(choice)"
                    >{{ choice }}</button
                >
            </div>
            <div class="choices" v-else>
                <button @click="free = true">自由试验</button>
                <button class="sunny" @click="emit('solve')">记下发现 ›</button>
            </div>
        </template>
    </section>
</template>

<script setup>
    import { ref, computed, reactive } from 'vue';

    import { shuffled } from '@/utils/games/session';
    import { useMotionPreview } from '@/hooks/useMotionPreview';
    import { matchesTrial } from '@/utils/learning/evidence';
    import { capacity, trialNote, waterLevel, describeFlow } from '@/utils/learning/reservoir';

    const props = defineProps({ unit: { type: Object, required: true }, challenge: Boolean });
    const fields = [
        { key: 'start', label: '原有', options: Array.from({ length: capacity + 1 }, (_, i) => i) },
        { key: 'inlet', label: '进水', options: [0, 1, 2, 3, 4] },
        { key: 'outlet', label: '浇花', options: [0, 1, 2, 3, 4] },
        { key: 'beats', label: '拍数', options: [1, 2, 3, 4, 5, 6] }
    ];
    const settings = reactive({ ...props.unit.trials[0] });
    const { unit } = props;
    const options = shuffled(unit.choices);
    const guess = ref('');
    const notes = ref([]);
    const free = ref(false);
    const wrong = ref(false);
    const solved = ref(false);
    const { playing, progress, play, seek } = useMotionPreview();
    const emit = defineEmits(['edit', 'assist', 'solve']);
    const goal = computed(() => unit.trials[notes.value.length]);
    const testing = computed(() => free.value || (guess.value && !!goal.value));
    const time = computed(() => progress.value * settings.beats);
    const result = computed(() => waterLevel(settings, time.value));
    const surface = computed(() => 170 - result.value.level * 9);
    const flowing = computed(() => progress.value > 0 && progress.value < 1);
    const readout = computed(() => {
        const { used, overflow } = result.value;
        return (
            '浇花 ' +
            Math.round(used * 10) / 10 +
            ' 格　溢出 ' +
            Math.round(overflow * 10) / 10 +
            ' 格　桶满 12 格'
        );
    });
    const meterTip = computed(() => {
        if (playing.value) return '观察水面和花盆的变化。';
        if (progress.value === 1) return '看看水桶、花盆和溢出的水各有多少。';
        return '点启动或拖动进度条，看到最后一拍。';
    });
    const ready = computed(
        () => goal.value && matchesTrial(goal.value, settings) && progress.value === 1
    );
    const actionLabel = computed(() => {
        if (playing.value) return '暂停';
        if (progress.value === 1) return '重播';
        return progress.value ? '继续' : '启动';
    });
    const prompt = computed(() => {
        if (free.value) return '自由试验 · 换一种设置，留意水流和水位。';
        if (progress.value === 1 && !ready.value) return '再调一调 · ' + describeFlow(goal.value);
        return '目标 ' + (notes.value.length + 1) + ' · ' + describeFlow(goal.value);
    });
    const status = computed(() => {
        if (!guess.value) return '先猜猜 · ' + unit.question;
        if (solved.value) return unit.reason;
        if (wrong.value) return '对照两次水位再试试 · ' + unit.question;
        return '再判断 · ' + unit.question;
    });
    const speech = computed(() => {
        if (testing.value) return prompt.value + '。' + readout.value;
        return [unit.guide, ...notes.value.map((row) => row.full), status.value].join('。');
    });

    const flowAction = {
        choose(choice) {
            if (!guess.value) {
                guess.value = choice;
                if (props.challenge)
                    Object.assign(settings, { start: 0, inlet: 0, outlet: 0, beats: 1 });
                return;
            }
            if (choice !== unit.choices[0]) {
                wrong.value = true;
                emit('assist');
                return;
            }
            solved.value = true;
            emit('edit', {
                evidence: [
                    '我猜 · ' + guess.value,
                    ...notes.value.map((row) => row.full),
                    '结论 · ' + choice
                ]
            });
        },
        example() {
            if (props.challenge) emit('assist');
            Object.assign(settings, goal.value);
            seek();
        },
        record() {
            if (!ready.value) return;
            const { level, used, overflow } = result.value;
            const summary = '余 ' + level + '，浇花 ' + used + '，溢出 ' + overflow + ' 格';
            notes.value.push({ full: trialNote(settings), summary });
            if (goal.value) seek();
        },
        returnToTask() {
            free.value = false;
            Object.assign(settings, unit.trials.at(-1));
            seek(1);
        }
    };
    defineExpose({ speech });
</script>

<style scoped lang="scss">
    .water-lab {
        display: grid;
        height: 100%;
        grid-template: auto minmax(0, 1fr) auto auto/minmax(0, 1fr);
        text-align: center;
        gap: clamp(4px, 1.6cqh, 14px);
        font-size: clamp(14px, 2.45cqw, 21px);
        p,
        figure {
            margin: 0;
        }
        figure {
            background: #e4f7fc;
            border-radius: 18px;
            padding: 7px;
            display: grid;
            grid-template-rows: minmax(0, 1fr) auto;
            svg {
                width: 100%;
                height: 100%;
                min-height: 0;
            }
            text {
                fill: #1e4a65;
                font: 700 16px sans-serif;
            }
            .value {
                font-size: 25px;
            }
            .meter {
                display: none;
            }
            @container (max-aspect-ratio: 4/5) and (min-height:430px) {
                grid-template-rows: minmax(0, 1fr) auto auto;
                gap: 10px;
                .meter {
                    display: grid;
                    gap: 9px;
                    align-self: center;
                    color: #235d78;
                    padding: 10px 6px;
                    font-size: 14px;
                    background: #ffffffab;
                    border-radius: 14px;
                    div {
                        display: flex;
                        align-items: center;
                        justify-content: space-around;
                        gap: 6px;
                    }
                    meter {
                        flex: 1;
                        height: 21px;
                        min-width: 0;
                    }
                }
            }
            figcaption {
                display: grid;
                gap: 2px;
                .log {
                    display: flex;
                    flex-wrap: wrap;
                    justify-content: space-evenly;
                    color: #174e43;
                    background: #ffffffc7;
                    border-radius: 8px;
                }
                font-size: clamp(13px, 2cqw, 18px);
                color: #235d78;
            }
        }
        .choices,
        .tools,
        .sliders,
        label {
            display: flex;
            align-items: center;
            justify-content: center;
            gap: clamp(3px, 1cqw, 10px);
        }
        button,
        select {
            font-size: clamp(13px, 2.1cqw, 18px);
        }
        button {
            padding: 6px 10px;
        }
        select {
            min-width: max(62px, 4.5em);
        }
        input {
            min-width: 30px;
            width: 25%;
            accent-color: #16876e;
        }
        .tools button {
            flex-shrink: 0;
        }
        @container (max-width:540px) {
            label {
                flex-direction: column;
            }
            button {
                padding: 5px 7px;
            }
            .sliders {
                justify-content: space-evenly;
            }
            input {
                width: 19%;
            }
        }
        @container (max-height:330px) {
            font-size: 13px;
            figure {
                padding: 2px;
            }
            button,
            select {
                min-height: 26px;
                padding-block: 3px;
                font-size: 12px;
            }
        }
        @container (max-height: 330px) and (min-width: 400px) {
            .sliders label {
                flex-direction: row;
            }
        }
    }
</style>
