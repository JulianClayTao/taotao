<template>
    <article class="workshop market">
        <!-- 在货架上比较、装一盒水果或补全规律 -->
        <div class="stall">
            <h2>{{ game.question }}</h2>
            <div v-if="compare" class="baskets">
                <div v-for="(amount, i) in item" :key="i" class="row">
                    <b>{{ fruitNames[i] }}</b>
                    <MarketFruit v-for="n in amount" :key="n" :kind="i" />
                </div>
            </div>
            <div v-else-if="ten" class="box">
                <button
                    v-for="n in 10"
                    :key="n"
                    :aria-label="marketAction.cell(n)"
                    :disabled="n <= item || solved"
                    @click="marketAction.fill(n)"
                >
                    <MarketFruit v-if="n <= item || marked.includes(n)" :kind="n <= item ? 0 : 1" />
                    <span v-else>＋</span>
                </button>
            </div>
            <div v-else class="necklace" :class="{ grouping: retry || solved }">
                <div v-for="(kind, i) in chain" :key="i">
                    <MarketFruit v-if="kind !== '?'" :kind="Number(kind)" />
                    <b v-else>?</b>
                    <small v-if="retry || solved">{{ (i % item.length) + 1 }}</small>
                </div>
            </div>
            <strong v-if="ten"
                >{{ item }} + {{ marked.length }} = {{ item + marked.length }}</strong
            >
            <strong v-else-if="compare && (solved || retry)"
                >{{ item[0] }} {{ solved ? sign : '?' }} {{ item[1] }}</strong
            >
            <strong v-else>{{ round + 1 }} / {{ game.items.length }}</strong>
        </div>

        <!-- 选择答案或验证操作结果 -->
        <div class="challenge">
            <p role="status">{{ feedback }}</p>
            <div class="ribbon">
                <template v-if="solved">
                    <button @click="marketAction.reset">再玩这题</button>
                    <button class="sunny" @click="marketAction.next">{{
                        round === game.items.length - 1 ? '再来一轮' : '下一题 →'
                    }}</button>
                </template>
                <template v-else-if="ten">
                    <button @click="marketAction.reset">重新放</button>
                    <button class="sunny" @click="marketAction.submit(marked.length)"
                        >装好啦</button
                    >
                </template>
                <template v-else>
                    <button
                        v-for="(label, i) in answers"
                        :key="label"
                        @click="marketAction.submit(i)"
                    >
                        <MarketFruit v-if="!compare" :kind="i" />{{ label }}
                    </button>
                </template>
            </div>
        </div>
    </article>
</template>
<script setup>
    import { ref, computed } from 'vue';

    import MarketFruit from './MarketFruit.vue';

    import { fruitNames } from '@/config/mathMarket';

    const props = defineProps({
        game: { type: Object, required: true },
        initialRound: { type: Number, default: 0 }
    });
    const round = ref(props.initialRound);
    const solved = ref(false);
    const retry = ref(false);
    const marked = ref([]);
    const emit = defineEmits(['earned', 'message', 'turn', 'retry']);
    const item = computed(() => props.game.items[round.value]);
    const compare = computed(() => Array.isArray(item.value));
    const ten = computed(() => typeof item.value === 'number');
    const answers = computed(() => (compare.value ? ['苹果多', '一样多', '梨多'] : fruitNames));
    // 重复两组后，逐题改变第三组的停顿位置，避免总能照抄首颗。
    const offset = computed(() => round.value % item.value.length);
    const answer = computed(() => {
        if (ten.value) return 10 - item.value;
        if (compare.value) return 1 + Math.sign(item.value[1] - item.value[0]);
        return Number(item.value[offset.value]);
    });
    const sign = computed(() => ['＞', '＝', '＜'][answer.value]);
    const chain = computed(() => {
        const prefix = item.value.repeat(2) + item.value.slice(0, offset.value);
        return prefix + (solved.value ? item.value[offset.value] : '?');
    });
    const feedback = computed(() => {
        if (ten.value) {
            if (solved.value)
                return '满十啦！' + item.value + ' 个苹果和 ' + marked.value.length + ' 个梨。';
            if (retry.value) return '还没装满，再找找空格吧！';
            return '点空格放梨，再点可以拿走。';
        }
        if (solved.value) {
            if (compare.value)
                return '数对啦，' + item.value[0] + ' 个苹果，' + item.value[1] + ' 个梨。';
            return '接对啦！每组都是' + [...item.value].map((n) => fruitNames[n]).join('、') + '。';
        }
        if (retry.value)
            return compare.value
                ? '从左往右数一数，再比两个数字。'
                : '看看下面的序号，相同序号是哪种水果？';
        return compare.value ? '一个苹果对一个梨，看看谁多。' : '哪一组水果重复出现了两次？';
    });

    const marketAction = {
        cell(n) {
            if (n <= item.value) return '苹果 ' + n;
            return (marked.value.includes(n) ? '拿走梨' : '放入梨') + '，第 ' + n + ' 格';
        },

        fill(n) {
            retry.value = false;
            if (marked.value.includes(n)) marked.value = marked.value.filter((cell) => cell !== n);
            else marked.value.push(n);
        },

        submit(value) {
            solved.value = value === answer.value;
            retry.value = !solved.value;
            emit(solved.value ? 'earned' : 'retry', round.value);
            emit('message', feedback.value);
        },

        reset() {
            solved.value = false;
            retry.value = false;
            marked.value = [];
            emit('message', '');
        },

        next() {
            marketAction.reset();
            round.value = (round.value + 1) % props.game.items.length;
            emit('turn', round.value);
        }
    };
