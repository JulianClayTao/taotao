<template>
    <!-- 选模式时清空本题过程，保留已经获得的星星 -->
    <article class="lab">
        <header>
            <button
                v-for="(label, i) in modes"
                :key="label"
                :aria-pressed="mode === i"
                @click="labAction.restart(i)"
                >{{ label }}</button
            >
            <button v-if="canSpeak" @click="emit('read', speech)">听一听</button>
        </header>

        <!-- 把水果圈成整组，余下的仍留在托盘 -->
        <section v-if="division" class="scene">
            <strong>{{ item.total }} ÷ {{ item.divisor }} = {{ quotient }} …… {{ rest }}</strong>
            <div
                v-if="mode !== 2 || complete"
                class="trays"
                :class="{ boats: item.context === 'boat' }"
                :style="layout"
            >
                <div
                    v-for="row in rows"
                    :key="row"
                    :class="{
                        packed: row <= packed,
                        left: row > division.quotient && packed === division.quotient
                    }"
                >
                    <template
                        v-for="n in Math.min(item.divisor, item.total - (row - 1) * item.divisor)"
                        :key="n"
                        ><svg v-if="item.context === 'boat'" viewBox="0 0 48 48" aria-hidden="true">
                            <path d="M5 47Q5 26 24 26T43 47" fill="#e67336" />
                            <circle cx="24" cy="19" r="16" fill="#ffdbab" />
                            <path d="M7 20Q5 1 24 1T41 20L26 11Q23 16 7 20" fill="#573931" />
                            <path
                                d="M17 20v2m13-2v2m-10 5q4 4 8 0"
                                fill="none"
                                stroke="#573931"
                                stroke-width="3"
                                stroke-linecap="round"
                            />
                        </svg>
                        <MarketFruit v-else :kind="0"
                    /></template>
                </div>
            </div>
            <button
                v-if="!shown && !index && mode !== 2 && division.quotient"
                @click="labAction.pack"
                >{{ packed === division.quotient ? '重新圈' : '圈出 ' + item.divisor + unit }} · 剩
                {{ item.total - packed * item.divisor }}{{ unit }}</button
            >
            <b v-else-if="index === 2"
                >{{ step.label }}　{{ shown ? step.answer : typed || '?' }}</b
            >
            <b v-else-if="complete || (index === 1 && shown)">验算　{{ division.check }}</b>
            <b v-else>商 × 除数 ＋ 余数 ＝ 被除数</b>
        </section>

        <!-- 不同颜色连接被选中的片段和化简后的新式子 -->
        <section v-else class="scene">
            <small v-if="mode !== 2">第 {{ index + 1 }} / {{ steps.length }} 步</small>
            <div
                class="expression"
                :style="{ '--length': Math.max(parts.length, parts.join('').length * 0.87) }"
            >
                <template v-for="(token, i) in parts" :key="index + '-' + i">
                    <button
                        v-if="choosing && signs.includes(token)"
                        :class="{ miss: i === wrongSign }"
                        :aria-label="'第' + i + '位 ' + token"
                        @click="labAction.select(i)"
                        >{{ token }}</button
                    >
                    <span
                        v-else
                        :class="{ hot: !choosing && mode !== 2 && Math.abs(i - step.index) <= 1 }"
                        >{{ token }}</span
                    >
                </template>
            </div>
            <strong v-if="mode === 2"
                >＝ {{ complete ? steps.at(-1).answer : typed || '?' }}</strong
            >
            <strong v-else-if="!choosing">{{ step.line }} = {{ shown ? step.answer : '?' }}</strong>
            <b v-if="mode !== 2 && shown" :key="index">↓　{{ step.after }}</b>
            <b v-else-if="choosing">点一下先算的符号</b>
        </section>

        <!-- 跟练逐步验证，独立答题要求输入完整答案 -->
        <p role="status">{{ notice }}</p>
        <footer v-if="complete">
            <button @click="labAction.restart(mode)">重练</button>
            <button class="sunny" @click="emit('next')">{{ nextCard.label }}</button>
        </footer>
        <footer v-else-if="mode === 2" class="pad">
            <button v-for="n in 10" :key="n" @click="labAction.type(n % 10)">{{ n % 10 }}</button>
            <button @click="labAction.erase">退格</button>
            <button class="sunny" :disabled="!typed" @click="labAction.answer(Number(typed))">{{
                division && !index ? '填商' : '确定'
            }}</button>
        </footer>
        <footer v-else-if="choosing"
            ><button @click="labAction.select(step.index)">给我提示</button></footer
        >
        <footer v-else-if="mode === 1 && !shown">
            <button
                v-for="n in choices"
                :key="n"
                :class="{ miss: miss === n }"
                @click="labAction.answer(n)"
                >{{ n }}</button
            >
        </footer>
        <footer v-else>
            <button :disabled="!shown && !index" @click="labAction.back">上一步</button>
            <button class="sunny" @click="labAction.advance">{{ nextLabel }}</button>
        </footer>
    </article>
