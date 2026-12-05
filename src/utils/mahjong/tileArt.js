import { HONORS } from './tiles.js';

const INKS = ['#982023', '#123e58', '#075b42'];
const DIGITS = '一二三四五六七八九';
const LAYOUTS = [
    [[0, 0]],
    [
        [0, -1],
        [0, 1]
    ],
    [
        [-1, -1],
        [0, 0],
        [1, 1]
    ],
    [
        [-1, -1],
        [1, -1],
        [-1, 1],
        [1, 1]
    ],
    [
        [-1, -1],
        [1, -1],
        [0, 0],
        [-1, 1],
        [1, 1]
    ],
    [
        [-1, -1],
        [1, -1],
        [-1, 0],
        [1, 0],
        [-1, 1],
        [1, 1]
    ],
    [
        [-1, -1.4],
        [0, -1],
        [1, -0.6],
        [-1, 0.35],
        [1, 0.35],
        [-1, 1.35],
        [1, 1.35]
    ],
    [
        [-1, -1.45],
        [1, -1.45],
        [-1, -0.48],
        [1, -0.48],
        [-1, 0.48],
        [1, 0.48],
        [-1, 1.45],
        [1, 1.45]
    ],
    [
        [-1, -1],
        [0, -1],
        [1, -1],
        [-1, 0],
        [0, 0],
        [1, 0],
        [-1, 1],
        [0, 1],
        [1, 1]
    ]
];

function bird(ctx) {
    ctx.fillStyle = INKS[2];
    ctx.beginPath();
    ctx.moveTo(11, 76);
    ctx.quadraticCurveTo(30, 64, 41, 35);
    ctx.bezierCurveTo(50, 14, 68, 24, 62, 38);
    ctx.quadraticCurveTo(64, 62, 42, 70);
    ctx.lineTo(20, 91);
    ctx.lineTo(29, 71);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = INKS[0];
    ctx.beginPath();
    ctx.moveTo(61, 31);
    ctx.lineTo(72, 35);
    ctx.lineTo(61, 38);
    ctx.fill();
    ctx.fillStyle = '#faf0d1';
    ctx.beginPath();
    ctx.arc(56, 31, 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#d8ae56';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(25, 76);
    ctx.quadraticCurveTo(39, 63, 48, 45);
    ctx.stroke();
}

export function createTileArt() {
    return Array.from({ length: 34 }, (_, tile) => {
        const canvas = document.createElement('canvas');
        canvas.width = 160;
        canvas.height = 216;
        const ctx = canvas.getContext('2d');
        ctx.scale(2, 2);
        const rank = (tile % 9) + 1;
        const glaze = ctx.createLinearGradient(0, 0, 80, 108);
        glaze.addColorStop(0, '#fff9e7');
        glaze.addColorStop(1, '#ece2c8');
        ctx.fillStyle = glaze;
        ctx.fillRect(0, 0, 80, 108);
        // 金线留在牌面边缘，给萬字、筒点和竹节留足空间。
        ctx.beginPath();
        ctx.moveTo(9, 3);
        for (const [x, y] of [
            [71, 3],
            [77, 9],
            [77, 99],
            [71, 105],
            [9, 105],
            [3, 99],
            [3, 9]
        ]) {
            ctx.lineTo(x, y);
        }
        ctx.closePath();
        ctx.strokeStyle = '#b19358';
        ctx.lineWidth = 1.2;
        ctx.stroke();
        if (tile < 9) {
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.font = 'bold 47px "Microsoft YaHei", "PingFang SC", sans-serif';
            ctx.fillStyle = '#102b29';
            ctx.fillText(DIGITS[rank - 1], 40, 31);
            ctx.fillStyle = INKS[0];
            ctx.fillText('萬', 40, 79);
        } else if (tile >= 27) {
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.font = 'bold 62px "KaiTi", serif';
            ctx.fillStyle = INKS[1];
            if (tile === 31) ctx.fillStyle = INKS[0];
            if (tile === 32) ctx.fillStyle = INKS[2];
            ctx.fillText(HONORS[tile - 27], 40, 56);
        } else if (tile === 18) {
            bird(ctx);
        } else {
            for (const [col, row] of LAYOUTS[rank - 1]) {
                const x = 40 + col * 21,
                    y = 54 + row * 26;
                ctx.strokeStyle = INKS[(Math.round(row + 2) + rank) % 3];
                ctx.fillStyle = ctx.strokeStyle;
                if (tile < 18) {
                    // 缩到牌河尺寸时仍要分得开外圈、亮环和实心筒点。
                    let radius = 8;
                    if (rank === 1) radius = 25;
                    else if (rank <= 4) radius = 11;
                    ctx.lineWidth = rank === 1 ? 6 : 4.5;
                    ctx.beginPath();
                    ctx.arc(x, y, radius, 0, Math.PI * 2);
                    ctx.stroke();
                    ctx.beginPath();
                    ctx.arc(x, y, radius * 0.48, 0, Math.PI * 2);
                    ctx.fill();
                } else {
                    ctx.fillStyle = row < 0 && rank % 2 ? INKS[0] : INKS[2];
                    const halfLength = rank <= 3 ? 14 : 10;
                    ctx.fillRect(x - 4, y - halfLength, 8, halfLength * 2);
                    ctx.fillRect(x - 6, y - 2, 12, 3.5);
                    for (const offset of [-halfLength, halfLength - 4])
                        ctx.fillRect(x - 7, y + offset, 14, 4);
                }
            }
        }
        return canvas;
    });
}
