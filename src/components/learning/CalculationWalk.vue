<template>
    <!-- 竖式每走一步更新数位，混合算式由孩子选择下一个运算符 -->
    <section class="calc-walk">
        <div v-if="plan" class="paper">
            <PlaceBoard
                :plan="plan"
                :state="finished ? step.after : step.before"
                :active="finished ? undefined : step.place"
                :source="step.from"
            />
        </div>
        <div v-else :key="position" class="formula">
            <strong v-if="finished">{{ step.after }}</strong>
            <template v-else v-for="(token, i) in tokens" :key="i">
                <button
                    v-if="!last && operators.includes(token)"
                    :class="{ wrong: wrong === i }"
                    :aria-label="'第' + (i + 1) + '格，' + mathSpeech(token)"
                    @click="walkAction.select(i)"
                    >{{ token }}</button
                >
                <b v-else>{{ token }}</b>
            </template>
        </div>

        <!-- 每一步都能回看，到最后一步才可主动揭晓结果 -->
        <p role="status">{{ caption }}</p>
        <div class="walk-controls">
            <button :disabled="!position" @click="walkAction.move(position - 1)">上一步</button>
            <button
                v-if="!finished && (plan || last)"
                class="sunny"
                @click="walkAction.move(position + 1)"
                >{{ nextLabel }}</button
            >
            <button :disabled="!position" @click="walkAction.move(0)">重来</button>
        </div>
    </section>
</template>
<script setup>
    import { ref, computed } from 'vue';

    import PlaceBoard from './PlaceBoard.vue';

    import { mathSpeech } from '@/utils/learning/gradePlan';
    import { mixedSteps } from '@/utils/learning/operationPlan';
    import { arithmeticPlan } from '@/utils/learning/arithmeticPlan';

    const props = defineProps({ visual: { type: Array, required: true } });

    const operators = ['+', '−', '×', '÷'];
    const [kind, a, b, sign] = props.visual;
    const plan =
        kind === 'column' ? arithmeticPlan({ kind: 1000, a, b, minus: sign === '−' }) : null;
    const steps = plan?.steps ?? mixedSteps(a);

    const position = ref(0);
    const wrong = ref(-1);

    const emit = defineEmits(['read', 'assist', 'retry']);

    const finished = computed(() => position.value === steps.length);
    const last = computed(() => position.value === steps.length - 1);
    const step = computed(() => steps[Math.min(position.value, steps.length - 1)]);
    const tokens = computed(() => {
        const list = step.value.before;
        // 嵌套时将外层显示成中括号，计算时仍复用相同的优先级规则。
        if (list.indexOf('(') === list.lastIndexOf('(')) return list;
        const display = [...list];
        display[list.indexOf('(')] = '[';
        display[list.lastIndexOf(')')] = ']';
        return display;
    });
    const caption = computed(() => {
        if (wrong.value >= 0) return '再试一次。' + step.value.rule;
        const previous = steps[position.value - 1];
        if (plan) {
            if (last.value) return step.value.prompt + '算好后选出答案。';
            return previous?.explanation ?? step.value.prompt;
        }
        const instruction = last.value ? '算好后选出答案。' : '点一点，该先算哪一步？';
        if (!previous) return instruction;
        const result = previous.line + ' = ' + previous.answer;
        return finished.value ? result : result + '。' + instruction;
    });
    const nextLabel = computed(() => {
        if (last.value) return '看结果';
        if (step.value.from !== undefined) return '借 1 换 10';
        return '写下一位';
    });

    const walkAction = {
        select(index) {
            if (index !== step.value.index) {
                wrong.value = index;
                emit('retry');
                emit('read', caption.value);
                return;
            }
            walkAction.move(position.value + 1);
        },

        move(index) {
            wrong.value = -1;
            position.value = index;
            if (finished.value) emit('assist');
            emit('read', mathSpeech(caption.value));
        }
    };
</script>
<style scoped lang="scss">
    .calc-walk {
        width: 98%;
        height: 97%;
        display: grid;
        grid-template: minmax(0, 1fr) auto auto / minmax(0, 1fr);
        align-items: center;
        gap: 1cqh;
        color: #1b5261;
        .paper {
            align-self: stretch;
            container-type: size;
            display: grid;
            place-items: center;
        }
        .formula {
            display: flex;
            align-items: center;
            justify-content: center;
            gap: 0.6cqw;
            font: 900 min(5.6cqw, 17cqh, 54px)/1 var(--type);
            b {
                font-weight: inherit;
            }
            button:enabled {
                font-size: inherit;
                padding: 0;
                min-height: 0;
                width: min(11.2cqw, 24cqh, 76px);
                line-height: 1;
                aspect-ratio: 1;
                background: #ffe594;
                border: 2px solid #eaa235;
                color: #76421c;
                border-radius: 28%;
                &:hover,
                &:focus-visible {
                    background: #ffce58;
                }
                &.wrong {
                    background: #ffd7d0;
                    color: #ac3439;
                }
            }
        }
        p {
            margin: 0;
            text-align: center;
            font-size: clamp(12px, min(4cqw, 6.4cqh), 21px);
            font-weight: 800;
            line-height: 1.2;
        }
        .walk-controls {
            display: flex;
            justify-content: center;
            gap: 1.4cqw;
            button {
                min-height: clamp(22px, 11cqh, 42px);
                padding: 2px clamp(4px, 2cqw, 14px);
                font-size: clamp(12px, 5cqh, 19px);
                &:disabled {
                    opacity: 0.55;
                }
            }
        }
        @media (prefers-reduced-motion: no-preference) {
            .formula {
                animation: simplify 0.3s ease-out;
            }
            @keyframes simplify {
                from {
                    transform: translateY(-12%) scale(0.94);
                    opacity: 0.3;
                }
            }
        }
    }
</style>
