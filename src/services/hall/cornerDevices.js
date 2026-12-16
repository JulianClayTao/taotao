import { face, oval, flower, stroke } from './canvasPaths.js';

function prism(ctx, travel, energy) {
    const housing = [
        [-13, -8],
        [-8, -13],
        [8, -13],
        [13, -8],
        [13, 8],
        [8, 13],
        [-8, 13],
        [-13, 8],
        [-13, -8]
    ];
    face(ctx, housing, '#122c36');
    stroke(ctx, housing, '#689ba2', 1.25);
    ctx.fillStyle = '#081920';
    ctx.beginPath();
    ctx.arc(0, 0, 10, 0, Math.PI * 2);
    ctx.fill();
    for (const x of [-10, 8]) {
        ctx.fillStyle = '#adbdaf';
        ctx.fillRect(x, -9, 2, 2);
        ctx.fillRect(x, 7, 2, 2);
    }
    ctx.save();
    ctx.rotate((travel * Math.PI) / 2);
    face(
        ctx,
        [
            [-6, -7],
            [9, 0],
            [0, 2]
        ],
        energy > 0.3 ? '#e9fff2' : '#a0e1d9'
    );
    face(
        ctx,
        [
            [-6, -7],
            [0, 2],
            [-5, 7]
        ],
        '#549b9e'
    );
    face(
        ctx,
        [
            [-5, 7],
            [0, 2],
            [9, 0]
        ],
        '#68c4be'
    );
    stroke(
        ctx,
        [
            [0, 2],
            [9, 0]
        ],
        '#d1f6e7'
    );
    ctx.restore();
    ctx.fillStyle = energy > 0.35 ? '#abffdf' : '#386c72';
    ctx.fillRect(-3, 10, 6, 2);
}

function bud(ctx, work, release, energy) {
    const spring = Math.sin(Math.PI * work);
    const spread = Math.max(0, (work - 0.32) / 0.68) * (1 - release);
    oval(ctx, 0, 8, 8, 3, '#385d49');
    oval(ctx, 0, 4, 1.5, 6, '#729d69');
    for (const dir of [-1, 1]) {
        oval(ctx, dir * 5, 4, 5, 2.6, '#98c28e', dir * -0.5);
    }
    flower(ctx, 0, -3 + spring * 3, 6 + spread * 4, '#f5a397');
    ctx.globalAlpha = 1 - release;
    oval(ctx, 0, -6 + spring * 6 + release * 18, 3, 4, energy > 0.15 ? '#ffdf88' : '#eab16d');
}

function flipper(ctx, work, release, energy) {
    const board = [
        [-13, -8],
        [-8, -13],
        [8, -13],
        [13, -8],
        [13, 8],
        [8, 13],
        [-8, 13],
        [-13, 8],
        [-13, -8]
    ];
    face(ctx, board, '#2d263c');
    stroke(ctx, board, '#a18bb5', 1.2);
    stroke(
        ctx,
        [
            [-10, 4],
            [-10, -5],
            [-6, -9],
            [3, -9]
        ],
        '#5d526e',
        1.5
    );
    // 先压下，再在短行程中弹出。出光期间回到原来的挡位。
    const cock = Math.min(1, work / 0.56);
    const kick = Math.min(1, Math.max(0, (work - 0.56) / 0.24));
    ctx.save();
    ctx.translate(-6, -4);
    ctx.rotate((1.18 * kick - 0.56 * cock) * (1 - release) + 0.26);
    const lever = [
        [-2, -2],
        [12, -2],
        [15, 0],
        [12, 3],
        [0, 4],
        [-2, 2]
    ];
    face(ctx, lever, '#d9a1c2');
    stroke(
        ctx,
        [
            [-1, -2],
            [11, -2],
            [14, 0]
        ],
        '#ffe5bb',
        1.5
    );
    ctx.fillStyle = '#85e1db';
    ctx.fillRect(-1, -1, 3, 3);
    ctx.restore();
    ctx.fillStyle = energy > 0.25 ? '#ffe798' : '#ae91a5';
    ctx.globalAlpha = 1 - release;
    ctx.beginPath();
    ctx.arc(5 - 3 * release, 2 + 3 * kick + 7 * release, 2.5, 0, Math.PI * 2);
    ctx.fill();
}

export function drawCornerDevice(ctx, joint, kind, work, release, energy) {
    ctx.save();
    ctx.translate(joint.x, joint.y);
    ctx.scale(joint.right ? -joint.scale : joint.scale, joint.scale);
    if (joint.bottom) ctx.rotate(-Math.PI / 2);
    if (energy > 0) {
        ctx.shadowColor = { tools: '#75f4e4', learn: '#f4c284', games: '#dfa1f8' }[kind];
        ctx.shadowBlur = 4 * energy;
    }
    if (kind === 'tools') prism(ctx, work * (1 - release), energy);
    if (kind === 'learn') bud(ctx, work, release, energy);
    if (kind === 'games') flipper(ctx, work, release, energy);
    ctx.restore();
}
