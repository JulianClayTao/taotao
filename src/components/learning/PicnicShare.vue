<template>
    <!-- 每点一次盘子就从公共托盘拿一份，退回和重分不扣星 -->
    <article class="workshop picnic">
        <div class="garden">
            <h2>{{ item.total }} 个{{ food.name }}分给 {{ item.count }} 位朋友</h2>
            <div class="tray" :aria-label="'剩下' + left + '个'">
                <WordPicture v-for="n in left" :key="n" :index="food.index" />
                <b>{{ left ? '剩 ' + left : '分完啦' }}</b>
            </div>
            <div class="friends">
                <section v-for="(amount, i) in plates" :key="i">
                    <WordPicture :index="friends[i].index" class="guest" />
                    <button
                        class="plate"
                        :disabled="solved || !left"
                        :aria-label="'给' + friends[i].name + '一个，已有' + amount + '个'"
                        @click="snackAction.change(i, 1)"
                    >
                        <WordPicture v-for="n in amount" :key="n" :index="food.index" />
                        <span v-if="!amount">＋</span>
                    </button>
                    <div class="amount">
                        <button
                            :disabled="solved || !amount"
                            :aria-label="'从' + friends[i].name + '拿回一个'"
                            @click="snackAction.change(i, -1)"
                            >−</button
                        >
                        <b>{{ amount }} 个</b>
                    </div>
                </section>
            </div>
        </div>
        <div class="answer">
            <p role="status">{{ feedback }}</p>
            <div class="ribbon">
                <button @click="snackAction.reset">重新分</button>
                <span>{{ round + 1 }} / {{ game.items.length }}</span>
                <button v-if="solved" class="sunny" @click="snackAction.next">{{
                    round === game.items.length - 1 ? '再来一轮' : '下一题 →'
                }}</button>
                <button v-else class="sunny" @click="snackAction.check">分好啦</button>
            </div>
        </div>
    </article>
</template>
<script setup>
    import { ref, computed } from 'vue';

    import WordPicture from './WordPicture.vue';

    import { guests, snacks } from '@/config/mathMarket';

    const props = defineProps({
        game: { type: Object, required: true },
        initialRound: { type: Number, required: true }
    });
    const round = ref(props.initialRound);
    const plates = ref(Array(props.game.items[props.initialRound].count).fill(0));
    const solved = ref(false);
    const notice = ref('');
    const emit = defineEmits(['earned', 'message', 'turn', 'retry']);
    const item = computed(() => props.game.items[round.value]);
    const friends = computed(() => guests.slice(0, item.value.count));
    const food = computed(() => snacks[round.value % snacks.length]);
    const left = computed(() => item.value.total - plates.value.reduce((a, b) => a + b, 0));
    const feedback = computed(() => {
        if (solved.value)
            return (
                '每人 ' +
                plates.value[0] +
                ' 个，' +
                (left.value ? '还剩 ' + left.value + ' 个，不够再分一轮。' : '正好分完！')
            );
        if (notice.value) return notice.value;
        return '点盘子放一个，点减号退回。每人一样多，能分几轮？';
    });
    const snackAction = {
        change(i, delta) {
            if (solved.value) return;
            if (delta === 1 && !left.value) return;
            if (delta === -1 && !plates.value[i]) return;
            if (plates.value[i] + delta > 6) {
                notice.value = '这个盘子满啦，试试给其他朋友分一点。';
                return;
            }
            plates.value[i] += delta;
            notice.value = '';
        },

        check() {
            if (solved.value) return;
            const small = Math.min(...plates.value);
            const large = Math.max(...plates.value);
            if (small !== large)
                notice.value =
                    '最多的有 ' + large + ' 个，最少的有 ' + small + ' 个。让它们一样多吧！';
            else if (left.value >= item.value.count)
                notice.value = '大家一样多了，托盘里还够每人再拿一个哦。';
            else solved.value = true;
            emit(solved.value ? 'earned' : 'retry', round.value);
            emit('message', feedback.value);
        },

        reset() {
            solved.value = false;
            notice.value = '';
            plates.value = Array(item.value.count).fill(0);
            emit('message', '');
        },

        next() {
            round.value = (round.value + 1) % props.game.items.length;
            snackAction.reset();
            emit('turn', round.value);
        }
    };
