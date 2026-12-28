<template>
    <!-- 只从该帧的可见资料计算，不依赖当前存档的最终比分 -->
    <div
        v-if="
            trial ||
            tally ||
            siege ||
            snapshot.exiles ||
            strategy ||
            lastClaim ||
            snapshot.duo ||
            snapshot.mobility
        "
        class="objective-track"
        :class="[game.id, { still: fast }]"
    >
        <div v-if="mission" class="task">
            <strong>{{ trial.day ? '每日 · ' : '' }}{{ mission.name }}</strong>
            <b v-if="progress" class="value" :class="{ met: progress.met }">
                {{ progress.met ? '✓ ' : '' }}{{ progress.value }}
            </b>
            <span>{{ progress?.capped ? '本局至多一星' : '三星目标' }} · {{ mission.goal }}</span>
        </div>

        <!-- 军策揭晓后才展示双方的选择。计策用掉时保留本轮输赢 -->
        <section v-if="strategy" class="strategy">
            <span v-if="snapshot.phase === '暗选军策'"
                >本轮不能重复上轮的选择。相同则双方生效。</span
            >
            <div v-if="lastPlan" class="versus" :key="strategy.count">
                <span
                    v-for="(plan, i) in lastPlan.choices"
                    :key="i"
                    :class="{ lit: lastPlan.winner === i || lastPlan.winner === null }"
                >
                    {{ i ? '对手' : '我方' }} <b>{{ plan }}</b>
                    <small>{{ planStatus[i] }}</small>
                </span>
            </div>
            <details v-if="strategy.history.length > 1">
                <summary>近 {{ strategy.history.length }} 轮军策</summary>
                <span v-for="(record, i) of strategy.history" :key="i">
                    第 {{ strategy.count - i }} 轮 · {{ record.choices.join(' 对 ') }} ·
                    {{ record.winner === null ? '同策' : ['我方', '对手'][record.winner] + '占优' }}
                </span>
            </details>
            <small>{{ snapshot.objective }}</small>
        </section>

        <!-- 实时显示上一次声明和对弈中的行动余量 -->
        <div v-if="lastClaim" class="claim">
            <b>{{ snapshot.board[lastClaim.speaker].label }} 声称</b>
            {{ snapshot.board[lastClaim.a].label }} 与 {{ snapshot.board[lastClaim.b].label }}
            {{ lastClaim.same ? '同阵营' : '不同阵营' }}
        </div>
        <div v-if="snapshot.duo" class="pair">
            <span v-for="n in 2" :key="n" :class="{ lit: n <= snapshot.duo.length }">{{ n }}</span>
            <b>{{ pairText }}</b>
        </div>
        <div v-if="snapshot.mobility" class="liberties">
            <div
                v-for="(n, i) in snapshot.mobility"
                :key="i"
                :class="{ local: snapshot.playerSide === i }"
            >
                <span>{{ i ? '白' : '黑' }}{{ snapshot.playerSide === i ? ' · 你' : '' }}</span>
                <meter
                    min="0"
                    :max="Math.max(1, ...snapshot.mobility)"
                    :value="n"
                    :aria-label="(i ? '白' : '黑') + '方可落点'"
                ></meter>
                <strong>{{ n }} 点</strong>
            </div>
        </div>

        <!-- 双方棋局计分，揭棋展示尚未翻开的数量 -->
        <div v-if="tally" class="meters" :aria-label="tally.title + '进度'">
            <div
                v-for="(score, i) in tally.scores"
                :key="tally.names[i]"
                :class="{ local: tally.side === i }"
            >
                <label>{{ tally.names[i] }}<span v-if="tally.side === i"> · 你</span></label>
                <span class="scale" aria-hidden="true">
                    <i v-for="n in tally.goal" :key="n" :class="{ lit: n <= score }"></i>
                </span>
                <strong :key="score"
                    >{{ tally.title }} {{ score }}/{{ tally.goal }} {{ tally.unit }}</strong
                >
            </div>
        </div>

        <!-- 揭棋只展示当前视角还没有见过的棋子，不标注所在位置 -->
        <details v-if="snapshot.remaining && tally" class="concealed">
            <summary>未现身子力</summary>
            <div v-for="(pool, i) in snapshot.remaining" :key="i">
                <b>{{ tally.names[i] }}</b>
                <span v-for="(n, label) of pool" :key="label">{{ label }}×{{ n }}</span>
                <span v-if="!Object.keys(pool).length">已全部确认</span>
            </div>
            <p>对方暗获的己方棋子仍计入未见数量。</p>
        </details>

        <!-- 赤壁军令、守将状态与狼村公共记录 -->
        <div v-if="siege" class="orders" :class="{ fury: siege.fury }">
            <div
                ><b
                    >军令　<span v-for="n in 3" :key="n" :class="{ lit: n <= siege.orders }"
                        >◆</span
                    ></b
                >
                <strong
                    >{{ siege.fury ? '破釜' : '守将' }} {{ siege.hp }} / {{ siege.max }}</strong
                ></div
            >
            <div class="gauge"><i :style="{ width: (100 * siege.hp) / siege.max + '%' }"></i></div>
            <small v-if="siege.shields.length"
                >护盾 · {{ siege.shields.map((i) => snapshot.board[i].label).join('、') }}</small
            >
        </div>
        <div v-if="snapshot.exiles" class="village">
            <b>{{ snapshot.night ? '夜幕' : '白昼' }}　{{ living }} 人在场</b>
            <span>{{ lastExile }}</span>
        </div>
    </div>
