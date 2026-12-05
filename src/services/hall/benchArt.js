import { face, stroke } from './canvasPaths.js';
import { benchProjection } from './hallVignettes.js';
import { drawBenchLink, drawInstruments } from './projectionArt.js';
import { lamps, flowers, finishes } from '../../config/exhibitBench.js';

// 等角投影的薄片同时用于爆炸视图和花园的草皮、土层。
function slab(ctx, x, y, width, height, colors) {
    const side = width * 0.42;
    face(
        ctx,
        [
            [x - width, y],
            [x, y + side],
            [x, y + side + height],
            [x - width, y + height]
        ],
        colors[1]
    );
    face(
        ctx,
        [
            [x, y + side],
            [x + width, y],
            [x + width, y + height],
            [x, y + side + height]
        ],
        colors[2]
    );
    face(
        ctx,
        [
            [x - width, y],
            [x, y - side],
            [x + width, y],
            [x, y + side]
        ],
        colors[0]
    );
}

function drawSpecimen(ctx, finish, pulse) {
    const colors = finishes[finish];
    stroke(
        ctx,
        [
            [0, -78],
            [0, 76]
        ],
        '#6eb9bc65'
    );
    // 球面与底板分层，亮带形状与模型的粗糙度对应。
    for (const [level, shades] of [
        [36, ['#244a55', '#17323d', '#132b34']],
        [22, ['#40727b', '#264650', '#1c3741']],
        [8, ['#659996', '#34595f', '#264851']]
    ])
        slab(ctx, 0, level + pulse * (level / 10), 38, 3, shades);
    const y = -24 - pulse * 11;
    const fill = ctx.createRadialGradient(-9, y - 14, 1, 0, y, 29);
    const stops = [
        ['#effff8', colors.color, '#4d989b', '#183843'],
        ['#ffffff', '#9cbbcc', '#263341', '#d6f5ff'],
        ['#f4cab4', '#e0a083', '#bb795e', '#97604f']
    ][finish];
    [0, 0.34, 0.68, 1].forEach((stop, i) => fill.addColorStop(stop, stops[i]));
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.arc(0, y, 27, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#c8fff787';
    ctx.stroke();
    stroke(
        ctx,
        [
            [-42, -63],
            [-49, -63],
            [-49, 52],
            [-43, 52]
        ],
        '#74b7bc73'
    );
    for (let i = 0; i < 13; i++)
        stroke(
            ctx,
            [
                [-49, -59 + i * 9],
                [-49 + (i % 3 === 0 ? 7 : 3), -59 + i * 9]
            ],
            '#89d6d58f'
        );
}

const petals = [
    ['.pp.p.', 'pppppp', '.pyyp.', 'ppyypp', '.pppp.', '..p.p.'],
    ['..pp..', '.pppp.', 'ppyypp', 'ppyypp', '.pppp.', '..pp..'],
    ['..pp..', '.pppp.', '.pppp.', 'pppppp', 'ppyypp', '.p..p.']
];

function garden(ctx, planted, selected, pulse) {
    slab(ctx, 0, 24, 52, 11, ['#60895c', '#78573c', '#513e34']);
    slab(ctx, 0, 22, 52, 4, ['#93aa68', '#688b58', '#4e7951']);
    const slots = [
        [-22, 20, 24],
        [8, 11, 36],
        [24, 29, 20]
    ];
    slots.forEach(([x, y, height], i) => {
        const open = planted.includes(i);
        const top = y - (open ? height : 7) - pulse * (i === selected ? 9 : 4);
        ctx.fillStyle = '#4d8761';
        ctx.fillRect(x, top, 3, y - top);
        ctx.fillStyle = '#a6ca77';
        ctx.fillRect(x - 6, top + 4, 6, 3);
        ctx.fillStyle = '#77a965';
        ctx.fillRect(x + 3, top + 1, 5, 4);
        if (!open) return;
        petals[i].forEach((row, r) =>
            Array.from(row).forEach((cell, c) => {
                if (cell === '.') return;
                ctx.fillStyle = cell === 'y' ? '#704a3c' : flowers[i].color;
                ctx.fillRect(x - 8 + c * 3, top - 14 + r * 3, 3, 3);
            })
        );
    });
}

function lightBank(ctx, selected, pulse) {
    face(
        ctx,
        [
            [-42, -48],
            [-35, -54],
            [37, -54],
            [44, -47],
            [44, 47],
            [37, 54],
            [-35, 54],
            [-42, 47]
        ],
        '#363344'
    );
    ctx.fillStyle = '#111421';
    ctx.fillRect(-38, -46, 78, 92);
    for (let col = 0; col < 9; col++) {
        const bank = selected < 0 ? 0 : selected;
        const curve = Math.abs(Math.cos(col * 0.58 + bank * 1.52 + pulse * 2.6));
        const count = Math.floor(2 + curve * (selected < 0 ? 5 : 7) + pulse * 2);
        for (let row = 0; row < 11; row++) {
            ctx.fillStyle =
                row >= count ? '#292b38' : lamps[(bank + Math.floor(row / 4)) % 3].color;
            ctx.fillRect(-32 + col * 7.5, 33 - row * 6.6, 5, 4);
        }
    }
    stroke(
        ctx,
        [
            [-32, 47],
            [-13, 47]
        ],
        '#f7c67c',
        2
    );
    stroke(
        ctx,
        [
            [13, -48],
            [31, -48]
        ],
        '#82e4ed',
        2
    );
}

function corner(ctx, kind, pulse) {
    if (kind === 'tools') {
        for (let i = 0; i < 3; i++)
            slab(ctx, 19, 15 - i * (7 + pulse * 6), 16, 2, ['#77b6b4', '#3e747b', '#29525f']);
        stroke(
            ctx,
            [
                [42, 10],
                [62, 10],
                [71, 1],
                [154, 1]
            ],
            '#69b5b56b'
        );
        for (let i = 0; i < 20; i++)
            stroke(
                ctx,
                [
                    [79 + i * 4, 5],
                    [79 + i * 4, i % 5 === 0 ? 12 : 8]
                ],
                '#89cdc880'
            );
    } else if (kind === 'learn') {
        for (const [x, y, s] of [
            [0, 0, 1],
            [57, 5, 0.62],
            [104, -2, 0.42]
        ]) {
            ctx.save();
            ctx.translate(x + pulse * 25 * s, y - pulse * 4);
            ctx.scale(s, s);
            ctx.fillStyle = '#708d92';
            ctx.fillRect(0, 11, 42, 4);
            ctx.fillStyle = '#c4d7c8';
            ctx.fillRect(0, 6, 42, 6);
            ctx.fillRect(7, 1, 28, 8);
            ctx.fillRect(14, -4, 14, 9);
            ctx.restore();
        }
    } else {
        for (let i = 0; i < 5; i++)
            face(
                ctx,
                [
                    [i * 13, 12],
                    [i * 13 + 12, -5],
                    [i * 13 + 21, -5],
                    [i * 13 + 9, 12]
                ],
                i < 2 + pulse * 4 ? '#ea93c4' : '#796499'
            );
        stroke(
            ctx,
            [
                [70, 12],
                [86, -5],
                [147, -5]
            ],
            '#aa8ad998'
        );
        stroke(
            ctx,
            [
                [79, 14],
                [92, 1],
                [125, 1]
            ],
            '#73d6df94'
        );
    }
}

function drawBridge(ctx, kind, accent, progress, planted) {
    // 左侧操作台到主展品之间留一层低对比度中景，动作经过时才提亮。
    const pulse = Math.sin(progress * Math.PI);
    ctx.globalAlpha = 0.43 + pulse * 0.27;
    if (kind === 'tools') {
        ctx.setLineDash([3, 5]);
        stroke(
            ctx,
            [
                [-98, 49],
                [27, -4],
                [109, 29]
            ],
            accent
        );
        stroke(
            ctx,
            [
                [0, 75],
                [0, -82]
            ],
            accent
        );
        ctx.setLineDash([]);
        for (const [level, size] of [
            [21, 45],
            [-5, 38],
            [-31, 31]
        ]) {
            const y = level + level * 0.18 * pulse;
            const corners = [
                [-size, y],
                [0, y - size * 0.45],
                [size, y],
                [0, y + size * 0.45],
                [-size, y]
            ];
            face(ctx, corners, '#58bcb926');
            stroke(ctx, corners, accent, 1.4);
            stroke(
                ctx,
                [
                    [-size, y],
                    [-size, y + 5],
                    [0, y + size * 0.45 + 5],
                    [size, y + 5],
                    [size, y]
                ],
                accent
            );
        }
        stroke(
            ctx,
            [
                [20, -40],
                [36, -53],
                [70, -53]
            ],
            accent
        );
        ctx.fillStyle = accent;
        ctx.fillRect(70, -55, 4, 4);
    } else if (kind === 'learn') {
        // 翻开的方格本，已种下的花在右页留下对应的像素印记。
        const left = [
            [-52, -20],
            [-14, -29],
            [0, -21],
            [0, 22],
            [-14, 15],
            [-52, 24]
        ];
        const right = [
            [0, -21],
            [13, -28],
            [52, -19],
            [52, 24],
            [13, 15],
            [0, 22]
        ];
        for (const page of [left, right]) {
            face(ctx, page, '#dfc18a30');
            stroke(ctx, [...page, page[0]], '#f1d6a3', 2);
        }
        for (let i = 0; i < 4; i++)
            stroke(
                ctx,
                [
                    [-44, -11 + i * 7],
                    [-20, -17 + i * 7]
                ],
                '#debb7c'
            );
        for (let i = 0; i < 3; i++) {
            ctx.fillStyle = planted.includes(i) ? flowers[i].color : '#b8a991';
            ctx.fillRect(11 + i * 10, -10 + i * 3, 6, 6);
        }
        for (const [x, y] of [
            [-68, 26],
            [30, -43],
            [70, -32],
            [80, -45]
        ]) {
            ctx.fillStyle = '#f6cc81';
            ctx.fillRect(x - 4, y - 1, 9, 3);
            ctx.fillRect(x - 1, y - 4, 3, 9);
        }
    } else {
        for (const [x, y, size] of [
            [-47, 18, 13],
            [1, -3, 17],
            [58, -23, 20]
        ]) {
            ctx.save();
            ctx.translate(x, y - pulse * 8);
            ctx.scale(size / 20, size / 20);
            const rim = [
                [-17, -12],
                [-9, -20],
                [8, -20],
                [17, -12],
                [17, 12],
                [8, 20],
                [-9, 20],
                [-17, 12]
            ];
            face(ctx, rim, '#c58649');
            ctx.translate(-4, -2);
            face(ctx, rim, '#e8c77f');
            stroke(ctx, [...rim, rim[0]], '#ffe4af', 1.5);
            face(
                ctx,
                [
                    [-2, -11],
                    [6, -11],
                    [2, -2],
                    [8, -2],
                    [-5, 12],
                    [-2, 3],
                    [-9, 3]
                ],
                '#835173'
            );
            ctx.restore();
        }
        stroke(
            ctx,
            [
                [-83, 38],
                [-54, 38],
                [-37, 28]
            ],
            '#c192e1'
        );
        stroke(
            ctx,
            [
                [58, 6],
                [75, -4],
                [94, -4]
            ],
            '#79d9e1'
        );
    }
}

export function paintBench(ctx, w, h, kind, selected, planted, progress, projection, show, source) {
    const mobile = window.matchMedia('(max-width: 760px)').matches;
    const scale = mobile ? Math.min(0.54, w / 650) : Math.min(1.34, w / 1230);
    const accent = { tools: '#83cdc7', learn: '#e4bd79', games: '#ca9ce6' }[kind];
    const x = w - (mobile ? 30 : w * 0.056);
    const y = mobile ? 134 : h * 0.57;
    ctx.save();
    ctx.translate(mobile ? 12 : w * 0.051, mobile ? 21 : Math.min(h * 0.085, 42));
    ctx.scale(scale, scale);
    const pulse = Math.sin(progress * Math.PI);
    corner(ctx, kind, pulse);
    ctx.restore();

    if (projection) {
        let local = null;
        if (show !== null) {
            const reverse = source === 'projection';
            const flight = reverse ? (show - 0.18) / 0.46 : show / 0.4;
            drawBenchLink(ctx, projection.title, projection, accent, flight, reverse);
            local = reverse ? show : Math.max(0, (show - 0.32) / 0.68);
        }
        const lift = local === null ? 0 : Math.sin(local * Math.PI);
        ctx.save();
        ctx.translate(projection.x, projection.y);
        ctx.scale(projection.scale, projection.scale);
        drawBridge(ctx, kind, accent, local ?? progress, planted);
        ctx.save();
        if (kind === 'learn') ctx.translate(Math.sin((local ?? 0) * Math.PI * 2) * 13, -lift * 18);
        benchProjection(ctx, kind, Math.max(lift, pulse));
        ctx.restore();
        drawInstruments(ctx, kind, local);
        ctx.restore();
    }
    if (!mobile) {
        // 从铭牌下方沿展台底缘接到右侧装置，给展品和主入口留出轮廓空间。
        const floor = h - 17;
        const line = [
            [w * 0.055, floor - 7],
            [w * 0.27, floor - 7],
            [w * 0.27 + 7, floor],
            [x - 18, floor],
            [x, floor - 18],
            [x, y + 68 * scale]
        ];
        stroke(ctx, line, accent + '51');
        stroke(
            ctx,
            [
                [w * 0.055, floor - 7],
                [w * 0.1, floor - 7]
            ],
            accent + 'af',
            2
        );
        if (progress < 1) {
            ctx.save();
            const beam = ctx.createLinearGradient(0, 0, w, 0);
            const point = 0.05 + progress * 0.9;
            beam.addColorStop(Math.max(0, point - 0.09), 'transparent');
            beam.addColorStop(point, accent);
            beam.addColorStop(Math.min(1, point + 0.015), 'transparent');
            stroke(ctx, line, beam, 2.5);
            ctx.restore();
        }
    }
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    if (kind === 'tools') drawSpecimen(ctx, selected, pulse);
    if (kind === 'learn') garden(ctx, planted, selected, pulse);
    if (kind === 'games') lightBank(ctx, selected, pulse);
    ctx.restore();
}
