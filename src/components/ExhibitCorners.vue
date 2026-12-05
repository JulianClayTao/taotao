<template>
    <!-- 仅绘制顶沿和底沿的窄带，不覆盖四边已有的操作热区 -->
    <canvas ref="upper" class="joins" aria-hidden="true"></canvas>
    <canvas ref="lower" class="joins" aria-hidden="true"></canvas>
</template>
<script setup>
    import { ref, watch, onMounted, onBeforeUnmount } from 'vue';

    import {
        CORNER_MS,
        relayTiming,
        CORNER_ENTRY_MS,
        CORNER_ACTION_MS
    } from '@/config/exhibitRelay';
    import { railPort, portHeight } from '@/services/hall/friezePorts';
    import { drawCornerDevice } from '@/services/hall/cornerDevices';

    const props = defineProps({
        kind: { type: String, required: true },
        pulse: { type: Object, default: null }
    });
    const inks = {
        tools: ['#50878c', '#adffeb'],
        learn: ['#829370', '#ffda92'],
        games: ['#82708c', '#ffc985']
    };
    const upper = ref(null),
        lower = ref(null);
    let host, mast, lintel, sill, rails, observer, motion;
    let bands = [],
        start = -Infinity,
        frame = 0,
        timer;

    watch(
        () => props.kind,
        () => {
            start = -Infinity;
            layoutAction.measure();
        }
    );
    watch(
        () => props.pulse,
        (cue) => {
            if (cue?.origin == null) return;
            start = cue.at;
            renderAction.draw();
        }
    );
    onMounted(() => {
        host = upper.value.parentElement;
        mast = host.closest('.museum').querySelector('.mast');
        lintel = mast.querySelector('.lintel .strip');
        sill = host.querySelector('.sill .strip');
        rails = ['left', 'right'].map((side) => host.querySelector('.rail.' + side + ' .strip'));
        motion = window.matchMedia('(prefers-reduced-motion: reduce)');
        observer = new ResizeObserver(layoutAction.measure);
        for (const node of [
            host,
            mast,
            lintel,
            sill,
            ...rails,
            mast.querySelector('.signature'),
            mast.querySelector('.search')
        ])
            observer.observe(node);
        motion.addEventListener('change', renderAction.draw);
        layoutAction.measure();
    });
    onBeforeUnmount(() => {
        observer?.disconnect();
        motion?.removeEventListener('change', renderAction.draw);
        cancelAnimationFrame(frame);
        clearTimeout(timer);
    });

    const layoutAction = {
        measure() {
            if (!host) return;
            const base = host.getBoundingClientRect();
            const viewport = host.closest('.museum').getBoundingClientRect();
            const header = mast.getBoundingClientRect();
            const sides = rails.map((node) => node.getBoundingClientRect());
            const ratio = Math.min(window.devicePixelRatio || 1, 2);
            bands = [upper.value, lower.value].map((canvas, index) => {
                const bottom = Boolean(index);
                const art = (bottom ? sill : lintel).getBoundingClientRect();
                const paths = sides.map((side, i) => {
                    const right = Boolean(i),
                        direction = right ? 1 : -1;
                    const inset = railPort(side.width, props.kind);
                    const rx = right ? side.right - inset : side.left + inset;
                    const ry = bottom ? side.bottom - 0.5 : side.top + 0.5;
                    const ax = right ? art.right - 0.5 : art.left + 0.5;
                    const ay = art.top + art.height * portHeight(props.kind, bottom, right);
                    const space = Math.abs(ax - rx);
                    const bend = Math.min(12, space * 0.23, Math.abs(ry - ay) * 0.48);
                    if (bottom)
                        return [
                            [rx, ry],
                            [rx, ay - bend],
                            [rx - direction * bend, ay],
                            [ax, ay]
                        ];
                    // 桌面从字标、搜索框的下方绕行；手机顶栏已经独占一行。
                    const ledge = Math.min(ry - bend, Math.max(ay, header.bottom - 5));
                    const entry = Math.min(ledge - ay, space * 0.14, 12);
                    return [
                        [ax, ay],
                        [ax + direction * 3, ay],
                        [ax + direction * (3 + entry), ledge],
                        [rx - direction * bend, ledge],
                        [rx, ledge + bend],
                        [rx, ry]
                    ];
                });
                // 以斜切段中点为交接位置。窄屏把外壳略收向内侧，光点仍沿原轨道。
                const elbow = bottom ? 1 : 3;
                const joints = paths.map((path, i) => {
                    const [a, b] = path.slice(elbow, elbow + 2);
                    const scale = Math.min(1.28, Math.max(0.7, sides[i].width / 64));
                    const pad = Math.ceil(16 * scale) + 2;
                    const x = Math.max(
                        viewport.left + pad,
                        Math.min(viewport.right - pad, (a[0] + b[0]) / 2)
                    );
                    return { x, y: (a[1] + b[1]) / 2, scale, pad, bottom, right: i === 1 };
                });
                const bounds = joints.flatMap(({ x, y, pad }) => [
                    [x - pad, y - pad],
                    [x + pad, y + pad]
                ]);
                const points = [...paths.flat(), ...bounds];
                const left = Math.max(
                    viewport.left,
                    Math.floor(Math.min(...points.map(([x]) => x))) - 2
                );
                const top = Math.floor(Math.min(...points.map(([, y]) => y))) - 2;
                const width =
                    Math.min(viewport.right, Math.ceil(Math.max(...points.map(([x]) => x))) + 3) -
                    left;
                const height = Math.ceil(Math.max(...points.map(([, y]) => y)) - top) + 3;
                Object.assign(canvas.style, {
                    left: left - base.left + 'px',
                    top: top - base.top + 'px',
                    width: width + 'px',
                    height: height + 'px'
                });
                canvas.width = Math.round(width * ratio);
                canvas.height = Math.round(height * ratio);
                const ctx = canvas.getContext('2d');
                ctx?.setTransform(ratio, 0, 0, ratio, 0, 0);
                const tracks = paths.map((path, i) => {
                    let length = 0,
                        catchAt = 0;
                    const line = new Path2D();
                    path.forEach(([x, y], j) => {
                        if (j === 0) line.moveTo(x - left, y - top);
                        else {
                            line.lineTo(x - left, y - top);
                            const segment = Math.hypot(x - path[j - 1][0], y - path[j - 1][1]);
                            if (j === elbow + 1) catchAt = length + segment / 2;
                            length += segment;
                        }
                    });
                    const joint = { ...joints[i], x: joints[i].x - left, y: joints[i].y - top };
                    return { line, length, catchAt, joint };
                });
                return { ctx, width, height, tracks };
            });
            renderAction.draw();
        }
    };

    const renderAction = {
        draw() {
            clearTimeout(timer);
            cancelAnimationFrame(frame);
            if (!bands.length) return;
            const now = performance.now(),
                timing = relayTiming[props.kind];
            const upperStart = start + timing.rail;
            const phases = [upperStart, upperStart + CORNER_MS + timing.descent];
            let delay = Infinity;
            bands.forEach(({ ctx, width, height, tracks }, i) => {
                if (!ctx) return;
                const age = now - phases[i];
                ctx.clearRect(0, 0, width, height);
                ctx.lineCap = 'round';
                ctx.lineJoin = 'round';
                const [base, lit] = inks[props.kind];
                const playing = !motion.matches && age >= 0 && age < CORNER_MS;
                const exitAt = CORNER_ENTRY_MS + CORNER_ACTION_MS;
                const work = playing
                    ? Math.min(1, Math.max(0, (age - CORNER_ENTRY_MS) / CORNER_ACTION_MS))
                    : 0;
                const release = playing ? Math.max(0, (age - exitAt) / (CORNER_MS - exitAt)) : 0;
                let energy = Math.min(1, work * 6) * (1 - release);
                if (motion.matches && Number.isFinite(start)) energy = 0.45;
                for (const track of tracks) {
                    ctx.strokeStyle = base;
                    ctx.lineWidth = 1.4;
                    ctx.stroke(track.line);
                    if (playing) {
                        // 光先到达转轴并停住，机构完成动作后才走余下的弯轨。
                        const entry = Math.min(1, age / CORNER_ENTRY_MS);
                        const pos =
                            track.catchAt * entry + (track.length - track.catchAt) * release;
                        const trail = Math.max(6, track.length * 0.13);
                        ctx.save();
                        ctx.setLineDash([trail, track.length + trail]);
                        ctx.lineDashOffset = trail - pos;
                        ctx.strokeStyle = lit;
                        ctx.lineWidth = 2.6;
                        ctx.stroke(track.line);
                        ctx.restore();
                    }
                    drawCornerDevice(ctx, track.joint, props.kind, work, release, energy);
                }
                if (!motion.matches && age < CORNER_MS) delay = Math.min(delay, Math.max(0, -age));
            });
            if (delay === 0) frame = requestAnimationFrame(renderAction.draw);
            else if (Number.isFinite(delay)) timer = setTimeout(renderAction.draw, delay);
        }
    };
</script>
<style scoped>
    .joins {
        position: absolute;
        z-index: 1;
        pointer-events: none;
    }
</style>
