import { face, stroke } from './canvasPaths.js';
import { stationEffect, stationPositions } from './stationEffects.js';

// 同一套图形分别作为顶栏的小徽记、工作台的投影和地景里的设施。
function foxStudy(ctx, power) {
    const tip = -29 - power * 3;
    const head = [
        [-23, tip],
        [-7, -17],
        [8, -17],
        [23, tip],
        [21, 0],
        [14, 12],
        [0, 23],
        [-15, 12],
        [-22, 0]
    ];
    face(ctx, head, '#244753');
    stroke(ctx, [...head, head[0]], '#83c9c5', 1.25);
    face(ctx, [head[0], [-15, -5], [-8, -14]], '#599293');
    face(ctx, [head[3], [15, -5], [8, -14]], '#72a49f');
    for (const dir of [-1, 1]) {
        ctx.save();
        ctx.scale(dir, 1);
        face(
            ctx,
            [
                [20, 0],
                [6, -8],
                [0, 15],
                [6, 10]
            ],
            '#3d656f'
        );
        stroke(
            ctx,
            [
                [19, -2],
                [6, -8],
                [0, 15],
                [0, 22]
            ],
            '#79acac'
        );
        stroke(
            ctx,
            [
                [14, 0],
                [7, 2]
            ],
            '#ccede2',
            1.6
        );
        ctx.restore();
    }
    face(
        ctx,
        [
            [-4, 14],
            [4, 14],
            [0, 19]
        ],
        '#d2e6d7'
    );
}

function paperKite(ctx, power) {
    ctx.rotate(-0.18 + power * 0.12);
    face(
        ctx,
        [
            [0, -26],
            [20, -6],
            [0, 24],
            [-20, -6]
        ],
        '#d69f6f'
    );
    face(
        ctx,
        [
            [0, -26],
            [0, -6],
            [-20, -6]
        ],
        '#efc982'
    );
    face(
        ctx,
        [
            [0, -6],
            [20, -6],
            [0, 24]
        ],
        '#8cae98'
    );
    stroke(
        ctx,
        [
            [0, -25],
            [0, 24],
            [7, 30],
            [4, 37],
            [13, 41]
        ],
        '#d2caa6',
        1.5
    );
    stroke(
        ctx,
        [
            [-20, -6],
            [20, -6]
        ],
        '#ffe2ab'
    );
    for (const [x, y] of [
        [6, 30],
        [8, 38]
    ])
        face(
            ctx,
            [
                [x - 4, y - 2],
                [x + 4, y + 2],
                [x + 4, y - 2],
                [x - 4, y + 2]
            ],
            '#d89493'
        );
}

function starGate(ctx, power) {
    const gate = [
        [-25, 17],
        [-25, -6],
        [-9, -22],
        [12, -22],
        [25, -9],
        [25, 17]
    ];
    stroke(ctx, gate, '#524563', 6);
    stroke(ctx, gate, power > 0.2 ? '#ffe2af' : '#d79ad5', 2);
    stroke(
        ctx,
        [
            [-19, 17],
            [-19, -4],
            [-6, -16],
            [9, -16],
            [19, -6],
            [19, 17]
        ],
        '#84d2d2',
        1.5
    );
    for (let i = 0; i < 3; i++) {
        const x = -9 + i * 8;
        face(
            ctx,
            [
                [x - 3, -5],
                [x + 1, -5],
                [x + 5, 0],
                [x + 1, 5],
                [x - 3, 5],
                [x, 0]
            ],
            '#d9b282'
        );
    }
    stroke(
        ctx,
        [
            [-30, 20],
            [30, 20]
        ],
        '#827397',
        2
    );
}

const marks = { tools: foxStudy, learn: paperKite, games: starGate };
const colors = { tools: '#80bbb9', learn: '#cfb78a', games: '#b998d4' };

export function benchProjection(ctx, kind, pulse) {
    ctx.save();
    const ink = colors[kind];
    if (kind !== 'learn') {
        stroke(
            ctx,
            [
                [-70, 55],
                [-70, -116],
                [-56, -130],
                [38, -130]
            ],
            ink + '61'
        );
        stroke(
            ctx,
            [
                [68, -97],
                [68, 36],
                [56, 48],
                [37, 48]
            ],
            ink + '59'
        );
        for (let i = 0; i < 9; i++)
            stroke(
                ctx,
                [
                    [-70, -87 + i * 9],
                    [-70 + (i % 4 === 0 ? 9 : 4), -87 + i * 9]
                ],
                ink + '78'
            );
    }
    ctx.translate(0, -85);
    ctx.scale(1.19, 1.19);
    const halo = ctx.createRadialGradient(0, 0, 2, 0, 0, 45);
    halo.addColorStop(0, ink + '3b');
    halo.addColorStop(1, ink + '00');
    ctx.fillStyle = halo;
    ctx.fillRect(-45, -45, 90, 90);
    marks[kind](ctx, pulse);
    ctx.restore();
}

