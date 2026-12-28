<template>
    <!-- 立绘、席号、阵营和行动焦点采用当前玩家能看到的资料 -->
    <div class="board-window">
        <div
            ref="board"
            class="flat-board social"
            :class="[
                game.id,
                {
                    duel: kingdom && snapshot.cols === 2,
                    siege: !!snapshot.siege,
                    classic: kingdom && snapshot.cols === 5,
                    full: snapshot.cols >= 8
                }
            ]"
            :style="grid"
        >
            <button
                v-for="(piece, i) in snapshot.board"
                :key="i"
                class="cell"
                :data-at="i"
                :aria-label="describeSeat(i, piece)"
                :class="{
                    lit: targets.includes(i),
                    chosen: selected === i,
                    recommended: suggestion?.target === i,
                    last: snapshot.event?.at === i,
                    dead: piece.dead,
                    reference: piece.reference,
                    linked: link && (link.a === i || link.b === i),
                    active: piece.active
                }"
                @click="emit('pick', i)"
            >
                <i
                    class="portrait"
                    :style="seatPortrait(piece, i, snapshot.cols)"
                    aria-hidden="true"
                ></i>
                <em v-if="seatBadge(piece)">{{ seatBadge(piece) }}</em>
                <em v-else-if="link && (link.a === i || link.b === i)" class="link">
                    {{ link.source || '比对'
                    }}<template v-if="link.source"> · {{ link.same ? '同' : '异' }}</template>
                </em>
                <b>{{ piece.label }}</b>
                <span v-if="snapshot.strategy?.active[i]" class="pending">
                    <MoveEmblem game="kingdoms" :name="snapshot.strategy.active[i]" />
                    {{ snapshot.strategy.active[i] }} · 待触发
                </span>
                <span>{{ piece.sub }}</span>
                <small :title="piece.note">{{ piece.note }}</small>
                <i
                    v-if="animate && !fast && snapshot.event?.at === i"
                    :key="snapshot.event.serial"
                    class="shock"
                    aria-hidden="true"
                ></i>
            </button>
        </div>
    </div>

    <!-- 手牌保留同一实体编号，横向滚动可查看长手牌 -->
    <div v-if="kingdom && snapshot.hand.length" ref="rack" class="flat-hand" aria-label="你的手牌">
        <button
            v-for="card in snapshot.hand"
            :key="card.id"
            :title="card.source + ' · ' + cardRule(card.name)"
            :aria-description="cardRule(card.name)"
            :aria-label="card.source"
            :disabled="!playable?.includes(card.source)"
            :class="{
                chosen: card.source === selected,
                recommended: card.source === suggestion?.source
            }"
            @click="emit('card', card.source)"
        >
            <KingdomCardFace :card="card" />
        </button>
    </div>
</template>

<script setup>
    import { ref, computed, onMounted, onBeforeUnmount } from 'vue';

    import MoveEmblem from './MoveEmblem.vue';
    import KingdomCardFace from './KingdomCardFace.vue';

    import { cardRule } from '@/config/kingdomsDeck';
    import { seatPortrait } from '@/utils/games/portraits';
    import { seatBadge, describeSeat } from '@/utils/games/fieldMarks';

    const props = defineProps({
        game: { type: Object, required: true },
        snapshot: { type: Object, required: true },
        targets: { type: Array, required: true },
        playable: Array,
        suggestion: Object,
        link: Object,
        animate: Boolean,
        fast: Boolean,
        selected: [Number, String]
    });
    const board = ref(null);
    const rack = ref(null);
    let observer;
    const emit = defineEmits(['pick', 'seats', 'card']);
    const kingdom = computed(() => props.game.id === 'kingdoms');
    const grid = computed(() => {
        const count = props.snapshot.cols;
        let columns = 3;
        if ([2, 4].includes(count)) columns = 2;
        if ([8, 12].includes(count)) columns = 4;
        return { '--columns': columns, '--rows': Math.ceil(count / columns) };
    });

    onMounted(() => {
        if (kingdom.value) {
            observer = new ResizeObserver(renderAction.measure);
            observer.observe(board.value);
        }
    });
    onBeforeUnmount(() => observer?.disconnect());

    const renderAction = {
        locate({ source }) {
            if (!rack.value) return;
            const index = props.snapshot.hand.findIndex((card) => card.source === source);
            const card = rack.value.children[index];
            if (card)
                rack.value.scrollLeft =
                    card.offsetLeft + (card.clientWidth - rack.value.clientWidth) / 2;
        },

        measure() {
            if (!board.value) return;
            const area = board.value.parentElement.getBoundingClientRect();
            if (!area.width || !area.height) return;
            const points = Array.from(board.value.children, (item) => {
                const rect = item.getBoundingClientRect();
                return {
                    x: ((rect.left + rect.width / 2 - area.left) * 100) / area.width,
                    y: ((rect.top + rect.height / 2 - area.top) * 100) / area.height
                };
            });
            emit('seats', points);
        }
    };

    defineExpose({ locate: renderAction.locate });
