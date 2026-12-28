<template>
    <!-- 只汇总对局快照中已经公开的信息，翻棋的暗子不计入任一方 -->
    <div class="position" :class="game">
        <div v-if="social" class="seats">
            <div class="strength">
                <strong>{{ game === 'werewolf' ? '存活席位' : '在场武将' }}</strong>
                <b>{{ standing }} / {{ snapshot.board.length }}</b>
            </div>
            <div class="row" aria-label="席位状态">
                <span
                    v-for="(seat, index) in snapshot.board"
                    :key="index"
                    :aria-label="seat.label + (seat.dead ? ' · 已离场' : ' · 在场')"
                    :class="{ out: seat.dead, active: seat.active }"
                    :title="seat.label + (seat.dead ? ' · 已离场' : '')"
                    >{{ index + 1 }}</span
                >
            </div>
        </div>
        <template v-else>
            <div
                v-for="(name, index) in names"
                :key="name"
                class="team"
                :title="game === 'junqi' ? '已知在场兵力' : '在盘子数'"
                :class="{ turn: !snapshot.result && snapshot.activeSide === index }"
            >
                <span
                    class="counter"
                    :style="game === 'junqi' ? { background: armyColors[index] } : undefined"
                    aria-hidden="true"
                    >{{ marks?.[index] }}</span
                >
                <span>{{ name }}</span>
                <b>{{ counts[index] }}</b>
            </div>
            <!-- 连珠按最后一手显示，围棋用当前棋块的实际气数 -->
            <div v-if="game === 'gomoku'" class="chain">
                <span>上一手连珠</span>
                <i
                    v-for="n in snapshot.duo ? 6 : 5"
                    :key="n"
                    :class="{ filled: n <= snapshot.connected }"
                    aria-hidden="true"
                ></i>
                <b>{{ snapshot.connected || 0 }} 子</b>
            </div>
            <div v-if="stone" class="breath">{{ stone }}</div>
        </template>
    </div>
</template>

<script setup>
    import { computed } from 'vue';

    import { armyNames } from '@/utils/games/armyRules';
    import { inspectStones } from '@/utils/games/tableInput';
    import { armyColors } from '@/utils/games/armyArtwork';
    import { squareName } from '@/utils/games/boardCoordinates';

    const props = defineProps({
        game: { type: String, required: true },
        snapshot: { type: Object, required: true },
        social: Boolean
    });
    const MARKS = {
        xiangqi: ['帥', '將'],
        chess: ['♔', '♚'],
        junqi: ['★', '★', '★', '★']
    };

    const marks = computed(() => MARKS[props.game]);
    const names = computed(() => {
        if (props.game === 'junqi') return props.snapshot.four ? armyNames : armyNames.slice(0, 2);
        if (props.game === 'xiangqi') return ['红方', '黑方'];
        if (props.game === 'chess') return ['白方', '黑方'];
        return ['黑子', '白子'];
    });
    const stone = computed(() => {
        if (props.game !== 'go') return '';
        const { board, event, cols, territory } = props.snapshot;
        const at = event?.at;
        if (territory || at == null || !board[at]) return '';
        return squareName('go', at, cols) + ' · ' + inspectStones(board, at).label;
    });
    const standing = computed(() => props.snapshot.board.filter((seat) => !seat.dead).length);
    const counts = computed(() => {
        const totals = names.value.map(() => 0);
        for (const piece of props.snapshot.board) {
            if (piece && piece.side >= 0 && piece.side < totals.length) totals[piece.side]++;
        }
        return totals;
    });
</script>

<style scoped lang="scss">
    .position {
        margin-top: 14px;
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 8px;
        font-size: 13px;
        font-variant-numeric: tabular-nums;
        .team {
            display: flex;
            gap: 7px;
            align-items: center;
            background: var(--ui-base);
            border: 1px solid transparent;
            padding: 7px 9px;
            border-radius: var(--radius);
            b {
                margin-left: auto;
                font-size: 17px;
            }
            &.turn {
                border-color: var(--game-ink);
                background: var(--ui-selected);
            }
        }
        .counter {
            display: grid;
            place-items: center;
            width: 22px;
            height: 22px;
            border-radius: 50%;
            background: radial-gradient(circle at 32% 25%, #575253, #111015 72%);
            box-shadow: 0 1px 2px #20120940;
            font: bold 15px/1 var(--title-font);
        }
        .team:nth-child(2) .counter {
            background: radial-gradient(circle at 32% 25%, #fff, #e8e5da);
            border: 1px solid #c8c2b3;
        }
        &.xiangqi .team .counter {
            border: 1px solid;
            outline: 1px solid;
            outline-offset: -3px;
            color: #a02a1b;
            background: #ffe4af;
            width: 25px;
            height: 25px;
        }
        &.xiangqi .team:nth-child(2) .counter {
            color: #392f24;
        }
        &.chess .team .counter {
            border: 0;
            box-shadow: none;
            background: none;
            font:
                24px/1 'Segoe UI Symbol',
                serif;
            color: var(--game-ink);
        }
        &.junqi .team .counter {
            color: #fff;
            border-radius: 4px;
            border: none;
        }
        .chain,
        .breath {
            grid-column: 1/-1;
            color: var(--game-ink);
        }
        .chain {
            display: flex;
            gap: 5px;
            align-items: center;
            span {
                margin-right: 6px;
            }
            i {
                width: 12px;
                height: 12px;
                border-radius: 50%;
                border: 1px solid var(--ui-line);
                background: var(--ui-panel);
                &.filled {
                    background: var(--game-ink);
                    border-color: var(--game-ink);
                }
            }
            b {
                margin-left: auto;
            }
        }
        .seats {
            grid-column: 1/-1;
            .strength,
            .row {
                display: flex;
                align-items: center;
                justify-content: space-between;
                gap: 3px;
            }
            .strength {
                color: var(--ui-muted);
                margin-bottom: 7px;
                b {
                    color: var(--game-ink);
                }
            }
            .row span {
                min-width: 0;
                flex: 1;
                max-width: 40px;
                line-height: 23px;
                text-align: center;
                background: var(--ui-raised);
                border: 1px solid var(--ui-line);
                border-radius: var(--radius);
                font-size: 12px;
                &.out {
                    opacity: 0.55;
                    text-decoration: line-through;
                }
                &.active {
                    background: var(--game-ink);
                    color: var(--ui-on-accent);
                }
            }
        }
    }
</style>