export function lintelDetails(ctx, w, kind, t) {
    const ink = colors[kind],
        power = Math.sin(Math.PI * t);
    for (const [x, flip] of [
        [w * 0.17, 1],
        [w * 0.81, -1]
    ]) {
        ctx.save();
        ctx.translate(x, 16);
        ctx.scale(flip, 1);
        if (kind === 'tools') {
            face(
                ctx,
                [
                    [-28, -8],
                    [-21, -12],
                    [16, -12],
                    [26, -3],
                    [18, 6],
                    [-20, 6]
                ],
                '#162f39'
            );
            stroke(
                ctx,
                [
                    [-28, -8],
                    [-21, -12],
                    [16, -12],
                    [26, -3]
                ],
                '#68999a'
            );
            for (let i = 0; i < 6; i++) {
                const h = 2 + Math.abs(Math.sin(i * 1.3 + t * 4)) * 8;
                ctx.fillStyle = i < 3 ? '#9cccba' : '#658990';
                ctx.fillRect(-17 + i * 5, 3 - h, 3, h);
            }
        } else if (kind === 'learn') {
            ctx.scale(0.4, 0.4);
            paperKite(ctx, power);
        } else {
            ctx.strokeStyle = '#bd97bf';
            ctx.beginPath();
            ctx.ellipse(0, 0, 16, 5, -0.35, 0, Math.PI * 2);
            ctx.stroke();
            ctx.fillStyle = '#9376aa';
            ctx.fillRect(-6, -7, 12, 14);
            ctx.fillRect(-8, -4, 16, 8);
            ctx.fillStyle = '#eac39a';
            ctx.fillRect(-4, -5, 7, 2);
        }
        stroke(
            ctx,
            [
                [28, 8],
                [34, 8],
                [39, 12],
                [50, 12]
            ],
            ink + '80'
        );
        ctx.restore();
    }
}

export function horizonDetails(ctx, w, kind, arrival, activations) {
    for (const position of stationPositions(w)) {
        const x = w * position;
        const received = Math.max(
            0,
            Math.min(1, arrival * 4 - 6 * Math.min(position, 1 - position))
        );
        const local = activations?.get(position) ?? 0;
        const signal = Math.max(Math.sin(local * Math.PI), received);
        ctx.save();
        ctx.translate(x, kind === 'games' ? 31 : 37);
        ctx.save();
        if (kind === 'tools') {
            stroke(
                ctx,
                [
                    [-13, 9],
                    [0, -12],
                    [12, 8]
                ],
                '#60878d',
                1.7
            );
            stroke(
                ctx,
                [
                    [0, -12],
                    [0, 10]
                ],
                '#80a5a3',
                1.5
            );
            ctx.save();
            ctx.translate(0, -14);
            ctx.rotate(-0.3 + signal * 0.38);
            face(
                ctx,
                [
                    [-13, -4],
                    [13, -4],
                    [8, 3],
                    [2, 6],
                    [-6, 4]
                ],
                '#53777e'
            );
            stroke(
                ctx,
                [
                    [-13, -4],
                    [13, -4]
                ],
                '#b0d8cd',
                1.6
            );
            stroke(
                ctx,
                [
                    [0, 4],
                    [3, -9]
                ],
                '#82a8a7'
            );
            ctx.restore();
            ctx.fillStyle = signal > 0.25 ? '#ffe69b' : '#c09d70';
            ctx.fillRect(1, -25, 3, 3);
        } else if (kind === 'learn') {
            ctx.fillStyle = '#d3bd8d';
            ctx.fillRect(-11, -11, 22, 17);
            face(
                ctx,
                [
                    [-15, -10],
                    [-3, -23],
                    [4, -23],
                    [15, -10]
                ],
                '#b58577'
            );
            ctx.fillStyle = '#927761';
            ctx.fillRect(2, -3, 5, 9);
            ctx.fillStyle = signal > 0.25 ? '#ffdf93' : '#81a69c';
            ctx.fillRect(-7, -6, 5, 5);
            ctx.fillStyle = '#dcb97b';
            ctx.fillRect(5, -22, 3, 6);
        } else {
            ctx.translate(0, -4);
            ctx.scale(0.82, 0.82);
            starGate(ctx, signal);
        }
        ctx.restore();
        if (local > 0 && local < 1) stationEffect(ctx, kind, position, local);
        ctx.restore();
    }
}
