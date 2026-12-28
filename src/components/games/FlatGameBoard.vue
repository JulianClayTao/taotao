<template>
    <!-- 与三维桌共用盘面纹理，透明格子保留独立的键盘焦点 -->
    <div ref="viewport" class="board-window" :class="{ enlarged }">
        <div
            ref="board"
            class="flat-board"
            :class="[
                game.id,
                {
                    fast,
                    rotated: snapshot.rotated,
                    four: snapshot.four
                }
            ]"
            :style="grid"
        >
            <canvas ref="surface" aria-hidden="true"></canvas>
            <button
                v-for="(piece, i) in snapshot.board"
                :key="i"
                class="cell"
                :data-at="i"
                :aria-label="describeSquare(game.id, snapshot, i)"
                :disabled="!!stations && !stations.has(i)"
                :aria-hidden="!!stations && !stations.has(i)"
                :style="piece && game.id === 'junqi' ? { '--army-color': armyColor(piece) } : null"
                :class="{
                    lit: targets.includes(i),
                    opponent: piece?.side === 1,
                    follow: suggestion?.follow === i,
                    threatened: suggestion?.danger?.includes(i),
                    aligned: suggestion?.chain?.includes(i),
                    chosen: selected === i,
                    recommended: suggestion?.source === i || suggestion?.target === i,
                    last: snapshot.event?.at === i,
                    dead: piece?.dead,
                    hidden: piece?.hidden,
                    disclosed: piece?.shown,
                    capture: animate && !fast && snapshot.captured?.includes(i),
                    won: snapshot.line?.includes(i)
                }"
                @click="emit('pick', i)"
            >
                <b
                    v-if="piece"
                    :key="movements.has(i) ? snapshot.event.serial : 'still'"
                    class="token"
                    :class="{
                        travel: movements.has(i) && !snapshot.route,
                        reveal: movements.has(i) && snapshot.reveal?.at === i
                    }"
                    :style="movements.get(i)"
                    >{{ renderAction.label(piece) }}</b
                >
                <i
                    v-if="marks.has(i)"
                    class="point-mark"
                    :class="[
                        marks.get(i),
                        {
                            pulse:
                                animate &&
                                !fast &&
                                (snapshot.checked === i ||
                                    snapshot.sealed?.includes(i) ||
                                    (piece &&
                                        ['控站', '制霸', '潜入', '破围'].includes(
                                            snapshot.event?.effect
                                        )))
                        }
                    ]"
                    aria-hidden="true"
                ></i>
                <i v-if="snapshot.couriers?.includes(i)" class="courier" aria-hidden="true"></i>
                <i
                    v-if="animate && snapshot.event?.at === i"
                    :key="snapshot.event.serial"
                    class="shock"
                    aria-hidden="true"
                ></i>
            </button>

            <!-- 铁路按沿途站点标示，四国棋盘的空角不画捷径 -->
            <svg
                v-if="railPath"
                class="rail"
                :class="{ advice: suggestion?.route }"
                :viewBox="'0 0 ' + grid['--columns'] + ' ' + grid['--rows']"
                aria-hidden="true"
            >
                <path :d="railPath" />
            </svg>

            <!-- 五子棋终盘沿实际成线方向贯穿落点 -->
            <svg
                v-if="winningPath"
                class="streak"
                :viewBox="'0 0 ' + snapshot.cols + ' ' + snapshot.rows"
                aria-hidden="true"
            >
                <path :d="winningPath" pathLength="1" />
            </svg>
        </div>
    </div>

    <!-- 大棋盘可局部查看，用触屏滑动或滚动条移动视野 -->
    <button
        v-if="snapshot.cols >= 13 || game.id === 'junqi'"
        class="zoom"
        :aria-pressed="enlarged"
        @click="renderAction.zoom"
    >
        {{ enlarged ? '查看全盘' : '放大棋盘' }}
    </button>
</template>