</template>

<script setup>
    import { computed } from 'vue';

    import { trialList } from '@/utils/games/arcadeProgress';

    const props = defineProps({
        game: { type: Object, required: true },
        snapshot: { type: Object, required: true },
        trial: Object,
        progress: Object,
        fast: Boolean
    });
    const tally = computed(() => props.snapshot.tally);
    const siege = computed(() => props.snapshot.siege);
    const strategy = computed(() => props.snapshot.strategy);
    const lastPlan = computed(() => strategy.value.history[0]);
    const planStatus = computed(() => {
        const { active, count, round } = strategy.value;
        return lastPlan.value.choices.map((name, i) => {
            if (count !== round) return '上轮';
            const winner = lastPlan.value.winner;
            if (winner !== null && i !== winner) return '受克';
            if (name === '调粮') return '已补牌';
            return active[i] ? '待触发' : '已用';
        });
    });
    const lastClaim = computed(() => props.snapshot.patrol?.claims.at(-1));
    const pairText = computed(() => {
        const { duo, left, round, result } = props.snapshot;
        if (result) return '终盘';
        if (round === 1) return '黑方先落一子';
        if (left === 1) return '第一子已落 · 再选一处';
        return duo.length === 1 ? '首手已落 · 轮到白方' : '上手两子已落 · 新一手';
    });
    const mission = computed(() =>
        props.trial ? trialList(props.game.id, props.trial.legend)[props.trial.index] : null
    );
    const living = computed(() => props.snapshot.board.filter((p) => !p.dead).length);
    const lastExile = computed(() => {
        const latest = props.snapshot.exiles.at(-1);
        if (!latest) return '尚无人被放逐';
        return '第 ' + latest.night + ' 天放逐 · ' + props.snapshot.board[latest.target].label;
    });
</script>

