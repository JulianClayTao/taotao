<template>
    <div class="game balance">
        <!-- 托盘随横梁两端升降，水果始终正立 -->
        <div class="scene">
            <div class="weigh" :style="{ '--tilt': tilt + 'deg', '--drop': drop + '%' }">
                <svg class="stand" viewBox="0 0 600 340" aria-hidden="true">
                    <ellipse cx="300" cy="316" rx="152" ry="14" fill="#aa63452b" />
                    <path
                        d="M300 120 252 293H348Z"
                        fill="#237775"
                        stroke="#205c61"
                        stroke-width="6"
                        stroke-linejoin="round"
                    />
                    <path d="M300 138 276 285H299Z" fill="#52b3a2" />
                    <rect x="201" y="285" width="198" height="28" rx="14" fill="#13565f" />
                    <rect x="206" y="281" width="188" height="22" rx="11" fill="#4a9e90" />
                    <path
                        d="M256 103Q300 68 344 103L300 164Z"
                        fill="#fffefa"
                        stroke="#dd974b"
                        stroke-width="6"
                    />
                    <path
                        d="M300 85V98M275 93L280 102M325 93 320 102"
                        stroke="#cf6437"
                        stroke-width="5"
                    />
                    <g class="beam">
                        <rect x="123" y="147" width="354" height="24" rx="12" fill="#955632" />
                        <rect x="124" y="146" width="352" height="15" rx="7" fill="#df9248" />
                        <path d="M290 150 300 100 310 150Z" fill="#c64b37" />
                    </g>
                    <circle
                        cx="300"
                        cy="158"
                        r="19"
                        fill="#ffc14e"
                        stroke="#9f5925"
                        stroke-width="6"
                    />
                    <circle cx="295" cy="153" r="6" fill="#fff2a1" />
                </svg>
                <div class="pan left">
                    <div class="weight">{{ puzzle.goal }} 格</div>
                </div>
                <div class="pan right">
                    <div class="pile">
                        <button
                            v-for="(fruit, i) in basket"
                            :key="i"
                            :aria-label="'拿走第' + (i + 1) + '个' + fruits[fruit]"
                            @click="scaleAction.remove(i)"
                        >
                            <MarketFruit :kind="fruit" />
                        </button>
                    </div>
                    <b>{{ value }} 格</b>
                </div>
            </div>
            <strong class="goal">{{
                puzzle.count
                    ? '只能放 ' + puzzle.count + ' 个水果，已放 ' + basket.length + ' 个'
                    : '把水果放在右盘'
            }}</strong>
        </div>

        <!-- 同一托盘允许尝试多种组合 -->
        <div class="controls">
            <button
                v-for="i in choices"
                :key="i"
                :aria-label="fruits[i] + '，' + weights[i] + '格'"
                @click="scaleAction.add(i)"
            >
                <MarketFruit :kind="i" />{{ weights[i] }} 格
            </button>
            <button :disabled="basket.length === 0" @click="scaleAction.clear">清空</button>
        </div>
    </div>
</template>
<script setup>
    import { ref, computed } from 'vue';

    import MarketFruit from './MarketFruit.vue';

    import { fruits, weights } from '@/config/playground';

    const props = defineProps({ puzzle: { type: Object, required: true } });
    const choices = weights.map((_, i) => i).filter((i) => i !== props.puzzle.exclude);
    const basket = ref([]);
    const emit = defineEmits(['notice', 'finish']);
    const value = computed(() => basket.value.reduce((sum, i) => sum + weights[i], 0));
    const difference = computed(() => value.value - props.puzzle.goal);
    const tilt = computed(() => Math.min(12, Math.max(-12, difference.value * 4)));
    const drop = computed(() => ((Math.sin((tilt.value * Math.PI) / 180) * 165) / 340) * 100);

    const scaleAction = {
        add(i) {
            if (basket.value.length >= 8) {
                emit('notice', '果盘装满啦，点盘里的水果就能拿走它。');
                return;
            }
            basket.value.push(i);
            scaleAction.compare();
        },

        remove(i) {
            basket.value.splice(i, 1);
            scaleAction.compare();
        },

        clear() {
            basket.value = [];
            emit('notice', '');
        },

        compare() {
            const count = props.puzzle.count;
            if (count && basket.value.length > count) {
                emit('notice', '水果太多了，只需要 ' + count + ' 个。点盘里的水果拿走它。');
            } else if (difference.value > 0) {
                emit('notice', '右边重了 ' + difference.value + ' 格。拿走一个，或换个轻的试试。');
            } else if (difference.value < 0) {
                const action =
                    count === basket.value.length ? '换个更重的试试。' : '哪种水果能帮上忙？';
                emit('notice', '右边还差 ' + -difference.value + ' 格。' + action);
            } else if (count && basket.value.length < count) {
                emit('notice', '重量一样啦！要凑满 ' + count + ' 个，试试用几个轻的换一个重的。');
            } else emit('finish');
        }
    };
