<template>
    <!-- 三维棋台和无 WebGL 时的可操作棋盘 -->
    <div
        class="table-viewport"
        :class="{ flat: planar, enlarged, studio }"
        @pointermove.passive="renderAction.inspect"
        @pointerleave="renderAction.hideReadout"
        @pointerdown="renderAction.hideReadout"
        @wheel.passive="renderAction.hideReadout"
    >
        <ArenaScenery
            v-if="!studio"
            :game="game"
            :day="game.id === 'werewolf' && !snapshot.night"
            :still="fast"
            :pulse="animate && moment ? snapshot.event?.serial : 0"
        />
        <div ref="host" class="canvas-host" :aria-label="game.name + '三维对局区'"></div>
        <button v-if="!failed" class="switch-view" :disabled="!!cue" @click="emit('switch')">{{
            flat ? '三维视图' : '平面视图'
        }}</button>
        <button
            v-if="!planar && large"
            class="view-zoom"
            :aria-pressed="enlarged"
            title="放大后拖动棋盘可平移"
            @click="renderAction.zoom"
        >
            {{ enlarged ? '查看全盘' : '放大棋盘' }}
        </button>
        <button
            v-if="!planar"
            class="view-reset"
            :class="{ compact: large }"
            aria-label="复位视角"
            title="拖动桌面可环视，点此复位"
            @click="renderAction.reset"
            >{{ large ? '↺' : '复位视角' }}</button
        >

        <!-- 三维席牌联线跟随桌面移动。未比对时不显示阵营结果 -->
        <svg
            v-if="thread"
            aria-hidden="true"
            class="thread"
            :class="{ still: fast, split: link.same === false }"
        >
            <path :d="thread.line" class="shade" />
            <path :d="thread.line" class="strand" pathLength="1" :key="thread.key" />
            <g :transform="renderAction.translate(thread.label)">
                <rect x="-39" y="-10" width="78" height="20" rx="8" />
                <text text-anchor="middle" dominant-baseline="central">{{ thread.title }}</text>
            </g>
        </svg>

        <!-- 小尺寸的圆桌席牌用屏幕文字标名，拖动时跟随三维牌座 -->
        <div v-if="!planar && village.length" class="seat-names" aria-hidden="true">
            <div
                v-for="(point, i) in village"
                :key="i"
                class="nameplate"
                :class="{
                    compact: point.space < 30,
                    dead: point.dead,
                    active: point.active,
                    reference: point.reference,
                    linked: link && (i === link.a || i === link.b),
                    suggested: suggestion?.target === i
                }"
                :style="{ left: point.x + 'px', top: point.y + 'px', width: point.space + 'px' }"
            >
                <span v-if="point.space >= 49">{{ i + 1 }}</span>
                <b>{{ point.label }}</b>
                <small v-if="point.detailed && point.sub !== '在场'">{{ point.sub }}</small>
            </div>
        </div>

        <!-- 推荐路线投影到屏幕坐标，不参与鼠标命中 -->
        <svg v-if="guide && (guide.target || guide.source)" class="guide" aria-hidden="true">
            <path v-if="route" :d="route" class="route-shadow" />
            <path v-if="route" :d="route" class="route" />
            <!-- 虚线标第二落点，红圈标记受影响的位置，描线标示连珠 -->
            <g v-if="guide.follow" :transform="renderAction.translate(guide.follow)" class="follow">
                <circle :r="guide.follow.r * 0.86" />
                <text
                    text-anchor="middle"
                    dominant-baseline="central"
                    :font-size="Math.max(10, guide.follow.r)"
                >
                    2
                </text>
            </g>
            <circle
                v-for="(point, i) in guide.danger"
                :key="'danger-' + i"
                :cx="point.x"
                :cy="point.y"
                :r="point.r * 0.82"
                class="danger"
            />
            <circle
                v-for="(point, i) in guide.chain"
                :key="'line-' + i"
                :cx="point.x"
                :cy="point.y"
                :r="point.r * 0.81"
                class="alignment"
            />
            <g v-if="guide.source" :transform="renderAction.translate(guide.source)">
                <circle :r="guide.source.r" class="origin" />
                <path
                    :transform="'translate(0 ' + (-guide.source.r - 5) + ')'"
                    class="pointer"
                    d="M-7 -8 0 0 7 -8Z"
                />
            </g>
            <g v-if="guide.target" :transform="renderAction.translate(guide.target)">
                <circle class="wave" :r="guide.target.r" />
                <circle class="aim" :r="guide.target.r" />
                <path
                    v-for="i in 4"
                    :key="i"
                    class="pointer"
                    :transform="'rotate(' + i * 90 + ') translate(0 ' + (-guide.target.r - 1) + ')'"
                    d="M-4 -5 0 0 4 -5Z"
                />
            </g>
        </svg>

        <!-- 平面视图与三维桌面共享行动和进度 -->
        <FlatSeats
            v-if="planar && snapshot && game.social"
            ref="flatBoard"
            :game="game"
            :snapshot="snapshot"
            :link="link"
            :suggestion="suggestion"
            :targets="targets"
            :selected="selected"
            :playable="playable"
            :animate="animate"
            :fast="fast"
            @pick="emit('pick', $event)"
            @seats="emit('seats', $event)"
            @card="emit('card', $event)"
        />
        <FlatGameBoard
            v-else-if="planar && snapshot"
            ref="flatBoard"
            :game="game"
            :snapshot="snapshot"
            :suggestion="suggestion"
            :targets="targets"
            :inspection="inspection"
            :selected="selected"
            :stations="stations"
            :animate="animate"
            :fast="fast"
            @pick="emit('pick', $event)"
        />

        <!-- 悬停棋格或长按三维牌座，显示可见资料 -->
        <span
            v-if="readout"
            class="square-readout"
            :class="{ reverse: readout.reverse }"
            :style="{ left: readout.x + 'px', top: readout.y + 'px' }"
            aria-hidden="true"
            >{{ readout.text }}</span
        >
    </div>