</script>
<style scoped lang="scss">
    .school.activity .market {
        .stall {
            display: grid;
            grid-template-rows: auto minmax(0, 1fr) auto;
            place-items: center;
            container-type: size;
            padding: var(--gap);
            border-radius: calc(var(--curve) * 0.75);
            overflow: hidden;
            background:
                linear-gradient(#fff9e240, #fff9e22a),
                url('@/assets/learning/hills.webp') center / cover;
            position: relative;
            &::before {
                content: '';
                position: absolute;
                inset: 0 0 auto;
                height: 11%;
                background: repeating-linear-gradient(90deg, #de5347 0 7.14%, #fff2d0 7.14% 14.28%);
                box-shadow:
                    inset 0 -6px #a44f2533,
                    0 7px 10px #993e3822;
                border-radius: 0 0 20px 20px;
            }
            h2,
            strong {
                z-index: 1;
                border: 2px solid white;
                border-radius: 3.6cqh;
                box-shadow: 0 4px 12px #af7f3440;
                background: #fff9eb;
                padding: 4px 12px;
                color: #633520;
                font: 800 min(5.6cqw, 6.5cqh)/1.2 var(--type);
            }
            h2 {
                margin-top: 5cqh;
            }
            strong {
                font-family: var(--type);
                font-weight: 700;
                color: var(--accent);
            }
            .baskets,
            .necklace,
            .box {
                background: linear-gradient(#ffdc9e, #f2b466);
                border: 0.9cqh solid #f3c685;
                border-radius: clamp(10px, 3cqw, 26px);
                box-shadow:
                    inset 0 4px #fff2ce,
                    0 1.3cqh #b7763e,
                    0 2.6cqh 1.5cqh #59321b33;
            }
            .baskets {
                width: 98%;
                .row {
                    display: grid;
                    grid-template-columns: 1.55fr repeat(9, 1fr);
                    align-items: center;
                    padding: min(2cqw, 4cqh) 1%;
                    color: #763f27;
                    font-size: min(4cqw, 7cqh);
                    & + .row {
                        border-top: 4px solid #ca843f;
                        box-shadow: 0 -2px #fff0b8;
                    }
                    svg {
                        width: 100%;
                        max-height: 18cqh;
                    }
                }
            }
            .box {
                display: grid;
                grid-template-columns: repeat(5, minmax(0, 1fr));
                gap: 1cqw;
                padding: 1.3cqw;
                width: min(96cqw, 117cqh);
                button {
                    min-height: 0;
                    aspect-ratio: 1;
                    padding: 0;
                    display: grid;
                    place-items: center;
                    font-size: min(6cqw, 10cqh);
                    background: #fff9db;
                    border: 2px dashed #bd824b;
                    box-shadow: inset 0 3px 8px #b76b243d;
                    border-radius: 1.5cqw;
                    color: #9d5e26;
                    &:disabled {
                        opacity: 1;
                        border-style: solid;
                        border-color: #ffe5a9;
                        cursor: default;
                    }
                    &:hover:not(:disabled) {
                        color: #713b24;
                        background: #f3cc70;
                    }
                    svg {
                        width: 90%;
                        @media (prefers-reduced-motion: no-preference) {
                            animation: drop-in 0.3s ease-out;
                        }
                    }
                }
            }
            .necklace {
                display: flex;
                width: 99%;
                padding: 3% 1%;
                align-items: center;
                background:
                    linear-gradient(#784236, #784236) center / 100% 4px no-repeat,
                    #ffedbc;
                div {
                    position: relative;
                    flex: 1;
                    aspect-ratio: 1;
                    border-radius: 50%;
                    display: grid;
                    place-items: center;
                    background: #fffbe9;
                    border: 2px solid #ddab6b;
                    box-shadow: inset 0 -4px #f6eac6;
                    font-size: min(5cqw, 9cqh);
                    svg {
                        width: 90%;
                    }
                    small {
                        position: absolute;
                        top: calc(100% + 6px);
                        font-size: clamp(13px, 3.6cqw, 22px);
                        font-weight: 700;
                        background: #fff9db;
                        padding: 1px 4px;
                    }
                }
                &.grouping {
                    margin-bottom: min(6cqw, 9cqh);
                }
            }
        }
        .challenge {
            display: grid;
            gap: var(--gap);
            p {
                font-weight: 700;
                font-size: clamp(15px, 1.6vw, 20px);
            }
            .ribbon button {
                flex: 1;
                display: flex;
                align-items: center;
                justify-content: center;
                gap: 3px;
                padding-inline: 2px;
                font-size: clamp(15px, 1.8vw, 22px);
                svg {
                    width: 1.5em;
                }
            }
        }
    }
    @keyframes drop-in {
        from {
            transform: translateY(-15%) scale(0.65);
        }
        65% {
            transform: translateY(4%) scale(1.08);
        }
    }
</style>