<script setup>
    import { ref, watch, computed, nextTick, onMounted } from 'vue';

    import { fieldMarks, pieceGlyph } from '@/utils/games/fieldMarks';
    import { armyColor } from '@/utils/games/armyArtwork';
    import { boardMap } from '@/utils/games/tableArtwork';
    import { describeSquare } from '@/utils/games/boardCoordinates';

    const props = defineProps({
        game: { type: Object, required: true },
        snapshot: { type: Object, required: true },
        targets: { type: Array, required: true },
        stations: Map,
        inspection: Object,
        suggestion: Object,
        animate: Boolean,
        fast: Boolean,
        selected: [Number, String]
    });
    const CHESS = { k: '♚', q: '♛', r: '♜', b: '♝', n: '♞', p: '♟' };
    const viewport = ref(null);
    const enlarged = ref(false);
    const board = ref(null);
    const surface = ref(null);
    const emit = defineEmits(['pick']);
    const marks = computed(() => fieldMarks(props.snapshot, props.inspection));
    const winningPath = computed(() => {
        const { line, cols } = props.snapshot;
        if (!line?.length) return '';
        const point = (i) => (i % cols) + 0.5 + ' ' + (Math.floor(i / cols) + 0.5);
        return 'M' + point(line[0]) + ' L' + point(line.at(-1));
    });
    const railPath = computed(() => {
        const path = props.suggestion?.route ?? props.snapshot.route;
        if (!path) return '';
        return 'M' + path.map((i) => renderAction.point(i).join(' ')).join(' L');
    });
    const movements = computed(() => {
        const paths = new Map();
        const { event, rookMove } = props.snapshot;
        if (!props.animate || props.fast || !Number.isInteger(event?.from)) return paths;
        const moves = [event];
        if (rookMove) moves.push(rookMove);
        if (props.game.id === 'junqi' && event.effect === '布阵') {
            moves.push({ from: event.at, at: event.from });
        }
        for (const { from, at } of moves) {
            if (!Number.isInteger(at)) continue;
            paths.set(at, renderAction.offset(from, at));
        }
        return paths;
    });
    const grid = computed(() => {
        const { cols, rows } = props.snapshot;
        if (props.snapshot.rotated) return { '--columns': rows, '--rows': cols };
        return { '--columns': cols, '--rows': rows };
    });

    watch(
        () => [props.snapshot, props.fast, props.animate],
        ([state], previous, cleanup) => {
            if (!state.route || props.fast || !props.animate) return;
            if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
            const cell = board.value?.querySelectorAll('.cell')[state.event.at];
            const token = cell?.querySelector('.token');
            if (!token?.animate) return;
            const steps = state.route.map((at) => {
                const delta = renderAction.offset(at, state.event.at);
                return {
                    transform: 'translate(' + delta['--dx'] + ',' + delta['--dy'] + ')',
                    zIndex: 4
                };
            });
            const travel = token.animate(steps, { duration: 460, easing: 'ease-in-out' });
            cleanup(() => travel.cancel());
        },
        { flush: 'post' }
    );

    onMounted(() => renderAction.paint());

    const renderAction = {
        point(i) {
            const { cols, rotated, rows } = props.snapshot;
            const x = (i % cols) + 0.5;
            const y = Math.floor(i / cols) + 0.5;
            return rotated ? [rows - y, x] : [x, y];
        },

        offset(from, at) {
            const [x, y] = renderAction.point(from);
            const [toX, toY] = renderAction.point(at);
            // 棋子有 6% 内缩，将网格位移换算为棋子自身宽高的百分比。
            return {
                '--dx': ((x - toX) * 100) / 0.88 + '%',
                '--dy': ((y - toY) * 100) / 0.88 + '%'
            };
        },

        async zoom() {
            enlarged.value = !enlarged.value;
            await nextTick();
            if (!enlarged.value) {
                viewport.value?.scrollTo(0, 0);
                return;
            }
            renderAction.locate({
                target:
                    props.selected ??
                    props.suggestion?.source ??
                    props.suggestion?.target ??
                    props.snapshot.event?.at
            });
        },

        locate({ source, target }) {
            const host = viewport.value;
            if (!host || !enlarged.value) return;
            const focus = target ?? source;
            const token = Number.isInteger(focus)
                ? board.value.querySelectorAll('.cell')[focus]
                : null;
            let x = host.scrollWidth / 2;
            let y = props.snapshot.four ? host.scrollHeight : host.scrollHeight / 2;
            if (token) {
                x = token.offsetLeft + token.clientWidth / 2;
                y = token.offsetTop + token.clientHeight / 2;
            }
            host.scrollTo(x - host.clientWidth / 2, y - host.clientHeight / 2);
        },

        label(piece) {
            if (props.game.id === 'chess') return CHESS[piece.type];
            return pieceGlyph(piece);
        },

        paint() {
            const { cols, rows } = props.snapshot;
            const { id, accent } = props.game;
            const map = boardMap(id, cols, rows, accent, undefined, props.snapshot);
            const canvas = surface.value;
            const ctx = canvas.getContext('2d');
            const rotate = props.snapshot.rotated;
            canvas.width = rotate ? map.image.height : map.image.width;
            canvas.height = rotate ? map.image.width : map.image.height;
            if (rotate) {
                ctx.translate(canvas.width, 0);
                ctx.rotate(Math.PI / 2);
            }
            ctx.drawImage(map.image, 0, 0);
            map.dispose();
        }
    };

    defineExpose({ locate: renderAction.locate });
