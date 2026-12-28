<template>
    <!-- 玩家座位视角、各家方位和动作提示 -->
    <div class="table" :class="{ planar: error && round }">
        <div
            ref="surface"
            class="surface"
            role="img"
            :aria-hidden="!!error"
            aria-label="四人三维麻将牌桌"
        ></div>
        <span
            v-for="(name, seat) in SEATS"
            :key="name"
            :class="['seat', 's' + seat, { active: round?.actor === seat }]"
        >
            {{ name }} <b v-if="round?.dealer === seat">庄</b>
            <b v-if="round?.players[seat].won">已胡</b>
            <small v-else-if="round?.players[seat].missing != null"
                >缺{{ SUITS[round.players[seat].missing] }}</small
            >
        </span>
        <!-- 无 WebGL 时展示同一局的公开牌河、副露和自己的手牌 -->
        <div v-if="error && round" class="flat-table" aria-label="平面麻将牌桌">
            <div v-for="(p, seat) in round.players" :key="seat">
                <b
                    >{{ SEATS[seat] }}
                    <template v-if="seat === round.dealer"> · 庄</template>
                    <template v-if="p.won"> · 已胡</template>
                    <template v-else-if="p.missing != null"> · 缺{{ SUITS[p.missing] }}</template>
                    <template v-if="seat === round.actor"> · 行牌中</template>
                </b>
                <span v-if="p.melds.length"
                    >副露 ·
                    {{
                        p.melds
                            .map((m) =>
                                m.kind === 'closed' && seat !== 0 && !p.won && round.phase !== 'end'
                                    ? '暗杠'
                                    : meldTiles(m).map(tileName).join(' ')
                            )
                            .join(' ／ ')
                    }}</span
                >
                <span
                    >牌河 ·
                    {{
                        p.river
                            .filter((d) => !d.claimed)
                            .map((d) => tileName(d.tile))
                            .join(' ') || '空'
                    }}</span
                >
                <div v-if="seat === 0 && allowed" class="flat-rack" aria-label="你的手牌">
                    <button
                        v-for="(tile, i) in p.hand"
                        :key="i"
                        :disabled="!allowed.includes(tile)"
                        :class="{ recommended: i === recommended }"
                        :aria-pressed="selected === i"
                        type="button"
                        @click="emit('pick', i)"
                    >
                        {{ tileName(tile) }}<small v-if="i === recommended">推荐</small>
                    </button>
                </div>
                <span v-else-if="seat === 0 || p.won || round.phase === 'end'"
                    >手牌 · {{ p.hand.map(tileName).join(' ') }}</span
                >
            </div>
        </div>
        <div v-else-if="error" class="notice">{{ error }}</div>
        <div
            v-if="effect"
            :key="round.number + '-' + round.event.id"
            :class="['effect', round.event.kind]"
            aria-hidden="true"
        >
            <small>{{ SEATS[round.event.seat] }}</small
            ><strong>{{ effect }}</strong>
        </div>

        <!-- 桌面操作独立于画布，键盘和触屏均可响应 -->
        <slot name="actions"></slot>
    </div>
</template>
<script setup>
    import { ref, watch, computed, onMounted, onBeforeUnmount } from 'vue';

    import { SEATS, SUITS, tileName, meldTiles } from '@/utils/mahjong/tiles';
    import { createTable } from '@/services/mahjong/tableScene';

    const props = defineProps({
        round: { type: Object, default: null },
        art: { type: Array, required: true },
        selected: { type: Number, default: null },
        recommended: { type: Number, default: null },
        allowed: { type: Array, default: null }
    });
    const surface = ref(null);
    const error = ref('');
    let table;
    const emit = defineEmits(['pick']);
    const effect = computed(() => {
        const e = props.round?.event;
        if (!e) return '';
        if (e.kind === 'win') return e.text.includes('自摸') ? '自摸' : '胡';
        if (e.kind === 'chow') return '吃';
        if (e.kind === 'kong') return '杠';
        if (e.kind === 'pong') return '碰';
        if (e.kind === 'drawEnd') return '流局';
        return '';
    });
    watch(
        () => [props.round, props.selected, props.recommended, props.allowed],
        () => table?.update(props.round, props.selected, props.recommended, props.allowed),
        { flush: 'post' }
    );
    onMounted(() => {
        try {
            table = createTable(surface.value, props.art, (tile) => emit('pick', tile));
            table.update(props.round, props.selected, props.recommended, props.allowed);
        } catch {
            error.value = '此设备无法绘制 3D 牌桌，可在「回合操作」中选牌并出牌。';
        }
    });
    onBeforeUnmount(() => table?.dispose());
