<template>
    <!-- 同一个问题先预测、做实验再判断。预测不计分，模型可以反复操作 -->
    <div class="inquiry">
        <p class="guide">{{ step === 1 ? unit.question : unit.guide }}</p>
        <figure
            ><svg viewBox="0 0 480 210" role="img" :aria-label="result">
                <g v-if="unit.lab === 'shadow'">
                    <path d="M25 181H456" stroke="#8c7762" stroke-width="7" />
                    <path
                        v-if="light"
                        :d="'M40 178L436 12V' + (178 - 18 * height) + 'Z'"
                        fill="#ffe892"
                        stroke="#dfa637"
                        stroke-width="2"
                    />
                    <rect x="436" y="12" width="16" height="166" fill="#fff" stroke="#446771" />
                    <rect
                        v-if="light"
                        x="436"
                        :y="178 - 18 * height"
                        width="16"
                        :height="18 * height"
                        fill="#355369"
                    />
                    <path
                        v-for="i in 9"
                        :key="i"
                        :d="'M436 ' + (196 - 18 * i) + 'h22'"
                        stroke="#87a6b0"
                    />
                    <circle
                        cx="40"
                        cy="178"
                        r="17"
                        stroke="#d3893a"
                        stroke-width="4"
                        :fill="light ? '#ffcf32' : '#b4c6c9'"
                    />
                    <g :style="{ transform: 'translateX(' + distance * 33 + 'px)' }">
                        <path d="M40 176v-19" stroke="#8a532d" stroke-width="8" />
                        <path d="M40 142l-16 22h32Z" fill="#178465" />
                    </g>
                    <text x="34" y="37">树高 2 格</text>
                    <text x="267" y="203">灯到屏 12 格</text>
                </g>
                <g v-else-if="unit.lab === 'balance'">
                    <path d="M240 108l-42 88h84Z" fill="#e19a4b" />
                    <g
                        :style="{
                            transform: 'rotate(' + tilt + 'deg)',
                            transformOrigin: '240px 108px'
                        }"
                        class="motion"
                    >
                        <rect x="21" y="100" width="438" height="16" rx="8" fill="#947353" />
                        <g v-for="side in [-1, 1]" :key="side">
                            <g v-for="i in 3" :key="i">
                                <text :x="235 + side * i * 64" y="140">{{ i }}</text>
                            </g>
                            <rect
                                v-for="i in side === -1 ? a : b"
                                :key="i"
                                :x="218 + side * 64 * (side === -1 ? left : right)"
                                :y="100 - i * 19"
                                rx="4"
                                width="44"
                                height="18"
                                :fill="side === -1 ? '#e9734d' : '#1d9c9c'"
                            />
                        </g>
                    </g>
                    <circle cx="240" cy="108" r="8" fill="#fff6bd" />
                </g>
                <g v-else-if="unit.lab === 'water'">
                    <circle cx="60" cy="44" r="30" fill="#ffc44d" />
                    <path d="M0 167L110 90L198 161L305 113L480 165V210H0Z" fill="#86be74" />
                    <path d="M0 164Q50 148 108 165T240 165T370 165T480 165V210H0Z" fill="#5dbcea" />
                    <g :opacity="phase ? 1 : 0.4" fill="white">
                        <ellipse cx="304" cy="65" rx="95" ry="24" />
                        <circle cx="284" cy="44" r="34" />
                        <circle cx="331" cy="53" r="29" />
                    </g>
                    <g
                        v-if="phase === 0"
                        class="rise"
                        stroke="#2479ad"
                        fill="none"
                        stroke-width="4"
                    >
                        <path
                            v-for="i in 3"
                            :key="i"
                            :transform="'translate(' + i * 30 + ' 0)'"
                            d="M98 150Q83 130 99 105L111 74M98 79L111 74L116 86"
                        />
                    </g>
                    <g v-else-if="phase === 1" fill="#559fcc">
                        <circle
                            v-for="i in 12"
                            :key="i"
                            :cx="246 + (i % 6) * 22"
                            :cy="40 + Math.floor((i - 1) / 6) * 21"
                            r="6"
                            class="drop"
                        />
                    </g>
                    <g v-else stroke="#2679b6" stroke-width="4" class="fall">
                        <path
                            v-for="i in 18"
                            :key="i"
                            :d="
                                'M' +
                                (243 + (i % 9) * 16) +
                                ' ' +
                                (83 + Math.floor((i - 1) / 9) * 36) +
                                'l-6 19'
                            "
                        />
                    </g>
                </g>
                <g v-else-if="unit.lab === 'seed'">
                    <rect v-if="!light" width="480" height="210" rx="20" fill="#394970" />
                    <circle v-if="light" cx="78" cy="44" r="26" fill="#ffc14b" />
                    <path d="M120 138H360L338 204H142Z" :fill="wet ? '#885737' : '#cd9963'" />
                    <ellipse cx="240" cy="143" rx="17" ry="11" fill="#f4ddb1" />
                    <path
                        v-if="wet && phase"
                        d="M240 148Q237 168 250 181M243 166l-18 12"
                        fill="none"
                        stroke="white"
                        stroke-width="5"
                    />
                    <g
                        v-if="wet && phase === 2"
                        :key="String(light)"
                        class="grow"
                        :fill="light ? '#30965d' : '#dace5c'"
                    >
                        <path
                            :d="'M240 135V' + (light ? 76 : 32)"
                            :stroke="light ? '#167954' : '#d6c569'"
                            stroke-width="6"
                        />
                        <g :transform="light ? 'translate(240 78)' : 'translate(240 34) scale(.6)'">
                            <path d="M0 3Q-45 8 -57 -32Q-14 -35 0 3M0 4Q19 -34 55 -26Q39 14 0 4" />
                        </g>
                    </g>
                    <text x="380" y="170" :fill="light ? '#165f58' : 'white'">
                        {{ wet ? '湿润' : '干燥' }}
                    </text>
                </g>
                <g v-else-if="unit.lab === 'earth'">
                    <rect width="480" height="210" rx="20" fill="#213d63" />
                    <circle cx="58" cy="104" r="38" fill="#ffcd48" />
                    <path
                        v-for="i in 3"
                        :key="i"
                        :d="'M116 ' + i * 52 + 'h92l-10 -7m10 7l-10 7'"
                        stroke="#ffe383"
                        stroke-width="3"
                        fill="none"
                    />
                    <circle cx="326" cy="105" r="83" fill="#49b5e8" />
                    <g
                        :style="{
                            transform: 'rotate(' + rotation * 90 + 'deg)',
                            transformOrigin: '326px 105px'
                        }"
                        class="motion"
                        fill="#80d19c"
                    >
                        <path
                            d="M290 61Q346 42 329 94T300 135L265 95Z M360 106L391 87L379 142L352 156Z"
                        />
                    </g>
                    <path d="M326 22A83 83 0 0 1 326 188Z" fill="#11243baf" />
                    <g
                        :style="{
                            transform: 'rotate(' + rotation * 90 + 'deg)',
                            transformOrigin: '326px 105px'
                        }"
                        class="motion"
                    >
                        <rect x="235" y="96" width="18" height="18" fill="#ffe790" />
                        <path d="M231 96L244 83L257 96Z" fill="#ff7646" />
                    </g>
                </g>
                <g v-else>
                    <path d="M32 105H454" stroke="#94b6bd" stroke-dasharray="5 6" />
                    <path
                        :d="wave"
                        fill="none"
                        stroke="#196fb6"
                        stroke-width="6"
                        stroke-linecap="round"
                    />
                    <circle
                        v-if="pulse"
                        cx="240"
                        cy="105"
                        r="12"
                        fill="#f79d36"
                        class="vibrate"
                        :style="{ '--amp': amp * 21 + 'px', '--speed': 1 / freq + 's' }"
                    />
                    <text x="34" y="28">慢放示意</text>
                </g>
            </svg>
            <figcaption>{{ result }}</figcaption></figure
        >
        <div v-if="step === 1" class="controls">
            <template v-if="unit.lab === 'shadow'"
                ><button @click="labAction.light">{{ light ? '关灯' : '开灯' }}</button>
                <label
                    >树距 {{ distance }} 格<input
                        v-model.number="distance"
                        aria-label="树到灯的距离"
                        type="range"
                        min="3"
                        max="11" /></label
            ></template>
            <template v-else-if="unit.lab === 'balance'">
                <button v-for="(n, i) in [a, left, b, right]" :key="i" @click="labAction.adjust(i)"
                    >{{ ['左块', '左距', '右块', '右距'][i] }} {{ n }}</button
                >
            </template>
            <template v-else-if="unit.lab === 'water'"
                ><button
                    v-for="(name, i) in water"
                    :key="name"
                    :aria-pressed="phase === i"
                    @click="labAction.choose(i)"
                    >{{ name }}</button
                ></template
            >
            <template v-else-if="unit.lab === 'seed'"
                ><button @click="labAction.water">{{ wet ? '湿润' : '干燥' }}</button
                ><button @click="labAction.light">{{ light ? '有光' : '无光' }}</button
                ><button @click="labAction.choose((phase + 1) % 3)">换天数 ›</button></template
            >
            <button v-else-if="unit.lab === 'earth'" @click="labAction.rotate"
                >转动四分之一圈</button
            >
            <template v-else
                ><button @click="labAction.adjustSound(true)">频率 {{ freq }} 档</button
                ><button @click="labAction.adjustSound(false)">振幅 {{ amp }} 档</button
                ><button @click="labAction.ring">听一听</button></template
            >
        </div>
        <div v-else-if="step < 3" class="controls"
            ><button
                v-for="choice in options"
                :key="choice"
                :class="{ miss: choice === wrong }"
                @click="labAction.pick(choice)"
                >{{ choice }}</button
            ></div
        >
        <p v-else>{{ unit.reason }}</p>
        <footer
            ><p role="status">{{ status }}</p>
            <template v-if="step === 1">
                <button v-if="!ready" @click="labAction.demo">示范</button>
                <button class="sunny" :disabled="!ready" @click="labAction.take">{{
                    samples.length + 1 === trials.length ? '记录并验证' : '记录'
                }}</button>
            </template>
            <button v-if="step === 2" @click="labAction.reset">再试</button>
            <button v-if="step === 3" class="sunny" @click="emit('solve')">记发现 ›</button>
        </footer>
    </div>
