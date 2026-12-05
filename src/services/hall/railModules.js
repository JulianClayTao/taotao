import { face, stroke } from './canvasPaths.js';

function scanner(ctx, index, light) {
    const rim = [
        [-25, -31],
        [12, -31],
        [25, -18],
        [25, 22],
        [16, 31],
        [-18, 31],
        [-25, 24],
        [-25, -31]
    ];
    face(ctx, rim, '#112b35');
    stroke(ctx, rim, '#4e8086');
    stroke(
        ctx,
        [
            [-24, -16],
            [-24, -26],
            [-18, -32],
            [2, -32]
        ],
        '#92c1bc',
        2
    );
    ctx.fillStyle = '#081821';
    ctx.fillRect(-20, -17, 40, 36);
    ctx.strokeStyle = '#416870';
    ctx.lineWidth = 1;
    if (index === 1) {
        for (const size of [15, 10]) {
            ctx.beginPath();
            ctx.arc(0, 1, size, 0, Math.PI * 2);
            ctx.stroke();
        }
        const a = -1.1 + light * 2.6;
        stroke(
            ctx,
            [
                [0, 1],
                [Math.cos(a) * 15, 1 + Math.sin(a) * 15]
            ],
            '#a4dbcf',
            2
        );
    } else if (index === 0) {
        for (const y of [-6, 0, 6])
            stroke(
                ctx,
                [
                    [-14, y],
                    [0, y - 6],
                    [14, y],
                    [0, y + 6],
                    [-14, y]
                ],
                '#77aaa8'
            );
    } else {
        stroke(
            ctx,
            [
                [-18, 4],
                [-12, 4],
                [-7, -5],
                [-3, 10],
                [3, -11],
                [7, 3],
                [17, 3]
            ],
            '#78c6ba',
            2
        );
    }
    for (let i = 0; i < 6; i++) {
        ctx.fillStyle = i < 2 + light * 4 ? '#abebd7' : '#34535e';
        ctx.fillRect(-18 + i * 6, 23, 4, 2);
    }
    if (light > 0) {
        ctx.fillStyle = `rgba(174,255,225,${light * 0.8})`;
        ctx.fillRect(-18, -15 + 29 * light, 36, 2);
    }
}

function blossom(ctx, index, light) {
    const shades = ['#d89cb2', '#deb875', '#91adb9'];
    for (const [x, y, size] of [
        [-12, 2, 0.8],
        [8, -12, 1],
        [17, 6, 0.62]
    ]) {
        ctx.save();
        ctx.translate(x, y - 4 * light);
        ctx.scale(size, size);
        ctx.fillStyle = '#759379';
        ctx.fillRect(-1, 3, 3, 24);
        ctx.fillStyle = '#99ac74';
        ctx.fillRect(-7, 13, 7, 4);
        ctx.fillRect(2, 9, 6, 4);
        ctx.fillStyle = shades[index];
        ctx.fillRect(-10, -3, 20, 7);
        ctx.fillRect(-4, -9, 8, 18);
        ctx.fillStyle = light > 0.2 ? '#fff6ad' : '#f5d28b';
        ctx.fillRect(-3, -3, 6, 6);
        ctx.restore();
    }
    face(
        ctx,
        [
            [-24, 24],
            [0, 18],
            [25, 24],
            [0, 32]
        ],
        '#81986a'
    );
    face(
        ctx,
        [
            [-24, 24],
            [0, 32],
            [25, 24],
            [19, 32],
            [0, 40],
            [-18, 33]
        ],
        '#4a6355'
    );
}

function arcadePanel(ctx, index, light) {
    const casing = [
        [-22, -29],
        [14, -29],
        [25, -17],
        [25, 22],
        [17, 30],
        [-18, 30],
        [-25, 23],
        [-25, -22],
        [-22, -29]
    ];
    face(ctx, casing, '#262339');
    stroke(ctx, casing, '#7a6a91');
    ctx.fillStyle = '#121521';
    ctx.fillRect(-19, -18, 38, 33);
    const colors = ['#c79dd3', '#88c9cd', '#e8b779'];
    for (let col = 0; col < 5; col++) {
        const height = 2 + Math.round((1 + Math.sin(col + index * 2)) * 1.3 + light * 2);
        for (let row = 0; row < 7; row++) {
            ctx.fillStyle = row < height ? colors[(index + Math.floor(row / 3)) % 3] : '#333043';
            ctx.fillRect(-16 + col * 7, 9 - row * 4, 5, 2.7);
        }
    }
    stroke(
        ctx,
        [
            [-17, 22],
            [5, 22],
            [10, 17],
            [19, 17]
        ],
        light > 0.15 ? '#ffe3a1' : '#977fa8',
        2
    );
    ctx.fillStyle = '#ad88ae';
    ctx.fillRect(-15, -24, 10, 2);
}

const modules = { tools: scanner, learn: blossom, games: arcadePanel };

export function drawRailModules(ctx, w, h, kind, side, glowAt) {
    const scale = Math.min(1.46, w / 76, h / 410);
    const positions = side === 'left' ? [0.17, 0.48, 0.81] : [0.22, 0.54, 0.84];
    const ink = { tools: '#3e6872', learn: '#5a735e', games: '#685573' }[kind];
    positions.forEach((fraction, index) => {
        const y = h * fraction;
        const x = w * 0.55;
        stroke(
            ctx,
            [
                [w * 0.23, y - 49 * scale],
                [w * 0.23, y - 38 * scale],
                [x, y - 25 * scale],
                [x, y + 25 * scale],
                [w * 0.23, y + 40 * scale]
            ],
            ink
        );
        ctx.save();
        ctx.translate(x, y);
        ctx.scale(scale, scale);
        modules[kind](ctx, index, glowAt(y));
        ctx.restore();
    });
}