</template>
<script setup>
    import { ref, computed, nextTick } from 'vue';

    import MarketFruit from './MarketFruit.vue';

    import { shuffled } from '@/utils/games/session';
    import { mixedSteps, quizOptions, remainderPlan } from '@/utils/learning/operationPlan';

    const props = defineProps({
        item: { type: Object, required: true },
        mode: { type: Number, required: true },
        nextCard: { type: Object, required: true },
        canSpeak: Boolean
    });
    const signs = ['+', '−', '×', '÷'];
    const modes = ['看示范', '跟着算', '自己算'];
    const index = ref(0);
    const packed = ref(0);
    const chosen = ref(false);
    const shown = ref(false);
    const miss = ref(null);
    const wrongSign = ref(null);
    const typed = ref('');
    const emit = defineEmits(['mode', 'read', 'retry', 'earn', 'next', 'stop']);
    const unit = computed(() => (props.item.context === 'boat' ? ' 人' : ' 个'));
    const division = computed(() => (props.item.divisor ? remainderPlan(props.item) : null));
    const steps = computed(() => division.value?.steps ?? mixedSteps(props.item.key));
    const step = computed(() => steps.value[index.value]);
    const last = computed(() => index.value === steps.value.length - 1);
    const complete = computed(() => props.mode !== 0 && shown.value && last.value);
    const choosing = computed(
        () => !division.value && props.mode === 1 && !chosen.value && !last.value
    );
    const parts = computed(() => (props.mode === 2 ? steps.value[0].before : step.value.before));
    const choices = computed(() => shuffled(quizOptions(step.value.answer)));
    const rows = computed(() => Math.ceil(props.item.total / props.item.divisor));
    const layout = computed(() => {
        const cols = rows.value > 4 ? 3 : Math.min(2, rows.value);
        return {
            '--cols': cols,
            '--rows': Math.ceil(rows.value / cols),
            '--across': Math.min(5, props.item.divisor),
            '--down': Math.ceil(props.item.divisor / 5)
        };
    });
    const quotient = computed(() => {
        if (index.value || shown.value) return division.value.quotient;
        return typed.value || '?';
    });
    const rest = computed(() => {
        if (index.value > 1 || (index.value === 1 && shown.value)) return division.value.rest;
        if (index.value === 1) return typed.value || '?';
        return '?';
    });
    const nextLabel = computed(() => {
        if (!shown.value) return '看这一步';
        return last.value ? '我来试试 →' : '下一步 →';
    });
    const notice = computed(() => {
        if (complete.value && props.nextCard.notice) return props.nextCard.notice;
        if (complete.value && !division.value) return '算对了！可以切回示范，检查每一步。';
        if (shown.value) return step.value.reason || step.value.rule;
        if (wrongSign.value !== null) return '再找找。' + step.value.rule;
        if (miss.value !== null) {
            if (division.value && index.value === 1 && miss.value >= props.item.divisor)
                return '还够分一组！余数一定比除数小。';
            if (props.mode === 2 && !division.value) return '再想想运算顺序，也可以切回跟着算。';
            return '再试试。' + (step.value.tip || step.value.rule);
        }
        if (division.value) return '求' + step.value.label + '。' + step.value.tip;
        if (props.mode === 2) return '在心里安排好顺序，输入最后的答案。';
        if (choosing.value) return '先找最左边能算的括号，再看乘除，同级从左往右。';
        return step.value.rule;
    });
    const speech = computed(() => {
        let text = props.item.key;
        if (!division.value && props.mode !== 2 && !choosing.value) text = step.value.line;
        if (shown.value && !division.value) text += '等于' + step.value.answer;
        return (text + '。' + notice.value)
            .replaceAll('×', '乘')
            .replaceAll('÷', '除以')
            .replaceAll('−', '减')
            .replaceAll('+', '加')
            .replaceAll('(', '左括号')
            .replaceAll(')', '右括号');
    });
    const labAction = {
        reset() {
            emit('stop');
            miss.value = null;
            wrongSign.value = null;
            chosen.value = false;
            typed.value = '';
            shown.value = false;
            packed.value = index.value ? (division.value?.quotient ?? 0) : 0;
        },

        restart(mode) {
            index.value = 0;
            labAction.reset();
            emit('mode', mode);
        },

        pack() {
            packed.value = packed.value === division.value.quotient ? 0 : packed.value + 1;
            emit(
                'read',
                '圈了' +
                    packed.value +
                    '组，还剩' +
                    (props.item.total - packed.value * props.item.divisor) +
                    unit.value +
                    '。'
            );
        },

        select(i) {
            if (i !== step.value.index) {
                wrongSign.value = i;
                emit('retry');
            } else {
                chosen.value = true;
                wrongSign.value = null;
            }
            emit('read', speech.value);
        },

        back() {
            if (!shown.value && index.value) index.value--;
            labAction.reset();
        },

        advance() {
            if (!shown.value) {
                shown.value = true;
                if (division.value) packed.value = division.value.quotient;
            } else if (last.value) {
                labAction.restart(1);
                return;
            } else {
                index.value++;
                labAction.reset();
            }
            emit('read', speech.value);
        },

        type(n) {
            if (miss.value !== null || typed.value === '0') typed.value = '';
            miss.value = null;
            if (typed.value.length < 4) typed.value += n;
        },

        erase() {
            typed.value = typed.value.slice(0, -1);
            miss.value = null;
        },

        answer(value) {
            if (props.mode === 2 && !division.value) index.value = steps.value.length - 1;
            if (value !== step.value.answer) {
                miss.value = value;
                emit('retry');
                emit('read', notice.value);
                return;
            }
            miss.value = null;
            if (props.mode === 2 && !last.value) {
                index.value++;
                labAction.reset();
            } else {
                shown.value = true;
                if (division.value) packed.value = division.value.quotient;
                if (last.value) emit('earn');
            }
            nextTick(() => emit('read', speech.value));
        }
    };
