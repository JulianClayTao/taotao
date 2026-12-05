import { face, stroke } from './canvasPaths.js';

function scanner(ctx, t, power) {
    const y = -122 + t * 87;
    for (const side of [-1, 1]) {
        ctx.save();
        ctx.translate(side * (48 + power * 4), -97 + power * 14);
        face(
            ctx,
            [
                [-7, 0],
                [0, -5],
                [7, 0],
                [0, 5]
            ],
            '#83c1be'
        );
        ctx.fillStyle = '#ecdb9f';
        ctx.fillRect(-2, -2, 4, 3);
        if (power)
            face(
                ctx,
                [
                    [0, 0],
                    [-side * 70, y + 97 - power * 14 - 4],
                    [-side * 70, y + 97 - power * 14 + 4]
                ],
                'rgba(97,241,219,' + power * 0.18 + ')'
            );
        ctx.restore();
    }
    if (!power) return;
    ctx.globalAlpha = power;
    const strip = ctx.createLinearGradient(0, y - 12, 0, y);
    strip.addColorStop(0, '#86ffec00');
    strip.addColorStop(1, '#86ffec80');
    ctx.fillStyle = strip;
    ctx.fillRect(-39, y - 12, 78, 12);
    stroke(
        ctx,
        [
            [-41, y],
            [41, y]
        ],
        '#d1fff1',
        2
    );
}

function breeze(ctx, t, power) {
    for (const [x, y, side] of [
        [-42, -96, -1],
        [40, -59, 1]
    ]) {
        ctx.save();
        ctx.translate(x + side * power * 17, y - power * 20);
        const wing = 6 + power * Math.cos(t * Math.PI * 8) * 3;
        face(
            ctx,
            [
                [-wing, -5],
                [0, -1],
                [wing, -6],
                [wing - 1, 1],
                [1, 4],
                [-4, 2]
            ],
            '#edc47f'
        );
        ctx.fillStyle = '#9ccab0';
        ctx.fillRect(-1, 0, 3, 5);
        ctx.restore();
    }
    if (!power) return;
    ctx.globalAlpha = power * 0.86;
    ctx.setLineDash([4, 3]);
    ctx.lineDashOffset = -t * 48;
    ctx.strokeStyle = '#ffe29d';
    ctx.beginPath();
    ctx.moveTo(-38, 2);
    ctx.bezierCurveTo(54, -22, -63, -43, Math.sin(t * Math.PI * 2) * 14, -70 - power * 17);
    ctx.stroke();
}

function arcade(ctx, t, power) {
    for (const side of [-1, 1]) {
        const x = side * (43 + power * 7);
        const y = -91 + side * Math.sin(t * Math.PI * 4) * power * 5;
        ctx.fillStyle = '#8cb4be';
        ctx.fillRect(side * 13 - 5, -21, 10, 4);
        stroke(
            ctx,
            [
                [side * 13, -21],
                [side * 17, -30]
            ],
            '#c7b6e9',
            3
        );
        ctx.fillStyle = side < 0 ? '#92dfdb' : '#dfaae9';
        ctx.fillRect(x - 6, y - 3, 12, 5);
        ctx.fillRect(x - 9, y, 18, 3);
        ctx.fillRect(x - 6, y + 3, 3, 3);
        ctx.fillRect(x + 3, y + 3, 3, 3);
        ctx.fillStyle = '#26344d';
        ctx.fillRect(x - 4, y, 2, 2);
        ctx.fillRect(x + 2, y, 2, 2);
        if (!power) continue;
        const phase = (t * 2 + (side > 0 ? 0.5 : 0)) % 1;
        ctx.fillStyle = '#ffcf86';
        ctx.fillRect(side * 17 + (x - side * 17) * phase - 2, -30 + (y + 30) * phase, 4, 8);
        if (phase > 0.7) {
            ctx.strokeStyle = '#ffe8ad';
            ctx.strokeRect(x - 10 - phase * 3, y - 9, 20 + phase * 6, 19);
        }
    }
}

const effects = { tools: scanner, learn: breeze, games: arcade };

export function drawInstruments(ctx, kind, t) {
    ctx.save();
    effects[kind](ctx, t ?? 0, t === null ? 0 : Math.sin(t * Math.PI));
    ctx.restore();
}

// 信号沿标题下沿流至投影，反向点击沿原线路返回。
export function drawBenchLink(ctx, title, target, ink, progress, reverse) {
    const endX = target.x - 65 * target.scale;
    if (endX - title.x < 45 || progress <= 0 || progress >= 1) return;
    const endY = target.y - 84 * target.scale;
    const points = [
        [title.x, title.y],
        [endX - 25, title.y],
        [endX, endY]
    ];
    ctx.save();
    stroke(ctx, points, ink + '45');
    const length = endX - 25 - title.x + Math.hypot(25, endY - title.y);
    ctx.setLineDash([Math.min(30, length * 0.25), length * 2]);
    ctx.lineDashOffset = -(reverse ? 1 - progress : progress) * length;
    stroke(ctx, points, ink, 2);
    ctx.restore();
}