</template>

<script setup>
    import { ref, watch, computed, onMounted, shallowRef, onBeforeUnmount } from 'vue';

    import FlatSeats from './FlatSeats.vue';
    import ArenaScenery from './ArenaScenery.vue';
    import FlatGameBoard from './FlatGameBoard.vue';

    import { cardRule } from '@/config/kingdomsDeck';
    import { armyLayout } from '@/utils/games/armyLayout';
    import { describeSeat } from '@/utils/games/fieldMarks';
    import { createTableScene } from '@/services/games/tableScene';
    import { describeSquare } from '@/utils/games/boardCoordinates';

    const props = defineProps({
        game: { type: Object, required: true },
        snapshot: Object,
        inspection: Object,
        targets: { type: Array, required: true },
        cue: Object,
        playable: Array,
        suggestion: Object,
        animate: Boolean,
        moment: String,
        fast: Boolean,
        flat: Boolean,
        studio: Boolean,
        selected: [Number, String]
    });
    const host = ref(null),
        failed = ref(false);
    const guide = shallowRef(null);
    const seats = shallowRef([]);
    const enlarged = ref(false);
    const flatBoard = ref(null);
    const readout = shallowRef(null);
    let scene, pointerFrame;
    const emit = defineEmits(['pick', 'seats', 'card', 'ready', 'switch']);
    const planar = computed(() => props.flat || failed.value);
    const village = computed(() => {
        if (!props.snapshot || props.game.id !== 'werewolf') return [];
        return seats.value.map((point, i) => ({ ...point, ...props.snapshot.board[i] }));
    });
    const link = computed(() => {
        const { snapshot, suggestion, moment } = props;
        const patrol = snapshot?.patrol;
        if (!patrol) return null;
        if (patrol.anchor != null && suggestion?.target != null)
            return { a: patrol.anchor, b: suggestion.target };
        if (suggestion?.pair) return { ...suggestion.pair, source: '拟报' };
        if (suggestion?.partner != null) return { a: suggestion.partner, b: suggestion.target };
        if (moment === '验影' && patrol.privateLinks.length)
            return { ...patrol.privateLinks.at(-1), source: '私查' };
        if (moment === '对证' && patrol.claims.length)
            return { ...patrol.claims.at(-1), source: '声称' };
        return null;
    });
    const thread = computed(() => {
        if (planar.value || !link.value) return null;
        const { a, b, same, source } = link.value;
        const left = village.value[a];
        const right = village.value[b];
        if (!left || !right) return null;
        const cx = (left.x + right.x) / 2;
        const cy = (left.y + right.y) / 2;
        const bend = cy < 95 ? 58 : -58;
        const line =
            'M' +
            left.x +
            ' ' +
            left.y +
            ' Q' +
            cx +
            ' ' +
            (cy + bend) +
            ' ' +
            right.x +
            ' ' +
            right.y;
        let title = '待比对';
        if (source) title = source + ' · ' + (same ? '同阵' : '异阵');
        return { line, label: { x: cx, y: cy + bend / 2 }, title, key: a + '-' + b + '-' + title };
    });
    const large = computed(() => props.game.id === 'junqi' || props.snapshot?.cols >= 13);
    const fourStations = computed(() => armyLayout(true).roads);
    const stations = computed(() => (props.snapshot?.four ? fourStations.value : null));
    const route = computed(() => {
        const { source, target, route } = guide.value ?? {};
        if (route?.length && route.every(Boolean)) {
            return 'M' + route.map(({ x, y }) => x + ' ' + y).join(' L');
        }
        if (!source || !target) return '';
        const dx = target.x - source.x;
        const dy = target.y - source.y;
        const distance = Math.hypot(dx, dy);
        if (distance < source.r + target.r + 2) return '';
        const x = dx / distance;
        const y = dy / distance;
        const bend = Math.min(36, distance / 6);
        const midX = source.x + dx / 2 - y * bend;
        const midY = source.y + dy / 2 + x * bend;
        return [
            'M',
            source.x + x * source.r,
            source.y + y * source.r,
            'Q',
            midX,
            midY,
            target.x - x * target.r,
            target.y - y * target.r
        ].join(' ');
    });
    watch(
        () => [
            props.snapshot,
            props.inspection,
            props.targets,
            props.selected,
            props.playable,
            props.suggestion,
            props.fast,
            props.animate
        ],
        () => renderAction.sync()
    );
    watch(
        () => props.cue,
        (cue) => scene?.showCue(cue)
    );
    watch(
        () => props.flat,
        () => renderAction.setup()
    );
    watch(
        () => props.studio,
        (enabled) => scene?.setStudio(enabled)
    );
    onMounted(() => renderAction.setup());
    onBeforeUnmount(() => {
        renderAction.hideReadout();
        scene?.dispose();
    });

    const renderAction = {
        hideReadout() {
            cancelAnimationFrame(pointerFrame);
            readout.value = null;
        },

        inspect(event) {
            if (event.pointerType !== 'mouse' || event.buttons || !props.snapshot) return;
            if (props.game.social && planar.value) return;
            cancelAnimationFrame(pointerFrame);
            pointerFrame = requestAnimationFrame(() => {
                let hit;
                if (planar.value) {
                    const cell = event.target.closest('.cell[data-at]');
                    if (cell) hit = { index: Number(cell.dataset.at) };
                } else if (host.value.contains(event.target)) {
                    hit = scene?.hitAt(event);
                }
                renderAction.showReadout(event, hit);
            });
        },

        showReadout(event, hit) {
            if (!event || !hit || !props.snapshot) {
                readout.value = null;
                return;
            }
            const { index, card } = hit;
            const { game, snapshot } = props;
            let text;
            if (card) {
                const face = snapshot.hand.find((item) => item.source === card);
                if (face) text = card + ' · ' + cardRule(face.name);
            } else if (game.social && snapshot.board[index]) {
                text = describeSeat(index, snapshot.board[index]);
            } else if (index != null && (!stations.value || stations.value.has(index))) {
                text = describeSquare(game.id, snapshot, index);
            }
            if (!text) {
                readout.value = null;
                return;
            }
            const box = host.value.getBoundingClientRect();
            const x = event.clientX - box.left;
            const top = game.social ? Math.min(102, box.height / 2) : 40;
            readout.value = {
                x,
                y: Math.max(top, event.clientY - box.top - 26),
                reverse: x > box.width / 2,
                text
            };
        },

        seatPoints(points) {
            renderAction.hideReadout();
            if (props.game.id === 'werewolf') seats.value = points;
            else emit('seats', points);
        },

        setup() {
            renderAction.hideReadout();
            scene?.dispose();
            scene = null;
            enlarged.value = false;
            guide.value = null;
            seats.value = [];
            emit('ready', false);
            if (planar.value) return;
            try {
                scene = createTableScene(
                    host.value,
                    props.game,
                    (i) => emit('pick', i),
                    renderAction.seatPoints,
                    (card) => emit('card', card),
                    (points) => (guide.value = points),
                    renderAction.showReadout
                );
                renderAction.sync();
                scene.setStudio(props.studio);
                emit('ready', true);
            } catch (error) {
                console.warn('三维棋台初始化失败', error);
                failed.value = true;
            }
        },

        translate(point) {
            return 'translate(' + point.x + ' ' + point.y + ')';
        },

        zoom() {
            enlarged.value = !enlarged.value;
            scene?.setZoom(enlarged.value);
        },

        locate(choice) {
            if (planar.value) flatBoard.value?.locate(choice);
            else if (enlarged.value) scene?.setZoom(true, choice.target ?? choice.source);
        },

        reset() {
            enlarged.value = false;
            scene?.resetView();
        },

        sync() {
            renderAction.hideReadout();
            scene?.update(
                props.snapshot,
                props.targets,
                props.selected,
                props.playable,
                props.suggestion,
                props.animate,
                props.fast,
                props.inspection
            );
        }
    };

    defineExpose({ locate: renderAction.locate });