</template>
<script setup>
    import { ref, computed, onBeforeUnmount } from 'vue';

    import { playNote } from '@/services/learning/piano';
    import { matchesTrial, describeTrial, experimentsFor } from '@/utils/learning/evidence';
    import { arrange } from '@/utils/learning/curriculum';

    const props = defineProps({
        unit: { type: Object, required: true },
        grade: Number,
        challenge: Boolean
    });
    const water = ['蒸发', '凝结', '降雨'];
    const day = ['正午', '傍晚', '午夜', '清晨'];
    const frequency = [220, 440, 880];
    const { unit } = props;
    const options = arrange(unit.choices);
    const step = ref(0);
    const guess = ref('');
    const wrong = ref('');
    const trials = experimentsFor(unit.lab, props.grade);
    const samples = ref([]);
    const revealed = ref(
        !props.challenge ||
            trials.length > 1 ||
            unit.lab === 'earth' ||
            unit.lab === 'seed' ||
            unit.lab === 'sound'
    );
    const distance = ref(8);
    const light = ref(true);
    const a = ref(0);
    const b = ref(0);
    const left = ref(1);
    const right = ref(1);
    const phase = ref(0);
    const wet = ref(false);
    const rotation = ref(0);
    const freq = ref(1);
    const amp = ref(1);
    const pulse = ref(false);
    const muted = ref(false);
    let audio;
    const settings = new Map(
        Object.entries({ distance, light, a, left, b, right, phase, wet, rotation, freq, amp })
    );
    const emit = defineEmits(['assist', 'solve', 'edit']);
    const trial = computed(() => trials[samples.value.length]);
    const ready = computed(() => {
        if (!trial.value) return false;
        const state = Object.fromEntries([...settings].map(([k, v]) => [k, v.value]));
        return matchesTrial(trial.value, state);
    });
    const tilt = computed(() => Math.sign(b.value * right.value - a.value * left.value) * 12);
    const height = computed(() => 24 / distance.value);
    const wave = computed(() =>
        Array.from(
            { length: 211 },
            (_, i) =>
                (i ? 'L' : 'M') +
                (30 + i * 2) +
                ' ' +
                (105 -
                    amp.value *
                        21 *
                        Math.sin(((i / 210) * Math.PI * 4 * frequency[freq.value - 1]) / 220))
        ).join('')
    );
    const seedResult = computed(() => {
        if (!wet.value || !phase.value) return '未萌发';
        if (phase.value === 1) return '长出幼根';
        return light.value ? '绿叶展开' : '细长偏黄';
    });
    const result = computed(() => {
        if (step.value === 0) return '先猜一猜 · 猜错也没关系';
        switch (unit.lab) {
            case 'shadow':
                return light.value
                    ? '树距 ' +
                          distance.value +
                          ' 格 · 影高约 ' +
                          Number(height.value.toFixed(2)) +
                          ' 格'
                    : '没有灯光';
            case 'balance': {
                let state = '平衡';
                if (tilt.value > 0) state = '右边低';
                if (tilt.value < 0) state = '左边低';
                if (props.grade < 4) return state + ' · 点数字循环调节';
                return (
                    '左 ' +
                    a.value +
                    ' × ' +
                    left.value +
                    '　' +
                    state +
                    '　右 ' +
                    b.value +
                    ' × ' +
                    right.value
                );
            }
            case 'water':
                return ['液态水变成水蒸气', '水蒸气遇冷凝成小水滴', '较大的水滴从云中落下'][
                    phase.value
                ];
            case 'seed':
                return (
                    ['第 1 天', '第 2 天', '第 7 天'][phase.value] +
                    ' · ' +
                    (light.value ? '有光' : '遮光') +
                    ' · ' +
                    seedResult.value
                );
            case 'earth':
                return (
                    '已转 ' +
                    rotation.value +
                    ' 次 · ' +
                    day[rotation.value % 4] +
                    ' · 每次约 6 小时'
                );
            default:
                return muted.value
                    ? '设备无法发声，请比较波形'
                    : frequency[freq.value - 1] + ' Hz · 振幅 ' + amp.value + ' 档';
        }
    });
    const status = computed(() => {
        if (step.value === 0) return unit.question;
        if (step.value === 1) {
            if (!revealed.value && !ready.value) return unit.guide;
            return (
                samples.value.length +
                1 +
                '/' +
                trials.length +
                ' · ' +
                describeTrial(unit.lab, trial.value) +
                (ready.value ? ' ✓' : '')
            );
        }
        if (step.value === 2) return wrong.value ? '再试试。' + unit.question : unit.question;
        return guess.value === unit.choices[0] ? '预测和结论一致！' : '你根据证据调整了判断！';
    });
    onBeforeUnmount(() => audio?.close().catch(() => {}));
    const labAction = {
        demo() {
            emit('assist');
            revealed.value = true;
            for (const [key, value] of Object.entries(trial.value)) settings.get(key).value = value;
            if (unit.lab === 'sound') labAction.ring();
        },
        reset() {
            step.value = 1;
            samples.value = [];
            wrong.value = '';
        },
        take() {
            if (!ready.value) return;
            if (unit.lab === 'sound') labAction.ring();
            const summary = describeTrial(unit.lab, trial.value) + ' → ' + result.value;
            samples.value.push(summary);
            if (samples.value.length !== trials.length) return;
            emit('edit', { evidence: ['我猜 · ' + guess.value, ...samples.value] });
            step.value = 2;
        },
        light() {
            light.value = !light.value;
        },
        water() {
            wet.value = !wet.value;
        },
        choose(i) {
            phase.value = i;
        },
        rotate() {
            rotation.value = (rotation.value + 1) % 5;
        },
        adjust(i) {
            const field = [a, left, b, right][i];
            field.value = i % 2 ? (field.value % 3) + 1 : (field.value + 1) % 4;
        },
        adjustSound(first) {
            const field = first ? freq : amp;
            field.value = (field.value % 3) + 1;
            labAction.ring();
        },
        ring() {
            pulse.value = true;
            try {
                audio ??= new AudioContext();
                if (audio.state === 'suspended')
                    audio.resume().catch(() => {
                        muted.value = true;
                    });
                playNote(audio, frequency[freq.value - 1], amp.value * 0.04);
            } catch {
                muted.value = true;
            }
        },
        pick(choice) {
            if (!step.value) {
                guess.value = choice;
                step.value = 1;
                return;
            }
            if (choice !== unit.choices[0]) {
                wrong.value = choice;
                emit('assist');
                return;
            }
            step.value = 3;
        }
    };