</script>

<style scoped lang="scss">
    .board-window {
        position: absolute;
        inset: 0;
        &.enlarged {
            inset: 30px 4px 36px;
            overflow: auto;
            overscroll-behavior: contain;
            touch-action: pan-x pan-y;
            scrollbar-color: var(--trim) var(--ui-panel);
            .flat-board {
                position: relative;
                width: max(
                    calc(var(--columns) * 43px),
                    min(155cqw, (155cqh - 74px) * var(--columns) / var(--rows))
                );
                height: auto;
                aspect-ratio: var(--columns) / var(--rows);
            }
        }
    }
    .zoom {
        position: absolute;
        right: 8px;
        bottom: 6px;
        z-index: 2;
        padding: 6px 9px;
        font-size: 11px;
        border-radius: min(7px, var(--radius));
        background: var(--ui-panel);
        color: var(--ui-text);
        border: 1px solid var(--trim);
        cursor: pointer;
        &[aria-pressed='true'] {
            color: var(--game-ink);
            border-color: currentColor;
        }
    }
    .flat-board {
        position: absolute;
        inset: 0;
        width: min(94cqw, (100cqh - 74px) * var(--columns) / var(--rows));
        height: min(94cqw * var(--rows) / var(--columns), 100cqh - 74px);
        margin: auto;
        display: grid;
        grid-template-columns: repeat(var(--columns), minmax(0, 1fr));
        grid-template-rows: repeat(var(--rows), minmax(0, 1fr));
        box-shadow:
            0 14px 30px #0007,
            0 0 0 4px var(--focus-dark),
            0 0 0 5px var(--trim);
        border-radius: 3px;
        container-type: size;
        canvas {
            position: absolute;
            inset: 0;
            width: 100%;
            height: 100%;
            pointer-events: none;
        }
        .rail,
        .streak {
            position: absolute;
            width: 100%;
            height: 100%;
            inset: 0;
            z-index: 2;
            pointer-events: none;
        }
        .rail {
            stroke: #ffd781;
            stroke-linecap: round;
            stroke-dasharray: 0.17 0.16;
            stroke-width: 0.085;
            fill: none;
            opacity: 0.7;
            &.advice {
                opacity: 1;
                stroke: #ffe19b;
                stroke-width: 0.12;
                filter: drop-shadow(0 1px 1px #402511);
            }
        }
        .streak {
            path {
                stroke: #fff2ad;
                stroke-width: 0.128;
                stroke-linecap: round;
                filter: drop-shadow(0 0 0.09px #d26318);
                stroke-dasharray: 1;
            }
        }
        &:not(.fast) .streak path {
            animation: draw-line 0.52s ease-out both;
        }
        .cell {
            position: relative;
            display: grid;
            place-items: center;
            cursor: pointer;
            color: var(--ui-text);
            font-size: clamp(10px, 4cqw, 18px);
            padding: 0;
            background: transparent;
            border: 0;
            min-width: 0;
            &:focus-visible,
            &:hover {
                outline: 2px solid #fbdf8c;
                z-index: 2;
            }
            &:disabled {
                visibility: hidden;
            }
            &.opponent .point-mark:is(.first-stone, .second-stone) {
                background: #302830;
            }
            .token ~ .point-mark:is(.hill, .outpost)::before {
                display: none;
            }
            .courier {
                position: absolute;
                inset: 10% 8% auto auto;
                width: 14%;
                aspect-ratio: 1;
                border-radius: 50%;
                background: #fff1b9;
                box-shadow: 0 0 0 1.5px #6e4115;
                z-index: 2;
            }
            .point-mark {
                width: 54%;
                height: 54%;
                position: absolute;
                display: grid;
                place-items: center;
                pointer-events: none;
                &.hill {
                    width: 93%;
                    height: 93%;
                    box-shadow:
                        inset 0 0 0 2px #ffc855,
                        inset 0 0 12px #df982d69;
                    border-radius: 6%;
                    &::before {
                        content: '';
                        position: absolute;
                        width: 18%;
                        height: 18%;
                        background: #ffc855;
                        transform: rotate(45deg);
                    }
                }
                &.advance,
                &.defend {
                    width: 53%;
                    height: 19%;
                    top: 3%;
                    background: #0fc9a3;
                    clip-path: polygon(0 70%, 50% 0, 100% 70%, 94% 100%, 50% 49%, 6% 100%);
                }
                &.defend {
                    top: auto;
                    bottom: 3%;
                    background: #f35344;
                    transform: rotate(180deg);
                }
                &.first-stone,
                &.second-stone {
                    width: 13%;
                    height: 13%;
                    border-radius: 50%;
                    background: #fff5cd;
                }
                &.second-stone {
                    transform: translateX(-80%);
                    &::after {
                        content: '';
                        position: absolute;
                        inset: 0;
                        transform: translateX(160%);
                        border-radius: 50%;
                        background: inherit;
                    }
                }
                &.zone,
                &.eye,
                &.anchor {
                    border: 2px solid #32eadd;
                    border-radius: 50%;
                    box-shadow: 0 0 0 1px #23424788;
                }
                &.eye,
                &.anchor {
                    border-color: #ff8440;
                    width: 76%;
                    height: 76%;
                }
                &.chain,
                &.liberty {
                    border-radius: 50%;
                    background: #27ffce;
                    width: 37%;
                    height: 37%;
                    box-shadow:
                        0 0 0 1.5px #174746,
                        0 0 6px #60ffef;
                }
                &.chain {
                    width: 80%;
                    height: 80%;
                    background: transparent;
                    border: 2px solid #1beec7;
                }
                &[class*='outpost'] {
                    width: 98%;
                    height: 98%;
                    border: 2px solid currentColor;
                    color: #ffe391;
                    border-radius: 50%;
                    box-shadow: 0 0 7px currentColor;
                    &.outpost-blue {
                        color: #64d4ff;
                    }
                    &.outpost-red {
                        color: #ff8464;
                    }
                    &.outpost::before {
                        content: '';
                        width: 38%;
                        height: 38%;
                        background: currentColor;
                        transform: rotate(45deg);
                    }
                }
                &.pulse {
                    animation: target-flash 0.64s ease-out;
                }
                &.checked {
                    width: 93%;
                    height: 93%;
                    border-radius: 50%;
                    outline: 3px solid #ff5031;
                    box-shadow:
                        inset 0 0 12px #ff50186e,
                        0 0 0 5px #ffd887;
                }
                &.forbidden {
                    &::before,
                    &::after {
                        position: absolute;
                        content: '';
                        width: 110%;
                        height: 15%;
                        background: #ff6358;
                        border-radius: 2px;
                        transform: rotate(45deg);
                        box-shadow: 0 0 4px #2e0c1299;
                    }
                    &::after {
                        transform: rotate(-45deg);
                    }
                }
                &.black-area,
                &.white-area {
                    width: 31%;
                    height: 31%;
                    background: #182329;
                    box-shadow: 0 1px 2px #514335;
                }
                &.white-area {
                    background: #fff9ee;
                }
            }
            &.follow::after,
            &.threatened::after,
            &.aligned::after {
                content: '';
                display: grid;
                place-items: center;
                position: absolute;
                inset: 11%;
                z-index: 2;
                border: 2px dashed #ffe195;
                border-radius: 50%;
                pointer-events: none;
                box-shadow: 0 0 0 2px #11233170;
            }
            &.follow::after {
                content: '2';
                background: #243046ca;
                color: #fff4c7;
                font: 700 clamp(10px, 3.7cqw, 18px)/1 var(--arcade-mono);
            }
            &.threatened::after {
                border-color: #ff6440;
                box-shadow:
                    inset 0 0 4px #972929ab,
                    0 0 0 2px #52162480;
            }
            &.aligned::after {
                border-style: solid;
                border-color: #62ffea;
            }
            &.capture::after {
                position: absolute;
                content: '';
                inset: 10%;
                border: 3px solid #fff5ca;
                border-radius: 50%;
                animation: capture 0.64s ease-out both;
            }
            .token {
                display: grid;
                place-items: center;
                position: absolute;
                inset: 6%;
                pointer-events: none;
                font-weight: bold;
                line-height: 1;
                &.travel.reveal {
                    animation: unveil 0.52s ease-out;
                }
                &.travel {
                    z-index: 4;
                    animation: travel 0.38s cubic-bezier(0.2, 0.75, 0.2, 1);
                }
            }
            &.lit::before,
            &.chosen::before,
            &.last::before,
            &.won::before,
            &.recommended::before {
                content: '';
                position: absolute;
                inset: 2%;
                outline: 2px solid #67f1e6;
                border-radius: 50%;
                box-shadow: 0 0 0 3px #142f3894;
                background: #7aecd633;
                z-index: 1;
                pointer-events: none;
            }
            &.last::before {
                outline: 2px solid var(--game-ink);
                background: transparent;
            }
            &.chosen::before {
                outline-color: #ffffff;
            }
            &.won::before,
            &.recommended::before {
                outline: 2px solid #ffdf83;
                box-shadow:
                    0 0 0 3px #523307,
                    inset 0 0 10px #ffd96885;
                background: #ffc04c25;
            }
            &.recommended::after,
            .shock {
                content: '';
                position: absolute;
                inset: 3%;
                z-index: 2;
                border-radius: 50%;
                border: 2px solid #ffdc83;
                animation: sonar 1.6s ease-out 2;
                pointer-events: none;
            }
            .shock {
                border-color: var(--game-ink);
                animation: sonar 0.54s ease-out both;
            }
        }
        &.fast .cell .shock {
            animation-duration: 0.14s;
        }
        &.go,
        &.gomoku {
            .cell.last:not(.recommended)::before {
                inset: 35%;
                background: #142028;
            }
            .token {
                color: transparent;
                border-radius: 50%;
                background: radial-gradient(circle at 33% 28%, #516271, #060b10 65%);
                box-shadow: 0 2px 3px #0007;
            }
            .opponent .token {
                background: radial-gradient(circle at 33% 28%, white, #cdd4d3 75%);
            }
            .dead .token {
                opacity: 0.35;
                &::after {
                    content: '×';
                    color: #ff6356;
                    position: absolute;
                    font-size: 1.5em;
                }
            }
        }
        &.xiangqi {
            .token {
                border-radius: 50%;
                color: #a92e28;
                background: linear-gradient(#ffebbf, #eab777);
                box-shadow:
                    0 2px 1px #95602e,
                    0 3px 5px #36200866;
                outline: 1px solid currentColor;
                outline-offset: -3px;
                font:
                    bold 5.6cqw 'KaiTi',
                    serif;
            }
            .opponent .token {
                color: #292d2b;
            }
            .hidden .token {
                color: #ffe19d;
                background: radial-gradient(#a74337, #702221);
                outline-style: dashed;
            }
            .hidden.opponent .token {
                color: #c7eaef;
                background: radial-gradient(#314354, #182634);
            }
        }
        &.chess {
            .token {
                font:
                    9.5cqw/1 'Segoe UI Symbol',
                    'DejaVu Sans',
                    serif;
                color: #fff3d4;
                text-shadow: 0 2px 2px #161421;
                -webkit-text-stroke: 0.25px #282530;
            }
            .opponent .token {
                color: #202731;
                text-shadow: 0 1px 1px #fff6bf;
            }
        }
        &.junqi {
            &.rotated {
                grid-auto-flow: column;
                direction: rtl;
            }
            &:not(.rotated, .four) .token {
                font-size: 7cqw;
            }
            &.four .token {
                font-size: 2.1cqw;
                outline-offset: -1px;
            }
            .disclosed .token::after {
                content: '';
                position: absolute;
                top: 3%;
                right: 3%;
                width: 16%;
                aspect-ratio: 1;
                background: #ffde72;
                border-radius: 50%;
            }
            .token {
                font-size: 2.9cqw;
                background: linear-gradient(#ffffff1a, #0002), var(--army-color);
                color: #fff4cb;
                outline: 1px solid #fff2bd88;
                outline-offset: -3px;
                border-radius: 3px;
                box-shadow: 0 2px 2px #131c18;
            }
            .hidden .token {
                background: linear-gradient(135deg, #fff1, #0004), var(--army-color);
                color: #f3e7ba;
            }
        }
    }
    @keyframes unveil {
        0% {
            transform: translate(var(--dx), var(--dy)) rotateY(180deg);
            filter: brightness(0.3);
        }
        42% {
            transform: translate(calc(var(--dx) * 0.24), calc(var(--dy) * 0.24)) rotateY(90deg)
                scale(1.22);
            filter: brightness(2);
        }
        80% {
            transform: scale(1.1);
        }
    }
    @keyframes target-flash {
        0% {
            transform: scale(1.7);
            filter: brightness(2);
        }
        64% {
            transform: scale(0.87);
        }
    }
    @keyframes travel {
        from {
            transform: translate(var(--dx), var(--dy));
        }
        50% {
            transform: translate(calc(var(--dx) * 0.5), calc(var(--dy) * 0.5)) scale(1.13);
            filter: drop-shadow(0 6px 5px #15223080);
        }
    }
    @keyframes draw-line {
        from {
            stroke-dashoffset: 1;
        }
    }
    @keyframes capture {
        from {
            opacity: 1;
            transform: scale(1);
        }
        to {
            opacity: 0;
            transform: translateY(-140%) scale(0.16);
        }
    }
    @keyframes sonar {
        from {
            transform: scale(0.95);
            opacity: 1;
        }
        to {
            transform: scale(1.55);
            opacity: 0;
        }
    }
    @media (prefers-reduced-motion: reduce) {
        .flat-board .cell .token.travel.reveal,
        .flat-board .cell .point-mark.pulse,
        .flat-board .cell .token.travel,
        .flat-board:not(.fast) .streak path {
            animation: none;
        }
        .flat-board .cell.capture::after,
        .flat-board .cell.recommended::after,
        .flat-board .cell .shock {
            animation: none;
            display: none;
        }
    }
</style>