</script>

<style scoped lang="scss">
    .table-viewport {
        height: 100%;
        width: 100%;
        position: relative;
        container-type: size;
        overflow: hidden;
        &:not(.studio) .canvas-host {
            filter: drop-shadow(0 15px 12px #06090e91);
        }
        &.flat.studio {
            background:
                radial-gradient(ellipse, var(--trim), transparent 72%),
                linear-gradient(#111c26cf, #0b131bf5),
                var(--scene-art) center/cover;
        }
        .view-reset,
        .view-zoom,
        .switch-view {
            position: absolute;
            bottom: 6px;
            z-index: 2;
            padding: 4px 8px;
            font-size: 11px;
            background: #142028db;
            color: #f4ecdf;
            border: 1px solid var(--trim);
            border-radius: 4px;
            line-height: 1.3;
            cursor: pointer;
            &:hover {
                border-color: var(--game-ink);
                color: var(--game-ink);
            }
        }
        .switch-view {
            left: 8px;
        }
        .view-reset {
            right: 8px;
            &.compact {
                font-size: 17px;
                line-height: 1;
                padding: 3px 6px;
            }
        }
        .view-zoom {
            right: 42px;
            &[aria-pressed='true'] {
                border-color: var(--game-ink);
                color: var(--game-ink);
            }
        }
        &.enlarged .canvas-host {
            touch-action: none;
            cursor: move;
        }
        .canvas-host {
            position: absolute;
            inset: 0;
            touch-action: pan-y;
            cursor: grab;
            &:active {
                cursor: grabbing;
            }
            :deep(canvas) {
                width: 100%;
                height: 100%;
                display: block;
            }
        }
        .thread {
            position: absolute;
            inset: 0;
            width: 100%;
            height: 100%;
            pointer-events: none;
            color: #8ff9eb;
            font: 600 11px var(--ui-font, sans-serif);
            &.split {
                color: #ffc18b;
            }
            path {
                fill: none;
                stroke: currentColor;
                stroke-width: 2;
                &.shade {
                    stroke: #170f2caa;
                    stroke-width: 5;
                }
            }
            rect {
                fill: #170f2cef;
                stroke: currentColor;
            }
            text {
                fill: currentColor;
            }
            @media (prefers-reduced-motion: no-preference) {
                &:not(.still) .strand {
                    stroke-dasharray: 1;
                    animation: trace-link 0.48s ease-out both;
                }
            }
        }
        .seat-names {
            position: absolute;
            z-index: 1;
            inset: 0;
            pointer-events: none;
            .nameplate {
                position: absolute;
                box-sizing: border-box;
                transform: translate(-50%, -50%);
                border: 1px solid #aa97cdab;
                border-radius: 4px;
                background: #170f2cef;
                color: #fff4de;
                font-size: 13px;
                line-height: 16px;
                white-space: nowrap;
                text-align: center;
                box-shadow: 0 2px 5px #06081385;
                span {
                    font: bold 11px var(--arcade-mono);
                    color: #d3bcff;
                }
                span + b {
                    margin-left: 3px;
                }
                &.compact {
                    font-size: 11px;
                }
                small {
                    display: block;
                    font-size: 11px;
                    line-height: 14px;
                    color: #d3bcff;
                }
                &.active {
                    background: #482f6d;
                    border-color: #d8c3ff;
                }
                &.dead {
                    border-color: #575264;
                    color: #aeaab9;
                    background: #18171feb;
                    span,
                    small {
                        color: #bcb8c6;
                    }
                }
                &.linked,
                &.reference {
                    color: #93ffed;
                    border-color: #93ffed;
                    box-shadow: 0 0 12px #5fffe750;
                }
                &.suggested {
                    border-color: #ffdc76;
                    color: #ffdc76;
                }
            }
        }
        .square-readout {
            position: absolute;
            overflow-wrap: anywhere;
            z-index: 3;
            width: max-content;
            max-width: min(280px, calc(50% - 24px));
            padding: 4px 8px;
            transform: translate(16px, -50%);
            background: #0b1722ef;
            border-left: 2px solid var(--game-ink);
            box-shadow: 0 2px 8px #0006;
            border-radius: 3px;
            color: #fff5db;
            font: 600 12px/1.4 var(--arcade-mono);
            pointer-events: none;
            &.reverse {
                transform: translate(calc(-100% - 16px), -50%);
            }
        }
        .guide {
            position: absolute;
            inset: 0;
            width: 100%;
            height: 100%;
            overflow: hidden;
            pointer-events: none;
            fill: none;
            stroke: #ffe188;
            stroke-linejoin: round;
            stroke-width: 2.2;
            .follow {
                fill: #182135c2;
                stroke-dasharray: 4 3;
                text {
                    fill: #fff4c7;
                    stroke: none;
                    font-family: var(--arcade-mono);
                    font-weight: bold;
                }
            }
            .danger {
                stroke: #ff6440;
                stroke-dasharray: 5 2;
                fill: #e427201f;
            }
            .alignment {
                stroke: #62ffea;
            }
            filter: drop-shadow(0 1px 2px #241504);
            .route-shadow {
                stroke: #211604aa;
                stroke-width: 4;
            }
            .route {
                stroke-dasharray: 7 5;
                animation: path-flow 0.7s linear infinite;
            }
            .pointer {
                fill: #fff0a9;
                stroke: #824e10;
                stroke-width: 1;
            }
            .origin {
                stroke-width: 3;
            }
            .aim {
                fill: #ffde5333;
                stroke: #fff4ae;
            }
            .wave {
                animation: radar 1.65s ease-out infinite;
            }
        }
        @media (prefers-reduced-motion: reduce) {
            .guide .wave,
            .guide .route {
                animation: none;
            }
        }
    }
    @keyframes path-flow {
        to {
            stroke-dashoffset: -24;
        }
    }
    @keyframes radar {
        from {
            transform: scale(0.98);
            opacity: 1;
        }
        to {
            transform: scale(1.38);
            opacity: 0;
        }
    }
    @keyframes trace-link {
        from {
            stroke-dashoffset: 1;
        }
        to {
            stroke-dashoffset: 0;
        }
    }
</style>
