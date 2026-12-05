<template>
    <!-- 热区只覆盖装饰图案，品牌、搜索和展台使用各自的输入区域 -->
    <component :is="footer ? 'footer' : 'div'" :class="[placement, kind, side]">
        <p v-if="footer && showHint" class="gesture-hint">
            <span class="mouse-hint">左键拖空白处平移 · 右键拖动旋转</span>
            <span class="touch-hint">轻扫选区切换 · 单指旋转 · 双指平移</span>
        </p>
        <div ref="strip" class="strip">
            <canvas ref="canvas" aria-hidden="true"></canvas>
            <button
                type="button"
                class="art-control"
                :aria-label="label"
                :title="label"
                @pointerenter="inputAction.hover"
                @pointermove="inputAction.track"
                @click="inputAction.play"
            >
            </button>

            <!-- 设施与地景分别命中，各自保留独立的播放进度 -->
            <button
                v-for="(position, index) in stations"
                :key="position"
                type="button"
                class="station-control"
                :style="{ left: position * 100 + '%' }"
                :aria-label="stationLabel + ' · ' + (index + 1)"
                :title="stationLabel"
                @pointerenter="inputAction.stationHover($event, position)"
                @click="inputAction.station(position)"
            ></button>
        </div>
    </component>
</template>
<script setup>
    import { ref, watch, computed, onMounted, onBeforeUnmount } from 'vue';

    import { CORNER_MS, relayTiming, LOCAL_PULSE_MS } from '@/config/exhibitRelay';
    import { paintFrieze, shipPosition } from '@/services/hall/friezeArt';
    import { stationPositions } from '@/services/hall/stationEffects';

    const props = defineProps({
        kind: { type: String, required: true },
        pulse: { type: Object, default: null },
        footer: Boolean,
        side: { type: String, default: '' },
        showHint: Boolean
    });
    const STATION_MS = 1350;
    const canvas = ref(null);
    const strip = ref(null);
    const stationWidth = ref(0);
    const stationStarts = new Map();
    let ctx, observer, motion;
    let origin = null;
    let frame = 0,
        started = -Infinity;
    let timer,
        duration = LOCAL_PULSE_MS,
        relay = false,
        settled = false;
    const emit = defineEmits(['relay']);
    const stations = computed(() =>
        props.footer && stationWidth.value ? stationPositions(stationWidth.value) : []
    );
    const stationLabel = computed(
        () =>
            ({ tools: '让天线发射电波', learn: '从校舍放飞纸飞机', games: '从星门发射飞船' })[
                props.kind
            ]
    );
    const placement = computed(() => {
        if (props.side) return 'rail';
        return props.footer ? 'sill' : 'lintel';
    });
    const label = computed(() => {
        const actions = {
            tools: { lintel: '给电路通电', sill: '扫描线框山脊', rail: '点亮侧边电路' },
            learn: { lintel: '让鸟群起飞', sill: '唤醒草坡上的花', rail: '唤醒侧边花藤' },
            games: { lintel: '发射飞船', sill: '点亮街景', rail: '启动侧边追逐灯' }
        };
        const prefix = { left: '左侧：', right: '右侧：' }[props.side] || '';
        return prefix + actions[props.kind][placement.value];
    });

    watch([() => props.kind, () => props.pulse], ([kind, cue], [previousKind]) => {
        if (kind !== previousKind) stationStarts.clear();
        if (!cue) return;
        // 展台控件的普通反馈不能截断已经在途的接力。
        const inTransit = relay && performance.now() < started + duration;
        if (kind === previousKind && cue.origin === null && inTransit) return;
        relay = cue.origin !== null;
        if (kind !== previousKind || relay) settled = false;
        started = cue.at;
        duration = LOCAL_PULSE_MS;
        origin = cue.origin;
        if (relay) {
            const timing = relayTiming[kind];
            if (props.side) {
                started += timing.rail + CORNER_MS;
                duration = timing.descent;
                origin = 0;
            } else if (props.footer) {
                started += timing.rail + timing.descent + 2 * CORNER_MS;
                duration = timing.finish;
                origin = null;
            }
        }
        renderAction.draw();
    });

    onMounted(() => {
        ctx = canvas.value.getContext('2d');
        motion = window.matchMedia('(prefers-reduced-motion: reduce)');
        observer = new ResizeObserver(renderAction.draw);
        observer.observe(canvas.value);
        motion.addEventListener('change', renderAction.draw);
    });
    onBeforeUnmount(() => {
        cancelAnimationFrame(frame);
        clearTimeout(timer);
        observer?.disconnect();
        motion?.removeEventListener('change', renderAction.draw);
    });

    const inputAction = {
        station(position) {
            stationStarts.set(position, performance.now());
            renderAction.draw();
        },
        stationHover(event, position) {
            if (event.pointerType === 'mouse' && !event.buttons) inputAction.station(position);
        },
        position(event) {
            if (event.type === 'click' && !event.detail) return 0.5;
            const rect = canvas.value.getBoundingClientRect();
            const position = props.side
                ? (event.clientY - rect.top) / rect.height
                : (event.clientX - rect.left) / rect.width;
            return Math.max(0, Math.min(1, position));
        },
        play(event) {
            origin = inputAction.position(event);
            if (placement.value === 'lintel') {
                emit('relay', origin);
                return;
            }
            relay = false;
            duration = LOCAL_PULSE_MS;
            started = performance.now();
            renderAction.draw();
        },
        hover(event) {
            if (event.pointerType === 'touch' || event.buttons) return;
            if (placement.value === 'lintel' && props.kind === 'games') return;
            if (props.side || props.footer) {
                if (relay && performance.now() < started + duration) return;
            }
            inputAction.play(event);
        },
        track(event) {
            if (event.pointerType === 'touch' || event.buttons || origin === null) return;
            if (placement.value === 'lintel' && props.kind !== 'tools') return;
            if (relay && performance.now() < started + duration) return;
            const position = inputAction.position(event);
            if (Math.abs(origin - position) > 0.16 && performance.now() - started > 150)
                inputAction.play(event);
        }
    };
    const renderAction = {
        draw() {
            cancelAnimationFrame(frame);
            clearTimeout(timer);
            const el = canvas.value;
            if (!ctx || !el?.clientWidth || !el.clientHeight) return;
            const w = el.clientWidth,
                h = el.clientHeight;
            const dpr = Math.min(devicePixelRatio, 2);
            if (el.width !== Math.round(w * dpr) || el.height !== Math.round(h * dpr)) {
                el.width = Math.round(w * dpr);
                el.height = Math.round(h * dpr);
            }
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
            ctx.clearRect(0, 0, w, h);
            const now = performance.now();
            const elapsed = now - started;
            let activations;
            let stationRemaining = 0;
            if (props.footer) {
                stationWidth.value = (w * 64) / h;
                if (stationStarts.size || relay) {
                    activations = new Map();
                    for (const position of stations.value) {
                        let start = stationStarts.get(position) ?? -Infinity;
                        if (now - start >= STATION_MS) stationStarts.delete(position);
                        // 地景从两端同时点亮，设施收到信号后播放完整的一次动作。
                        if (relay && !motion.matches) {
                            const received =
                                started + duration * 1.5 * Math.min(position, 1 - position);
                            if (now >= received) start = Math.max(start, received);
                        }
                        const age = now - start;
                        if (age >= STATION_MS) continue;
                        activations.set(position, motion.matches ? 0.55 : age / STATION_MS);
                        stationRemaining = Math.min(stationRemaining || Infinity, STATION_MS - age);
                    }
                }
            }
            const waiting = !motion.matches && elapsed < 0;
            const t = motion.matches || waiting ? 1 : Math.min(1, elapsed / duration);
            let arrival = settled ? 1 : 0;
            if (relay && props.footer && !waiting) {
                arrival = t;
                settled = t === 1;
            }
            paintFrieze(
                ctx,
                w,
                h,
                props.kind,
                props.footer,
                t,
                origin,
                props.side,
                arrival,
                relay && !waiting,
                activations
            );
            if (placement.value === 'lintel' && props.kind === 'games') {
                const x = shipPosition(w / (h / 32), t, origin !== null);
                strip.value.style.setProperty('--ship-x', (x * h) / 32 + 'px');
            }
            if (t < 1 || (stationRemaining && !motion.matches))
                frame = requestAnimationFrame(renderAction.draw);
            else if (waiting || stationRemaining)
                timer = setTimeout(renderAction.draw, waiting ? -elapsed : stationRemaining);
        }
    };
