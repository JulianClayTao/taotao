<template>
    <!-- 同一道题可以在示范、分步作答和独立心算之间切换 -->
    <article class="mental">
        <header>
            <button
                v-for="(label, i) in modes"
                :key="label"
                :aria-pressed="mode === i"
                @click="mathAction.restart(i)"
                >{{ label }}</button
            >
            <button v-if="canSpeak" aria-label="听一听" @click="emit('read', spoken)"
                >听一听</button
            >
        </header>

        <!-- 根据题目展示彩珠、竖式或分组动画，独立作答时暂时收起演示 -->
        <div class="playmat" :class="{ column: plan.columns, grouped: factor }">
            <div class="formula"
                >{{ plan.expression }} = <b>{{ result }}</b></div
            >
            <GroupDemo
                v-if="factor && showWork"
                :key="mode"
                :item="item"
                :start="step.before"
                :end="mode === 2 ? plan.steps.at(-1).after : step.after"
                :solved="shown"
                @read="emit('read', $event)"
            />
            <PlaceBoard
                v-else-if="plan.columns && showWork"
                :plan="plan"
                :state="picture"
                :active="mode === 2 ? undefined : step.place"
                :source="mode === 2 ? undefined : step.from"
            />
            <div
                v-else-if="showWork"
                class="trays"
                :class="{ single: singleTray }"
                role="img"
                :aria-label="description"
            >
                <div v-for="box in singleTray ? 1 : 2" :key="box" class="ten">
                    <i v-for="n in 10" :key="n" :class="picture[(box - 1) * 10 + n - 1]"></i>
                </div>
            </div>
            <template v-else
                ><img src="@/assets/learning/buddy.svg" alt="" /><strong
                    >在心里算一算</strong
                ></template
            >
            <div v-if="mode !== 2 && (!arithmetic || plan.steps.length > 1)" class="line">
                <small>第 {{ index + 1 }} / {{ plan.steps.length }} 步</small>
                <strong>{{ line }}</strong>
            </div>
        </div>
        <p role="status">{{ notice }}</p>

        <!-- 只在跟算或独立答完时记星 -->
        <div v-if="complete" class="controls">
            <button @click="mathAction.restart(mode)">重练</button>
            <button class="sunny" @click="emit('next')">{{ nextCard.label }}</button>
        </div>
        <div v-else-if="mode === 2" class="keypad">
            <button v-for="n in 10" :key="n" @click="mathAction.input(n % 10)">{{ n % 10 }}</button>
            <button @click="mathAction.erase">退格</button>
            <button class="sunny" :disabled="!typed" @click="mathAction.answer(Number(typed))"
                >确定</button
            >
        </div>
        <div v-else-if="mode === 1 && !shown" class="controls">
            <button
                v-for="value in choices"
                :key="value"
                :class="{ miss: value === miss }"
                @click="mathAction.answer(value)"
                >{{ value }}</button
            >
        </div>
        <div v-else class="controls">
            <button :disabled="!index && !shown" @click="mathAction.back">上一步</button>
            <button class="sunny" @click="mathAction.advance">{{ nextLabel }}</button>
        </div>
    </article>