</script>

<style scoped lang="scss">
    .board-window {
        position: absolute;
        inset: 0;
    }
    .flat-board.social {
        position: absolute;
        display: grid;
        grid-template-columns: repeat(var(--columns), minmax(0, 1fr));
        grid-template-rows: repeat(var(--rows), minmax(0, 1fr));
        margin: auto;
        container-type: size;
        width: auto;
        height: auto;
        inset: 36px 3%;
        gap: 6px;
        box-shadow: none;
        .cell {
            overflow: hidden;
            position: relative;
            cursor: pointer;
            color: var(--ui-text);
            font-size: clamp(10px, 4cqw, 18px);
            min-width: 0;
            &:focus-visible,
            &:hover {
                outline: 2px solid #fbdf8c;
                outline-offset: 1px;
                z-index: 2;
            }
            &.chosen,
            &.last {
                outline: 1px solid var(--game-ink);
                outline-offset: -4px;
            }
            &.recommended::before {
                content: '';
                position: absolute;
                inset: 3px;
                outline: 2px solid #ffdf83;
                background: #ffdf8322;
                box-shadow: inset 0 0 12px #ffd96885;
                pointer-events: none;
                z-index: 1;
            }
            display: grid;
            place-items: center;
            align-content: center;
            background: linear-gradient(
                155deg,
                color-mix(in srgb, var(--ui-raised) 86%, transparent),
                var(--ui-base)
            );
            box-shadow:
                0 7px 20px #060e1777,
                inset 0 1px 1px #ffffff18;
            border: 1px solid var(--trim);
            border-bottom: 3px solid var(--ui-contact);
            border-radius: 5px;
            padding: 3px;
            gap: 2px;
            line-height: 1.4;
            &::before,
            &::after,
            .shock {
                border-radius: 4px;
            }
            em {
                position: absolute;
                top: 2px;
                right: 2px;
                padding: 2px 5px;
                background: #ffd48d;
                color: #382412;
                font: 700 11px/1.3 serif;
                z-index: 1;
                border-radius: 3px;
            }
            &.recommended::after,
            .shock {
                content: '';
                position: absolute;
                inset: 4px;
                border: 2px solid #ffdc83;
                animation: seat-glow 1.5s ease-out 2;
                pointer-events: none;
            }
            .shock {
                animation: seat-glow 0.55s ease-out both;
            }
            em.link {
                color: #112821;
                background: var(--game-ink);
            }
            &.linked,
            &.reference {
                box-shadow: inset 0 0 24px color-mix(in srgb, var(--game-ink) 20%, transparent);
                border-color: var(--ui-contact);
            }
            &.active,
            &.lit {
                border-color: var(--game-ink);
                background: var(--ui-selected);
            }
            &.dead {
                filter: grayscale(1);
                opacity: 0.62;
            }
            small {
                max-width: 100%;
                white-space: nowrap;
                overflow: hidden;
                text-overflow: ellipsis;
            }
            span,
            small {
                color: var(--ui-muted);
                font-size: clamp(10px, 2.5cqw, 13px);
            }
            .portrait {
                display: block;
                width: clamp(28px, calc(33cqh - 68px), 18cqw);
                aspect-ratio: 1;
                border-radius: 50%;
                background: url('@/assets/arcade/portraits.webp') 0 0 / 400% 500%;
            }
        }
        &.kingdoms {
            bottom: clamp(98px, 34cqh, 163px);
            &.duel {
                width: min(90%, 720px);
                align-items: center;
                gap: clamp(18px, 6cqw, 72px);
                .cell {
                    --banner: #ff926d;
                    height: min(92cqh, 316px);
                    border-color: color-mix(in srgb, var(--banner) 64%, var(--ui-panel));
                    border-radius: 10px 10px 26% 26% / 10px 10px 12% 12%;
                    background:
                        radial-gradient(
                            ellipse at 50% -40%,
                            color-mix(in srgb, var(--banner) 39%, transparent),
                            transparent 71%
                        ),
                        linear-gradient(110deg, var(--ui-raised), var(--ui-base));
                    box-shadow:
                        inset 0 0 0 4px var(--ui-base),
                        inset 0 0 0 5px color-mix(in srgb, var(--banner) 30%, transparent),
                        0 16px 27px #01060975;
                    &:nth-of-type(2) {
                        --banner: #c6b2e3;
                    }
                    &.active,
                    &.lit {
                        border-color: var(--game-ink);
                        box-shadow:
                            0 0 0 2px var(--ui-base),
                            0 0 0 3px var(--game-ink),
                            inset 0 0 32px #ffdf8a45;
                    }
                    .portrait {
                        width: min(31cqw, 38cqh, 141px);
                        border: 3px double var(--banner);
                        box-shadow:
                            0 0 0 5px #132331ac,
                            0 6px 18px #0008;
                        margin-bottom: min(8px, 1.4cqh);
                    }
                    b {
                        font:
                            700 clamp(14px, 5cqh, 23px)/1.35 'Songti SC',
                            serif;
                        color: var(--banner);
                        letter-spacing: 0.14em;
                    }
                    small {
                        max-width: 90%;
                    }
                    .pending {
                        display: flex;
                        align-items: center;
                        color: #ffdc88;
                        gap: 5px;
                        font-size: 12px;
                    }
                }
            }
            &.classic .cell:first-of-type {
                grid-row: 1 / 3;
                .portrait {
                    display: block;
                    width: min(17cqw, 42cqh);
                }
            }
            &.siege {
                width: min(83%, 730px);
                left: 0;
                right: 0;
                margin: auto;
                align-items: center;
                gap: clamp(8px, 2cqw, 24px);
                .cell {
                    height: min(70cqh, 290px);
                    min-height: 116px;
                    border-radius: 8px;
                    border: 1px solid #d8a15c;
                    border-bottom-width: 3px;
                    background: linear-gradient(180deg, #3319179c, #170f17f2);
                    &.lit,
                    &.active {
                        border-color: var(--game-ink);
                        background: linear-gradient(#103443a6, #0b202cf5);
                    }
                    &:nth-of-type(2) {
                        transform: translateY(-6%);
                        border-color: #ff976b;
                        box-shadow:
                            0 8px 20px #270e07b5,
                            inset 0 0 22px #e04f4240;
                    }
                    .portrait {
                        width: min(38cqh, 18cqw);
                        border: 2px solid #e0b56e;
                        box-shadow: 0 2px 15px #0b121c96;
                    }
                }
            }
            .portrait {
                background-image: url('@/assets/arcade/standardGenerals.webp');
                background-size: 400% 700%;
            }
        }
        &.full .cell .portrait {
            width: clamp(25px, calc(100cqh / var(--rows) - 76px), 16cqw);
        }
        @container (max-width:520px) {
            &.kingdoms.siege {
                .cell {
                    height: min(80cqh, 185px);
                    font-size: 12px;
                    line-height: 1.25;
                    .portrait {
                        display: block;
                        width: min(38cqh, 20cqw);
                    }
                    span,
                    small {
                        font-size: 10px;
                    }
                    em {
                        font-size: 10px;
                        padding: 1px 3px;
                    }
                }
            }
            &.full .cell {
                font-size: 12px;
                line-height: 1.23;
                small,
                span {
                    font-size: 10px;
                }
                em {
                    font-size: 10px;
                    padding: 2px;
                }
            }
        }
        @container (max-height: 162px) {
            &.kingdoms.duel .cell .portrait,
            .cell .portrait {
                display: none;
            }
        }
    }
    .flat-hand {
        position: absolute;
        bottom: 31px;
        left: 2%;
        width: 96%;
        padding: 6px 2px 4px;
        display: flex;
        justify-content: safe center;
        gap: 5px;
        overflow-x: auto;
        scrollbar-width: thin;
        button {
            border-radius: 4px;
            background: none;
            border: none;
            padding: 0;
            height: clamp(51px, 21cqh, 115px);
            aspect-ratio: 192 / 272;
            flex: none;
            cursor: pointer;
            canvas {
                width: 100%;
                height: 100%;
            }
            &:disabled {
                opacity: 0.7;
                cursor: default;
            }
            &.recommended {
                outline: 2px solid #ffdf83;
                transform: translateY(-4px);
            }
            &.chosen {
                outline: 2px solid var(--game-ink);
            }
        }
    }
    @keyframes seat-glow {
        from {
            box-shadow: inset 0 0 12px #ffc958af;
            opacity: 0.94;
        }
        to {
            opacity: 0;
        }
    }
    @media (prefers-reduced-motion: reduce) {
        .flat-board.social .cell {
            &.recommended::after,
            .shock {
                display: none;
                animation: none;
            }
        }
    }
</style>