</script>
<style scoped lang="scss">
    .lintel,
    .sill,
    .rail {
        pointer-events: none;
        .strip {
            position: relative;
        }
        @media (prefers-reduced-motion: reduce) {
            .strip:has(.art-control:is(:hover, :focus-visible, :active)) canvas {
                filter: brightness(1.4);
            }
        }
        .art-control {
            position: absolute;
            inset: 0;
            border: 0;
            padding: 0;
            background: transparent;
            pointer-events: auto;
            cursor: pointer;
            border-radius: 5px;
            &:focus-visible {
                outline: 1px solid var(--hue);
                outline-offset: 1px;
            }
            &:active {
                background: color-mix(in srgb, var(--hue) 9%, transparent);
            }
        }
        canvas {
            display: block;
            width: 100%;
        }
    }
    .lintel {
        flex: 1 1 0;
        min-width: 0;
        canvas {
            height: 34px;
        }
        &.learn .art-control {
            left: calc(34% - 12px);
            right: calc(54% - 22px);
        }
        &.games .art-control {
            inset-inline: auto;
            left: clamp(0px, calc(var(--ship-x, 50%) - 22px), calc(100% - 44px));
            width: 44px;
        }
    }
    .rail {
        position: absolute;
        top: 10px;
        bottom: calc(var(--hall-padding) + var(--sill-height) * 0.66);
        width: min(132px, calc((100vw - 100%) / 2 - 12px));
        &.left {
            right: calc(100% + 5px);
        }
        &.right {
            left: calc(100% + 5px);
        }
        .strip,
        canvas {
            height: 100%;
        }
    }
    .sill {
        margin-top: auto;
        padding-top: 6px;
        order: 2;
        canvas {
            height: var(--sill-height);
        }
        .station-control {
            position: absolute;
            top: 44%;
            width: max(44px, calc(var(--sill-height) * 0.82));
            height: max(44px, calc(var(--sill-height) * 0.82));
            transform: translate(-50%, -50%);
            padding: 0;
            border: 0;
            border-radius: 50%;
            background: transparent;
            cursor: pointer;
            pointer-events: auto;
            &:hover,
            &:focus-visible {
                background: radial-gradient(
                    ellipse,
                    transparent 38%,
                    color-mix(in srgb, var(--hue) 15%, transparent) 60%,
                    transparent 72%
                );
            }
            &:focus-visible {
                outline: 1px dashed var(--hue);
            }
        }
        .gesture-hint {
            color: #9fb3be;
            font-size: 12px;
            text-align: right;
            margin: 0 0 3px;
            .touch-hint {
                display: none;
            }
            @media (pointer: coarse) {
                .mouse-hint {
                    display: none;
                }
                .touch-hint {
                    display: inline;
                }
            }
        }
    }
    @media (max-width: 760px) {
        .rail {
            width: min(2.1vw, 12px);
            &.left {
                right: calc(100% + 0.35vw);
            }
            &.right {
                left: calc(100% + 0.35vw);
            }
        }
        .lintel {
            position: absolute;
            bottom: 0;
            width: 100%;
            canvas {
                height: 27px;
            }
        }
        .sill {
            padding-top: 10px;
        }
    }
</style>