</script>
<style scoped lang="scss">
    .game.balance {
        .scene {
            background:
                radial-gradient(circle at 86% 22%, #fff4ba 0 6%, transparent 6.4%),
                linear-gradient(#fbe4c8, #fff3d8 70%, #f5c38d 70%, #fde9c4);
            .goal {
                position: absolute;
                top: 2%;
                font-size: clamp(13px, 5cqh, 26px);
                color: #854524;
            }
        }
        .weigh {
            width: min(99cqw, 146cqh);
            aspect-ratio: 600/340;
            position: relative;
            top: 7%;
            container-type: inline-size;
            .stand {
                display: block;
                width: 100%;
            }
            .beam {
                transform-origin: 300px 158px;
                transform: rotate(var(--tilt));
            }
            .pan {
                position: absolute;
                width: 39%;
                height: 5%;
                background: linear-gradient(#ffd075, #ed9033);
                border: 0.65cqw solid #a15a2f;
                border-radius: 1cqw 1cqw 4cqw 4cqw;
                box-shadow: 0 1cqw 1.3cqw #7d4a3422;
                top: calc(41% + var(--drop));
                right: 3%;
                display: flex;
                justify-content: center;
                &.left {
                    left: 3%;
                    top: calc(41% - var(--drop));
                }
                .weight,
                b {
                    font-weight: 900;
                    font-size: 5.2cqw;
                    position: absolute;
                }
                .weight {
                    bottom: 100%;
                    padding: 1.8cqw 4cqw;
                    color: #fff;
                    border: 0.7cqw solid #154764;
                    background: linear-gradient(#498b9d, #21516a);
                    border-radius: 4cqw 4cqw 1cqw 1cqw;
                    &::before {
                        content: '';
                        position: absolute;
                        width: 5cqw;
                        height: 3cqw;
                        bottom: 100%;
                        left: 50%;
                        transform: translateX(-50%);
                        border: 1cqw solid #154764;
                        border-radius: 3cqw 3cqw 0 0;
                    }
                }
                b {
                    top: calc(100% + 4.5cqw);
                    color: #83401c;
                }
                .pile {
                    width: 100%;
                    position: absolute;
                    bottom: 90%;
                    display: flex;
                    justify-content: center;
                    flex-wrap: wrap-reverse;
                    button {
                        width: 24%;
                        min-height: 0;
                        padding: 0;
                        aspect-ratio: 1;
                        box-shadow: none;
                        background: none;
                        border: 0;
                        &:hover {
                            background: #ffffff8f;
                        }
                        svg {
                            display: block;
                            width: 100%;
                        }
                    }
                }
            }
            @media (prefers-reduced-motion: no-preference) {
                .beam {
                    transition: transform 0.35s;
                }
                .pan {
                    transition: top 0.35s;
                }
            }
        }
        .controls button {
            display: flex;
            align-items: center;
            justify-content: center;
            gap: 4px;
            font-size: clamp(14px, 1.7vw, 22px);
            svg {
                width: clamp(31px, 6vh, 64px);
            }
        }
    }
    @media (max-width: 400px), (max-height: 520px) {
        .balance .controls button {
            font-size: 13px;
            gap: 0;
            svg {
                width: 24px;
            }
        }
    }
</style>