</template>
<script setup>
    import { ref, computed, nextTick } from 'vue';

    import GroupDemo from './GroupDemo.vue';
    import PlaceBoard from './PlaceBoard.vue';

    import { shuffled } from '@/utils/games/session';
    import { factorPlan, factorChoices } from '@/utils/learning/factorPlan';
    import { mentalPlan, mentalChoices } from '@/utils/learning/mentalPlan';
    import { arithmeticPlan } from '@/utils/learning/arithmeticPlan';

    const props = defineProps({
        item: { type: Object, required: true },
        mode: { type: Number, required: true },
        canSpeak: Boolean,
        arithmetic: Boolean,
        nextCard: { type: Object, required: true }
    });
    const modes = ['看示范', '跟着算', '自己算'];
    const index = ref(0);
    const shown = ref(false);
    const miss = ref(null);
    const typed = ref('');
    const emit = defineEmits(['mode', 'next', 'earn', 'retry', 'read', 'stop']);
    const factor = computed(() => props.item.groups !== undefined);
    const plan = computed(() => {
        if (factor.value) return factorPlan(props.item);
        return props.arithmetic ? arithmeticPlan(props.item) : mentalPlan(props.item);
    });
    const step = computed(() => plan.value.steps[index.value]);
    const choices = computed(() => {
        const { answer, unit } = step.value;
        if (factor.value) return shuffled(factorChoices(answer, unit));
        return shuffled(mentalChoices(answer, props.arithmetic ? props.item.kind : 20));
    });
    const last = computed(() => index.value === plan.value.steps.length - 1);
    const complete = computed(
        () => props.mode !== 0 && shown.value && (props.mode === 2 || last.value)
    );
    const result = computed(() => {
        if (complete.value || (last.value && shown.value)) return plan.value.answer;
        if (props.mode === 2 && typed.value) return typed.value;
        return '?';
    });
    const line = computed(() => {
        const { line, answer } = step.value;
        if (line.includes('□')) return shown.value ? line.replace('□', answer) : line;
        return line + ' = ' + (shown.value ? answer : '?');
    });
    const singleTray = computed(() => props.arithmetic && props.item.kind <= 10);
    const showWork = computed(() => props.mode !== 2 || complete.value);
    const picture = computed(() => {
        if (props.mode === 2) return plan.value.steps.at(-1).after;
        return shown.value ? step.value.after : step.value.before;
    });
    const description = computed(() => {
        const kinds = { blue: '蓝珠', gold: '黄珠', mint: '绿珠', gone: '拿走', gap: '空位' };
        return Object.entries(kinds)
            .flatMap(([color, name]) => {
                const total = picture.value.filter((value) => value === color).length;
                return total ? [name + total + '个'] : [];
            })
            .join('，');
    });
    const nextLabel = computed(() => {
        if (!shown.value) return '看这一步';
        if (last.value) return '我来试试 →';
        return '下一步 →';
    });
    const notice = computed(() => {
        if (complete.value) {
            if (props.nextCard.notice) return props.nextCard.notice;
            if (props.mode === 2 && plan.value.columns) return '算对啦！可以对照竖式检查每一位。';
            return '算对啦！' + plan.value.steps.at(-1).explanation;
        }
        if (props.mode === 2) {
            const limit = factor.value ? 1000 : props.item.kind;
            if ((props.arithmetic || factor.value) && Number(typed.value) > limit)
                return '答案在 0 到 ' + limit + ' 之间，检查一下数字吧。';
            if (miss.value !== null && factor.value && props.item.divide) {
                const { size, groups, unit } = props.item;
                return '想一想，' + groups + ' 乘几等于 ' + size * groups * unit + '？';
            }
            if (miss.value !== null) return '再想想，可以切到「跟着算」拆开这道题。';
            return '点数字输入答案，再按确定。';
        }
        if (shown.value) return step.value.explanation;
        if (miss.value !== null) return '再试一次。' + step.value.prompt;
        return step.value.prompt;
    });
    const spoken = computed(() => {
        let text = line.value;
        if (props.mode === 2) text = plan.value.expression + ' = ?';
        if (complete.value) text = plan.value.expression + ' = ' + plan.value.answer;
        const instruction = text + '。' + notice.value;
        return instruction
            .replaceAll('×', '乘')
            .replaceAll('÷', '除以')
            .replaceAll('−', '减')
            .replaceAll('+', '加')
            .replaceAll('=', '等于')
            .replace(/[□?]/g, '几');
    });
    const mathAction = {
        restart(mode) {
            emit('stop');
            index.value = 0;
            shown.value = false;
            typed.value = '';
            miss.value = null;
            emit('mode', mode);
        },

        back() {
            emit('stop');
            if (!shown.value && index.value > 0) index.value--;
            shown.value = false;
            miss.value = null;
        },

        advance() {
            emit('stop');
            if (!shown.value) shown.value = true;
            else if (last.value) {
                mathAction.restart(1);
                return;
            } else {
                index.value++;
                shown.value = false;
            }
            emit('read', spoken.value);
        },

        input(n) {
            emit('stop');
            if (miss.value !== null || typed.value === '0') typed.value = '';
            const digits = props.arithmetic || factor.value ? 4 : 2;
            if (typed.value.length < digits) typed.value += n;
            miss.value = null;
        },

        erase() {
            emit('stop');
            typed.value = typed.value.slice(0, -1);
            miss.value = null;
        },

        answer(value) {
            const target = props.mode === 2 ? plan.value.answer : step.value.answer;
            if (value !== target) {
                miss.value = value;
                emit('retry');
                emit('read', notice.value);
                return;
            }
            miss.value = null;
            shown.value = true;
            if (!complete.value) {
                emit('read', spoken.value);
                return;
            }
            emit('earn');
            // 等星星和通关提示更新后再读出，避免朗读上一题的提示。
            nextTick(() => emit('read', spoken.value));
        }
    };
