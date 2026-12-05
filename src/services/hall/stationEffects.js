import { face, stroke } from './canvasPaths.js';

const wide = [0.15, 0.47, 0.8];
const narrow = [0.15, 0.8];

export function stationPositions(width) {
    return width < 550 ? narrow : wide;
}

// 在设施自己的坐标里作画，让飞行物始终朝画布较宽的一侧出发。
export function stationEffect(ctx, kind, position, t) {
    ctx.save();
    ctx.scale(position > 0.5 ? -1 : 1, 1);
    ctx.globalAlpha = Math.min(1, t * 12, (1 - t) * 8);
    if (kind === 'tools') broadcast(ctx, t);
    else if (kind === 'learn') paperFlight(ctx, t);
    else gateLaunch(ctx, t);
    ctx.restore();
}

function broadcast(ctx, t) {
    ctx.translate(2, -23);
    ctx.shadowColor = '#70f9ec';
    ctx.shadowBlur = 5;
    ctx.fillStyle = '#fff3b3';
    ctx.fillRect(-2, -2, 5, 5);
    for (let i = 0; i < 3; i++) {
        const age = (t - i * 0.12) / 0.76;
        if (age <= 0 || age >= 1) continue;
        ctx.save();
        ctx.globalAlpha *= 1 - age * age;
        ctx.strokeStyle = i === 1 ? '#efffd9' : '#74f7ec';
        ctx.lineWidth = 2.8 - age;
        ctx.beginPath();
        ctx.ellipse(0, 0, 6 + age * 107, 3 + age * 29, 0, -0.68, 0.78);
        ctx.stroke();
        ctx.restore();
    }
}

function paperFlight(ctx, t) {
    const path = (u) => [5 + u * 118, -7 - 24 * Math.sin(u * Math.PI) + u * 4];
    ctx.setLineDash([3, 4]);
    const tail = [];
    for (let i = 0; i <= 12; i++) tail.push(path(Math.max(0, t - i / 32)));
    stroke(ctx, tail, '#f3c782', 1.5);
    ctx.setLineDash([]);
    ctx.translate(...path(t));
    ctx.rotate(Math.atan2(4 - 24 * Math.PI * Math.cos(t * Math.PI), 118));
    face(
        ctx,
        [
            [-10, -7],
            [11, 0],
            [-7, 6],
            [-4, 0]
        ],
        '#fff1c5'
    );
    face(
        ctx,
        [
            [-4, 0],
            [11, 0],
            [-7, 6]
        ],
        '#85b5af'
    );
}

function gateLaunch(ctx, t) {
    const charge = Math.min(1, t / 0.3);
    const run = Math.max(0, (t - 0.3) / 0.7);
    ctx.shadowColor = '#f2a8ff';
    ctx.shadowBlur = 5;
    ctx.strokeStyle = '#edbbff';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.ellipse(0, -6, 4 + charge * 8, 5 + charge * 12, 0, 0, Math.PI * 2);
    ctx.stroke();
    if (!run) return;
    ctx.translate(run * (58 + run * 95), -6 - 6 * Math.sin(run * Math.PI));
    ctx.fillStyle = '#faaf60';
    ctx.fillRect(-11 - run * 28, -2, 11 + run * 28, 4);
    ctx.fillStyle = '#fff0af';
    ctx.fillRect(-13, -1, 10, 2);
    face(
        ctx,
        [
            [-9, -9],
            [-1, -5],
            [3, -4],
            [12, 0],
            [3, 4],
            [-1, 5],
            [-9, 9],
            [-6, 2],
            [-6, -2]
        ],
        '#ada1eb'
    );
    ctx.fillStyle = '#a0fff1';
    ctx.fillRect(-2, -2, 7, 4);
}