</script>
<style scoped lang="scss">
    .lab {
        height: 100%;
        display: grid;
        grid-template-rows: auto minmax(0, 1fr) auto auto;
        gap: var(--gap);
        header,
        footer {
            display: flex;
            gap: var(--gap);
            button {
                flex: 1;
                min-width: 0;
                padding: 2px;
                font-size: clamp(14px, 1.5vw, 22px);
            }
        }
        .miss {
            background: #ffe1c0;
            border: 2px dashed #bc4714;
        }
        footer {
            button {
                font-size: clamp(17px, 1.8vw, 26px);
            }
            &.pad {
                display: grid;
                grid-template-columns: repeat(6, 1fr);
                gap: 5px;
                button {
                    font-size: clamp(14px, 1.55vw, 21px);
                }
            }
        }
        p {
            font-size: clamp(14px, 1.55vw, 22px);
            font-weight: 700;
            line-height: 1.35;
        }
        .scene {
            border-radius: var(--curve);
            container-type: size;
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: space-evenly;
            background:
                linear-gradient(#d5f6ff70, #ffffcf21),
                url('@/assets/learning/hills.webp') center/cover;
            strong,
            b,
            small,
            .expression {
                font-weight: 800;
                color: #274658;
                padding: 1cqh 2.5cqw;
                background: #fffdf0;
                border-radius: 18px;
                box-shadow: 0 3px #895b3733;
                white-space: nowrap;
            }
            strong {
                font-size: min(7.4cqw, 12cqh);
            }
            b {
                font-size: min(5.6cqw, 9cqh);
                color: var(--accent);
            }
            small {
                font-size: min(5cqw, 8cqh);
            }
            > button {
                font-size: clamp(12px, min(5cqw, 7cqh), 22px);
                min-height: clamp(24px, 13cqh, 46px);
                padding: 3px 10px;
            }
        }
        .trays {
            height: 54cqh;
            width: min(94cqw, 155cqh);
            display: grid;
            grid-template-columns: repeat(var(--cols), minmax(0, 1fr));
            grid-template-rows: repeat(var(--rows), minmax(0, 1fr));
            gap: 4% 2%;
            &.boats div {
                background: #eef9fd;
                border-radius: 10px 10px 42% 42%;
                border-bottom: 0.8cqh solid #357caa;
            }
            div {
                container-type: size;
                display: flex;
                flex-wrap: wrap;
                align-content: center;
                justify-content: center;
                background: #fff9e7ed;
                border-radius: 20px;
                box-shadow: 0 3px #b48054;
                svg {
                    width: min(calc(94cqw / var(--across)), calc(92cqh / var(--down)));
                    aspect-ratio: 1;
                }
                &.packed {
                    background: #c1f6e7;
                    outline: 3px solid #238575;
                    outline-offset: -2px;
                }
                &.left {
                    outline: 3px dashed #b25821;
                    outline-offset: -2px;
                }
            }
        }
        .expression {
            display: flex;
            align-items: center;
            justify-content: center;
            gap: 0.35cqw;
            font-size: min(calc(84cqw / var(--length)), 10cqw, 15cqh);
            button,
            span {
                font: inherit;
                padding: 0.16em 0.05em;
                line-height: 1;
            }
            button {
                background: #d6f7ef;
                color: var(--accent);
                min-height: 0;
                width: 1.12em;
                border-radius: 0.32em;
                &.miss {
                    background: #ffd5bb;
                    color: #994013;
                }
            }
            .hot {
                background: #ffdb76;
                color: #813a15;
            }
        }
        @media (prefers-reduced-motion: no-preference) {
            .packed,
            .scene b {
                animation: shine 0.35s ease;
            }
        }
        @media (max-width: 620px), (max-height: 550px) {
            header,
            footer {
                gap: 4px;
                button {
                    min-height: 30px;
                }
            }
            p {
                font-size: 14px;
            }
        }
    }
    @keyframes shine {
        from {
            transform: scale(0.87);
            opacity: 0.6;
        }
    }
</style>