</script>
<style scoped lang="scss">
    .table {
        position: relative;
        container-type: inline-size;
        min-height: 0;
        height: 100%;
        overflow: hidden;
        background: var(--ui-backdrop);
        .surface {
            // 材质中的木框和铜饰色独立于浅色茶室界面。
            --ui-base: #113e34;
            --ui-panel: #1c4d43;
            --ui-raised: #4c3023;
            --ui-line: #745036;
            --ui-muted: #d7e7d4;
            --ui-contact: #ffc764;
            --ui-accent: #a1eac3;
            position: absolute;
            inset: 0;
            background: url('@/assets/mahjong/teaRoom.webp') center top / cover;
            :deep(canvas) {
                display: block;
                width: 100%;
                height: 100%;
            }
        }
        .seat {
            position: absolute;
            padding: 3px 9px;
            border: 1px solid var(--ui-line);
            border-radius: 3px;
            background: var(--ui-panel);
            color: var(--ui-muted);
            box-shadow: 0 2px 6px #2e201533;
            font-size: 12px;
            pointer-events: none;
            &.active {
                border-color: var(--ui-accent);
                background: var(--ui-selected);
                color: var(--ui-accent);
            }
            b {
                color: var(--ui-contact);
            }
        }
        .s0,
        .s2 {
            left: 50%;
            transform: translateX(-50%);
            @container (max-width: 560px) {
                left: 1%;
                transform: none;
            }
        }
        .s0 {
            bottom: 1%;
        }
        .s1 {
            right: 1%;
            top: 48%;
        }
        .s2 {
            top: 2%;
        }
        .s3 {
            left: 1%;
            top: 48%;
        }
        &.planar .seat {
            display: none;
        }
        &.planar :slotted(.table-actions) {
            bottom: 6px;
        }
        .flat-table {
            position: absolute;
            inset: 8% 8% 84px;
            display: grid;
            grid-template-columns: repeat(2, minmax(0, 1fr));
            gap: 8px;
            align-content: start;
            @container (max-width:560px) {
                inset: 6px 6px 62px;
                grid-template-columns: minmax(0, 1fr);
            }
            overflow: auto;
            background: var(--ui-panel);
            border: 1px solid var(--ui-line);
            border-radius: 6px;
            padding: 8px;
            font-size: 12px;
            > div {
                display: grid;
                gap: 4px;
                align-content: start;
                background: var(--ui-raised);
                border-radius: 6px;
                padding: 6px;
                &:first-child {
                    grid-column: 1/-1;
                    background: var(--ui-selected);
                }
            }
            .flat-rack {
                display: flex;
                flex-wrap: wrap;
                gap: 4px;
                button {
                    color: var(--ui-text);
                    border: 1px solid var(--ui-line);
                    border-radius: 3px;
                    background: var(--ui-panel);
                    min-height: 36px;
                    min-width: 36px;
                    padding: 4px 6px;
                    cursor: pointer;
                    &.recommended {
                        color: var(--ui-contact);
                        border-color: currentColor;
                    }
                    &[aria-pressed='true'] {
                        box-shadow: inset 0 -3px var(--ui-accent);
                    }
                    &:disabled {
                        opacity: 0.45;
                        cursor: default;
                    }
                    small {
                        margin-left: 3px;
                    }
                }
            }
            b {
                color: var(--ui-accent);
            }
            span {
                overflow-wrap: anywhere;
            }
        }
        .notice,
        .effect {
            position: absolute;
            top: 50%;
            left: 50%;
            transform: translate(-50%, -50%);
            background: var(--ui-panel);
            padding: 10px;
            border-radius: 9px;
            color: var(--ui-text);
        }
        .effect {
            pointer-events: none;
            display: grid;
            justify-items: center;
            min-width: 74px;
            background: var(--ui-panel);
            box-shadow: 0 3px 10px #2417042e;
            animation: seal 1.6s both;
            small {
                font-size: 12px;
            }
            strong {
                font:
                    bold clamp(32px, 5vw, 62px) KaiTi,
                    serif;
                color: var(--ui-accent);
                text-shadow: 1px 3px var(--ui-base);
            }
            &.win {
                strong {
                    color: var(--ui-contact);
                }
            }
        }
    }
    @keyframes seal {
        0% {
            opacity: 0;
            transform: translate(-50%, -50%) scale(1.7);
        }
        18%,
        70% {
            opacity: 1;
            transform: translate(-50%, -50%) scale(1);
        }
        100% {
            opacity: 0;
        }
    }
    @media (prefers-reduced-motion: reduce) {
        .table .effect {
            animation: none;
        }
    }
</style>