</script>
<style scoped lang="scss">
    .mental {
        display: grid;
        height: 100%;
        grid-template-rows: auto minmax(0, 1fr) auto auto;
        gap: var(--gap);
        header,
        .controls,
        .keypad {
            display: flex;
            align-items: center;
            gap: var(--gap);
            button {
                flex: 1;
                min-width: 0;
                padding-inline: 4px;
                font-size: clamp(14px, 1.5vw, 21px);
            }
        }
        header button[aria-label] {
            background: #ebf7ff;
            color: #205180;
        }
        .keypad {
            display: grid;
            grid-template-columns: repeat(6, 1fr);
            gap: 6px;
        }
        .controls button {
            min-height: clamp(40px, 7vh, 74px);
            font-size: clamp(17px, 1.75vw, 24px);
            &.miss {
                border: 2px dashed #c47539;
                background: #ffebd4;
            }
        }
        p {
            font-weight: 700;
            line-height: 1.4;
            font-size: clamp(15px, 1.7vw, 23px);
        }
        .playmat {
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: space-evenly;
            container-type: size;
            border-radius: var(--curve);
            background:
                linear-gradient(#def7ff7a, #ffffd434),
                url('@/assets/learning/hills.webp') center/cover;
            .formula,
            .line,
            > strong {
                background: #fffef6;
                border-radius: 25px;
                box-shadow: 0 4px 0 #97613543;
                padding: 1cqh 4cqw;
                font-weight: 800;
                color: #26485a;
                line-height: 1.15;
                font-variant-numeric: tabular-nums;
            }
            .formula {
                font-size: min(10cqw, 12cqh);
                b {
                    color: #b24725;
                }
            }
            &.column,
            &.grouped {
                .formula {
                    font-size: min(9cqw, 12cqh);
                    white-space: nowrap;
                }
                .line strong {
                    font-size: min(6.4cqw, 9cqh);
                }
            }
            &.grouped .line strong {
                font-size: min(5.5cqw, 8.5cqh);
                white-space: nowrap;
            }
            &:has(> img) .formula {
                font-size: min(9cqw, 22cqh);
            }
            img {
                height: min(44cqh, 28cqw);
            }
            > strong {
                font-size: min(6cqw, 9cqh);
            }
            .line {
                display: flex;
                gap: 4cqw;
                align-items: center;
                small {
                    font-size: clamp(12px, min(4cqw, 6cqh), 23px);
                    color: var(--accent);
                }
                strong {
                    font-size: min(7cqw, 9cqh);
                }
            }
        }
        .trays {
            width: min(95cqw, 131cqh);
            display: grid;
            grid-template-columns: 1fr 1fr;
            gap: 2%;
            &.single {
                grid-template-columns: 1fr;
                width: min(82cqw, 89cqh);
            }
            .ten {
                padding: 4%;
                display: grid;
                grid-template-columns: repeat(5, 1fr);
                gap: 7% 3%;
                background: #fff6d8;
                border: 3px solid #fff;
                box-shadow:
                    0 4px #bd863b,
                    0 8px 12px #73421240;
                border-radius: 14% / 28%;
                i {
                    aspect-ratio: 1;
                    border-radius: 50%;
                    background: #e6d7b9;
                    box-shadow: inset 0 3px 3px #74471f40;
                    &.gap {
                        outline: 2px dashed #a4682e;
                        outline-offset: -2px;
                        background: #ffedbd;
                    }
                    &.gone {
                        position: relative;
                        background: #dedad2;
                        &::after {
                            content: '';
                            position: absolute;
                            inset: 45% 0;
                            background: #af583c;
                            transform: rotate(-45deg);
                        }
                    }
                    &.blue {
                        --hue: #168ce8;
                        --edge: #074eae;
                    }
                    &.gold {
                        --hue: #ffb900;
                        --edge: #c15b0a;
                    }
                    &.mint {
                        --hue: #33cc83;
                        --edge: #137469;
                    }
                    &:is(.blue, .gold, .mint) {
                        background: radial-gradient(
                            circle at 30% 26%,
                            white 1%,
                            var(--hue) 32%,
                            var(--edge) 90%
                        );
                        box-shadow:
                            0 2px 3px #66440d47,
                            inset -1px -2px 1px #60381633;
                        @media (prefers-reduced-motion: no-preference) {
                            animation: pop 0.25s ease-out;
                        }
                    }
                }
            }
        }
        @media (max-width: 600px), (max-height: 540px) {
            header,
            .controls,
            .keypad {
                gap: 4px;
                button {
                    min-height: 34px;
                    font-size: 14px;
                    padding: 2px;
                }
            }
            .controls button {
                font-size: 17px;
            }
            p {
                font-size: 14px;
                line-height: 1.3;
            }
        }
        @media (max-height: 400px) {
            p {
                font-size: 13px;
            }
            .controls button,
            .keypad button,
            header button {
                min-height: 28px;
            }
        }
        @media (orientation: portrait) and (min-height: 640px) {
            .trays:not(.single) {
                grid-template-columns: 1fr;
                width: min(80cqw, 51cqh);
                gap: 9%;
            }
        }
    }
    @keyframes pop {
        from {
            transform: scale(0.4) translateY(-30%);
        }
    }
</style>
