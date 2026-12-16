<template>
    <!-- 透明画层跨越卡片与展台，不接收输入 -->
    <canvas ref="layer" class="exhibit-signal" aria-hidden="true"></canvas>
</template>

<script setup>
    import { ref, onMounted, onBeforeUnmount } from 'vue';

    const props = defineProps({
        source: { type: HTMLElement, default: null },
        origin: { type: Object, default: null },
        area: { type: HTMLElement, required: true },
        kind: { type: String, required: true },
        hue: { type: String, required: true },
        port: { type: Function, default: null }
    });
    const TRAVEL_MS = 850;
    const layer = ref(null);
    let frame = 0,
        previous = 0,
        elapsed = 0,
        arrived = false,
        ctx,
        motion;
    const emit = defineEmits(['arrived', 'complete']);

    onMounted(() => {
        ctx = layer.value.getContext('2d');
        motion = window.matchMedia('(prefers-reduced-motion: reduce)');
        if (!ctx || motion.matches) {
            emit('arrived');
            emit('complete');
            return;
        }
        frame = requestAnimationFrame(renderAction.draw);
    });
    onBeforeUnmount(() => cancelAnimationFrame(frame));

    const renderAction = {
        draw(now) {
            // 大厅首次创建三维场景时可能掉帧，返回信号仍须飞完并停靠。
            const step = previous ? now - previous : 0;
            elapsed += props.origin ? Math.min(step, 90) : step;
            previous = now;
            const layerBox = layer.value.getBoundingClientRect();
            const ratio = Math.min(window.devicePixelRatio || 1, 1.5);
            const w = Math.round(layerBox.width * ratio),
                h = Math.round(layerBox.height * ratio);
            if (layer.value.width !== w || layer.value.height !== h) {
                layer.value.width = w;
                layer.value.height = h;
            }
            ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
            ctx.clearRect(0, 0, layerBox.width, layerBox.height);
            if (motion.matches || elapsed >= TRAVEL_MS + 390) {
                if (!arrived) emit('arrived');
                emit('complete');
                return;
            }
            const card = props.source?.getBoundingClientRect();
            const area = props.area.getBoundingClientRect();
            const port = props.port?.() ?? {
                x: area.left + area.width * 0.5,
                y: area.top + area.height * (props.origin ? 0.5 : 0.55)
            };
            const end = { x: port.x - layerBox.left, y: port.y - layerBox.top };
            const start = props.origin ?? {
                x: card.left - layerBox.left + card.width * 0.5,
                y: (port.y < card.top ? card.top + 3 : card.bottom - 3) - layerBox.top
            };
            const delay = props.origin ? 0 : 155;
            const t = Math.max(0, Math.min(1, (elapsed - delay) / (TRAVEL_MS - delay)));
            const charge = Math.min(1, elapsed / 155);
            ctx.save();
            ctx.strokeStyle = props.hue;
            ctx.fillStyle = props.hue;
            ctx.lineJoin = 'round';
            ctx.lineCap = 'round';
            ctx.shadowColor = props.hue;
            ctx.shadowBlur = 9;
            if (card && t < 0.65) {
                ctx.save();
                ctx.globalAlpha = 1 - t / 0.65;
                const span = card.width * 0.45 * charge;
                ctx.fillRect(start.x - span, start.y - 2, span * 2, 4);
                ctx.restore();
            }
            if (elapsed < TRAVEL_MS) {
                if (props.kind === 'tools') effectAction.circuit(start, end, t);
                else if (props.kind === 'learn') effectAction.petals(start, end, t);
                else effectAction.coin(start, end, t);
            } else {
                if (!arrived) {
                    arrived = true;
                    emit('arrived');
                }
                effectAction.land(end, (elapsed - TRAVEL_MS) / 390);
            }
            ctx.restore();
            frame = requestAnimationFrame(renderAction.draw);
        }
    };
    const effectAction = {
        circuit(a, b, t) {
            // 电路线走直角折线，按实际段长推进，横竖段上的速度一致。
            const mid = a.y + (b.y - a.y) * 0.23;
            const nodes = [a, { x: a.x, y: mid }, { x: b.x, y: mid }, b];
            const distances = nodes
                .slice(1)
                .map((p, i) => Math.hypot(p.x - nodes[i].x, p.y - nodes[i].y));
            const total = distances.reduce((sum, n) => sum + n, 0);
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            for (const p of nodes.slice(1)) ctx.lineTo(p.x, p.y);
            ctx.lineWidth = 1.5;
            ctx.globalAlpha = 0.35;
            ctx.stroke();
            ctx.globalAlpha = 1;
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            let remain = t * total,
                tip = a;
            for (let i = 0; i < distances.length; i++) {
                const frac = Math.min(1, remain / Math.max(distances[i], 0.001));
                tip = {
                    x: nodes[i].x + (nodes[i + 1].x - nodes[i].x) * frac,
                    y: nodes[i].y + (nodes[i + 1].y - nodes[i].y) * frac
                };
                ctx.lineTo(tip.x, tip.y);
                remain -= distances[i];
                if (remain <= 0) break;
            }
            ctx.stroke();
            ctx.fillStyle = '#f3fffc';
            ctx.fillRect(tip.x - 4, tip.y - 4, 8, 8);
        },
        petals(a, b, t) {
            for (let i = 4; i >= 0; i--) {
                const u = Math.max(0, t - i * 0.044);
                const x = a.x + (b.x - a.x) * u + Math.sin(u * Math.PI * 4) * 22;
                const y = a.y + (b.y - a.y) * u - Math.sin(Math.PI * u) * 58;
                ctx.globalAlpha = 1 - i * 0.16;
                ctx.fillStyle = i % 2 ? '#f4997e' : '#ffca63';
                ctx.beginPath();
                ctx.ellipse(x, y, 10 - i, 5 - i * 0.5, u * 8 + i, 0, Math.PI * 2);
                ctx.fill();
            }
        },

        coin(a, b, t) {
            const x = a.x + (b.x - a.x) * t,
                y =
                    a.y +
                    (b.y - a.y) * t -
                    4 * t * (1 - t) * Math.min(110, Math.abs(b.y - a.y) * 0.55);
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            const height = Math.min(110, Math.abs(b.y - a.y) * 0.55);
            ctx.quadraticCurveTo((a.x + b.x) / 2, (a.y + b.y) / 2 - 2 * height, b.x, b.y);
            ctx.setLineDash([3, 9]);
            ctx.globalAlpha = 0.4;
            ctx.lineWidth = 2;
            ctx.stroke();
            ctx.setLineDash([]);
            ctx.globalAlpha = 1;
            ctx.translate(x, y);
            ctx.scale(0.24 + 0.76 * Math.abs(Math.cos(t * Math.PI * 3)), 1);
            ctx.shadowColor = '#ffc561';
            ctx.shadowBlur = 14;
            ctx.fillStyle = '#b67426';
            ctx.beginPath();
            ctx.ellipse(2, 1, 13, 15, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#ffe59b';
            ctx.beginPath();
            ctx.ellipse(0, 0, 12, 15, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = '#ab6b20';
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.ellipse(0, 0, 8, 11, 0, 0, Math.PI * 2);
            ctx.stroke();
            ctx.fillStyle = '#9f641a';
            ctx.fillRect(-1.5, -6, 3, 12);
        },
        land(p, t) {
            ctx.globalAlpha = 1 - t;
            ctx.lineWidth = 3 * (1 - t) + 0.8;
            const r = props.origin ? 34 - 28 * t : 9 + 33 * t;
            if (props.origin && props.kind === 'games') {
                // 金币落入箭头下方的灯槽，两侧灯珠依次向中央点亮。
                ctx.fillStyle = '#ffe092';
                ctx.fillRect(p.x - 9, p.y + 7, 18, 3);
                for (let i = 0; i < 4; i++) {
                    if (t * 5 < i) break;
                    const gap = 30 - 6 * i;
                    ctx.fillStyle = i % 2 ? '#f6a5d7' : '#83ede1';
                    ctx.fillRect(p.x - gap - 2, p.y + 6, 4, 5);
                    ctx.fillRect(p.x + gap - 2, p.y + 6, 4, 5);
                }
                return;
            }
            if (props.kind === 'learn') {
                for (let i = 0; i < 8; i++) {
                    const angle = (i * Math.PI) / 4;
                    ctx.beginPath();
                    ctx.ellipse(
                        p.x + Math.cos(angle) * r,
                        p.y + Math.sin(angle) * r,
                        6,
                        3,
                        angle,
                        0,
                        Math.PI * 2
                    );
                    ctx.fill();
                }
            } else {
                ctx.beginPath();
                ctx.ellipse(
                    p.x,
                    p.y,
                    r,
                    r * (props.kind === 'games' ? 0.49 : 1),
                    0,
                    0,
                    Math.PI * 2
                );
                ctx.stroke();
            }
        }
    };
</script>

<style scoped>
    .exhibit-signal {
        position: absolute;
        inset: 0;
        width: 100%;
        height: 100%;
        z-index: 4;
        pointer-events: none;
        &.return-signal {
            position: fixed;
            z-index: 100;
        }
    }
</style>