<style scoped lang="scss">
    .objective-track {
        display: grid;
        gap: 7px;
        padding: 9px 0 1px;
        font-size: 12px;
        line-height: 1.5;
        font-variant-numeric: tabular-nums;
        .strategy {
            line-height: 1.55;
            .versus {
                display: grid;
                grid-template-columns: repeat(2, minmax(0, 1fr));
                margin: 5px 0;
                gap: 4px;
                span {
                    display: flex;
                    flex-wrap: wrap;
                    align-items: center;
                    justify-content: space-around;
                    color: var(--ui-muted);
                    border: 1px solid var(--trim);
                    padding: 3px;
                    &.lit {
                        color: var(--game-ink);
                        background: color-mix(in srgb, currentColor 7%, transparent);
                        border-color: currentColor;
                    }
                }
            }
            summary {
                cursor: pointer;
                color: var(--ui-text);
            }
            small,
            details span {
                font-size: 11px;
                color: var(--ui-muted);
            }
            details span {
                display: block;
            }
        }
        .pair,
        .claim {
            display: flex;
            align-items: center;
            flex-wrap: wrap;
            gap: 6px;
            b {
                color: var(--game-ink);
            }
            span {
                display: grid;
                place-content: center;
                width: 21px;
                height: 21px;
                border: 1px solid currentColor;
                border-radius: 50%;
                &.lit {
                    background: var(--game-ink);
                    color: var(--ui-base);
                }
            }
        }
        .liberties {
            display: grid;
            gap: 4px;
            > div {
                display: grid;
                grid-template-columns: 44px 1fr 44px;
                align-items: center;
                gap: 6px;
                &.local {
                    color: var(--game-ink);
                }
                meter {
                    width: 100%;
                    accent-color: var(--game-ink);
                    &::-webkit-meter-bar {
                        background: var(--ui-panel);
                        border: none;
                    }
                    &::-webkit-meter-optimum-value {
                        background: var(--game-ink);
                    }
                }
                strong {
                    text-align: right;
                }
            }
        }
        .task {
            display: flex;
            flex-wrap: wrap;
            column-gap: 8px;
            background: var(--ui-panel);
            border-left: 2px solid var(--ui-contact);
            color: var(--ui-contact);
            padding: 5px 7px;
            justify-content: space-between;
            .value {
                font-variant-numeric: tabular-nums;
                color: var(--ui-contact);
                &.met {
                    color: var(--game-ink);
                }
            }
            span {
                flex-basis: 100%;
                color: var(--ui-text);
            }
        }
        .meters {
            display: grid;
            gap: 4px;
            > div {
                --light: var(--ui-muted);
                display: grid;
                grid-template-columns: 54px 1fr max-content;
                align-items: center;
                gap: 8px;
                color: var(--ui-muted);
                &.local {
                    --light: var(--game-ink);
                    color: var(--light);
                }
                strong {
                    font-weight: 600;
                    min-width: 65px;
                    text-align: right;
                }
            }
        }
        .scale {
            display: flex;
            gap: 2px;
            height: 7px;
            i {
                border: 1px solid color-mix(in srgb, var(--light) 35%, transparent);
                border-radius: 2px;
                flex: 1;
                background: #0b132042;
                &.lit {
                    background: var(--light);
                    box-shadow: 0 0 5px color-mix(in srgb, var(--light) 44%, transparent);
                }
            }
        }
        &.chess .scale,
        &.gomoku .scale {
            gap: 6px;
            height: 10px;
            i {
                transform: skewX(-16deg);
            }
        }
        .concealed {
            summary {
                cursor: pointer;
                color: var(--game-ink);
            }
            div {
                display: flex;
                flex-wrap: wrap;
                gap: 5px;
                margin: 4px 0;
            }
            p {
                margin: 0;
                color: var(--ui-muted);
            }
        }
        .orders {
            padding: 8px;
            border: 1px solid #ecc1784f;
            background: #291a1a66;
            border-radius: 5px;
            strong {
                color: #ffbca0;
            }
            span {
                color: #715442;
                letter-spacing: 0.2em;
            }
            .lit {
                color: #ffdb81;
                text-shadow: 0 0 5px #ffaa4dc9;
            }
            .gauge {
                margin-top: 6px;
                height: 4px;
                background: #613d3d;
                i {
                    display: block;
                    height: 100%;
                    background: linear-gradient(90deg, #d45238, #ffcb6f);
                }
            }
            &.fury {
                border-color: #ff8661;
                background: #72281642;
                strong {
                    color: #ff956b;
                }
            }
            > div {
                display: flex;
                justify-content: space-between;
                align-items: center;
            }
        }
        .village {
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 6px;
            flex-wrap: wrap;
            color: var(--game-ink);
            border-top: 1px solid var(--trim);
            padding-top: 5px;
            span {
                color: var(--ui-muted);
            }
        }
        @media (min-width: 851px) and (max-height: 740px) {
            &.kingdoms {
                padding-top: 4px;
                gap: 4px;
                .task {
                    padding: 3px 5px;
                }
                .orders {
                    padding: 4px 6px;
                }
            }
        }
        @media (prefers-reduced-motion: no-preference) {
            &:not(.still) {
                .versus,
                .pair .lit,
                .meters strong {
                    animation: pulse 0.5s ease-out;
                }
                .gauge i {
                    transition: width 0.6s ease-out;
                }
            }
        }
    }
    @keyframes pulse {
        0% {
            color: #fffce0;
            text-shadow: 0 0 10px #fff7;
        }
    }
</style>