</script>
<style scoped lang="scss">
    .inquiry {
        height: 100%;
        display: grid;
        grid-template: auto minmax(0, 1fr) auto auto/minmax(0, 1fr);
        gap: var(--gap);
        text-align: center;
        p {
            font-size: clamp(14px, 2.45cqw, 23px);
            line-height: 1.35;
        }
        figure {
            margin: 0;
            background: linear-gradient(#daf4fc, #f7fffc);
            border-radius: 20px;
            display: grid;
            grid-template: minmax(0, 1fr) auto/minmax(0, 1fr);
            padding: 6px;
            gap: 3px;
            svg {
                width: 100%;
                height: 100%;
                font: 700 17px sans-serif;
                fill: #214b5a;
            }
            figcaption {
                font: 700 clamp(13px, 2.7cqw, 22px)/1.4 sans-serif;
                color: var(--accent);
            }
        }
        .controls,
        footer {
            display: flex;
            gap: var(--gap);
            align-items: center;
            justify-content: center;
            button {
                flex: 1;
                align-self: stretch;
                font-size: clamp(14px, 2.3cqw, 21px);
                padding: 5px;
                &.miss {
                    background: #ffe7d3;
                    color: #84352a;
                }
            }
            label {
                display: flex;
                align-items: center;
                gap: 6px;
                font-weight: 700;
                flex: 2;
                input {
                    flex: 1;
                    min-width: 50px;
                    width: 0;
                    accent-color: #278a76;
                }
            }
        }
        footer {
            padding: 9px;
            background: #eaf0ff;
            border-radius: 16px;
            justify-content: space-between;
            text-align: left;
            button {
                flex: 0 0 auto;
            }
        }
        @media (prefers-reduced-motion: no-preference) {
            .motion {
                transition: transform 0.5s ease;
            }
            .fall,
            .rise {
                animation: flow 1.25s linear infinite;
            }
            .rise {
                animation-direction: reverse;
            }
            .drop,
            .grow {
                transform-origin: center 70%;
                animation: sprout 1s ease-out both;
            }
            .vibrate {
                animation: beat var(--speed) ease-in-out infinite alternate;
            }
            @keyframes flow {
                from {
                    transform: translateY(-15px);
                    opacity: 0;
                }
                50% {
                    opacity: 1;
                }
                to {
                    transform: translateY(17px);
                    opacity: 0;
                }
            }
            @keyframes sprout {
                from {
                    transform: scale(0.2);
                    opacity: 0.05;
                }
            }
            @keyframes beat {
                from {
                    transform: translateY(calc(-1 * var(--amp)));
                }
                to {
                    transform: translateY(var(--amp));
                }
            }
        }
    }
    @container (max-height:350px) {
        .inquiry {
            gap: 4px;
            p,
            .controls button,
            footer button,
            figure figcaption {
                font-size: 12px;
            }
            footer,
            figure {
                padding: 3px;
            }
            button {
                min-height: 28px;
            }
        }
    }
</style>