</script>
<style scoped lang="scss">
    .picnic {
        .garden {
            container-type: size;
            display: grid;
            grid-template-rows: auto minmax(0, 1fr) auto;
            justify-items: center;
            background: url('@/assets/learning/hills.webp') center / cover;
            border-radius: var(--curve);
            overflow: hidden;
            padding: var(--gap);
            h2,
            .tray,
            .amount {
                background: #fffdf0;
                align-items: center;
                padding: 5px 12px;
                border-radius: 24px;
                font-size: clamp(14px, min(5.5cqw, 6cqh), 29px);
            }
            .tray {
                display: flex;
                align-self: center;
                flex-wrap: wrap;
                justify-content: center;
                max-width: min(95cqw, 112cqh);
                background: #ffdc98;
                box-shadow:
                    0 4px 0 #b76a3a,
                    inset 0 0 0 3px #fff2bf;
                gap: 2px;
                svg {
                    width: min(10cqw, 10cqh);
                    height: min(10cqw, 10cqh);
                }
                b {
                    font-size: clamp(13px, 4cqh, 21px);
                    color: #88461b;
                }
            }
            @container (max-height: 380px) and (min-aspect-ratio: 3/2) {
                h2 {
                    padding-block: 2px;
                }
                .tray {
                    max-width: 98cqw;
                    padding: 3px 6px;
                    svg {
                        width: min(6cqw, 10cqh);
                        height: min(6cqw, 10cqh);
                    }
                }
            }
            .friends {
                width: 100%;
                display: flex;
                gap: 2%;
                justify-content: space-evenly;
                section {
                    display: grid;
                    justify-items: center;
                    gap: min(2cqh, 8px);
                    flex: 1;
                    min-width: 0;
                    max-width: max(80px, 34cqh);
                }
                .guest {
                    width: min(27cqw, 25cqh);
                    height: min(27cqw, 25cqh);
                    filter: drop-shadow(0 4px 3px #54371f42);
                }
                .plate {
                    width: 100%;
                    min-height: 0;
                    height: min(31cqw, 23cqh);
                    padding: 3%;
                    background: #fffdf1;
                    border: 3px solid white;
                    border-radius: 27%;
                    box-shadow:
                        0 4px #7ab9ad,
                        inset 0 0 0 3px #b7ebdf;
                    display: flex;
                    align-content: center;
                    align-items: center;
                    flex-wrap: wrap;
                    justify-content: center;
                    opacity: 1;
                    svg {
                        width: min(32%, 8.5cqh);
                        aspect-ratio: 1;
                    }
                    span {
                        font-size: clamp(21px, 7cqh, 45px);
                        color: #217d68;
                    }
                    &:enabled:hover {
                        background: #fff3b4;
                    }
                    @media (prefers-reduced-motion: no-preference) {
                        svg:last-child {
                            animation: serve 0.24s ease-out;
                        }
                    }
                }
                @container (max-height: 300px) {
                    .guest {
                        width: 18cqh;
                        height: 18cqh;
                    }
                    .plate {
                        height: 23cqh;
                    }
                }
                .amount {
                    display: flex;
                    gap: 5px;
                    white-space: nowrap;
                    padding: 2px 8px 2px 2px;
                    font-size: clamp(13px, 3.4cqh, 19px);
                    button {
                        min-height: 0;
                        width: clamp(29px, 8cqh, 44px);
                        aspect-ratio: 1;
                        padding: 0;
                        font-size: 20px;
                        border-radius: 100%;
                        box-shadow: none;
                        color: #954131;
                        background: #ffdfca;
                    }
                }
            }
        }
        .answer p {
            font-weight: 700;
            margin-bottom: var(--gap);
            font-size: clamp(14px, 1.6vw, 21px);
        }
        @media (max-height: 520px) {
            .garden {
                padding: 4px;
            }
            .answer p {
                margin-bottom: 3px;
                font-size: 13px;
            }
        }
    }
    @keyframes serve {
        from {
            opacity: 0;
            transform: translateY(-55%) scale(0.6);
        }
    }
</style>
