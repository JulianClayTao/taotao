import { face, stroke } from './canvasPaths.js';
import { railPort, portHeight } from './friezePorts.js';
import { drawRailModules } from './railModules.js';
import { lintelDetails, horizonDetails } from './hallVignettes.js';

const BIRD = ['11......11', '211....112', '..21..12..', '...22213..', '..11223...', '.11.......'];
const SHIP = [
    '....1....',
    '...121...',
    '...221...',
    '.1223221.',
    '122222221',
    '11.343.11',
    '...444...'
];

function sprite(ctx, rows, colors, x, y, pixel) {
    rows.forEach((row, j) =>
        Array.from(row).forEach((cell, i) => {
            if (cell === '.') return;
            ctx.fillStyle = colors[Number(cell) - 1];
            ctx.fillRect(Math.round(x + i * pixel), Math.round(y + j * pixel), pixel, pixel);
        })
    );
}

function gleam(x, w, t, origin) {
    if (origin != null) {
        if (t >= 1) return 0;
        const distance = Math.abs(x / w - origin);
        return Math.max(0, 1 - Math.abs(distance - t) * 9) * (1 - t * 0.6);
    }
    return Math.max(0, 1 - Math.abs(x / w - (1.22 * t - 0.11)) * 9);
}

function circuit(ctx, w, t, origin) {
    const core = w * 0.55;
    let current;
    if (origin != null && t < 1) {
        current = ctx.createLinearGradient(0, 0, w, 0);
        for (let k = 0; k <= 48; k++) {
            const light = gleam(k, 48, t, origin);
            current.addColorStop(
                k / 48,
                `rgb(${56 + 145 * light}, ${115 + 139 * light}, ${120 + 118 * light})`
            );
        }
    }
    for (let i = 0; i < 3; i++) {
        const y = 8 + i * 7,
            bend = w * (0.24 + i * 0.025);
        stroke(
            ctx,
            [
                [0, y],
                [bend, y],
                [bend + 10, y + 6],
                [core - 18, y + 6],
                [core - 12, y],
                [w * 0.83, y],
                [w * 0.83 + 9, y - 5],
                [w, y - 5]
            ],
            current ?? (i === 1 ? '#428b91' : '#285158')
        );
    }
    for (let x = 13; x < w; x += 47) {
        const charge = gleam(x, w, t, origin);
        ctx.fillStyle = charge > 0.12 ? '#b4fff0' : '#568c91';
        ctx.fillRect(x, 8, 3, 3);
    }
    ctx.fillStyle = '#1e424d';
    ctx.fillRect(core - 16, 3, 32, 26);
    ctx.strokeStyle = '#68b4ae';
    ctx.strokeRect(core - 15.5, 3.5, 31, 25);
    for (let i = 0; i < 5; i++) {
        ctx.fillStyle = '#658e8c';
        ctx.fillRect(core - 10 + i * 5, 0, 2, 3);
        ctx.fillRect(core - 10 + i * 5, 29, 2, 3);
    }
    stroke(
        ctx,
        [
            [core - 8, 18],
            [core - 4, 18],
            [core - 1, 11],
            [core + 3, 21],
            [core + 6, 15],
            [core + 10, 15]
        ],
        '#a1e3d6',
        1.5
    );
}

// 两翼抵达后，页脚由外向内接通，最后一帧保留完整的亮态。
function arrivalAt(x, w, arrival) {
    const distance = 2 * Math.min(x / w, 1 - x / w);
    return Math.min(1, Math.max(0, arrival * 4 - Math.max(0, distance) * 3));
}

function terrain(ctx, w, t, origin, arrival) {
    const cols = Math.ceil(w / 27);
    // 各排共用山形采样，透视偏移和前后遮挡让网面有实际的纵深。
    const rows = [];
    for (let r = 0; r < 6; r++) {
        const row = [];
        for (let c = -1; c <= cols + 1; c++) {
            const x = (c / cols) * w + (5 - r) * 7,
                u = c / cols;
            const ridge =
                Math.exp(-((u - 0.25 - r * 0.013) ** 2) / 0.009) * 24 +
                Math.exp(-((u - 0.76 + r * 0.009) ** 2) / 0.014) * 21;
            const lift =
                (ridge * (0.7 + 0.3 * Math.sin(u * 31 + r * 0.62)) +
                    3 * Math.cos(u * 22 + r * 0.7)) *
                (1 - r * 0.1);
            row.push([x, 35 + r * 5 - lift]);
        }
        rows.push(row);
        if (r === 0) continue;
        const previous = rows[r - 1];
        face(ctx, [...previous, ...row.slice().reverse()], r % 2 ? '#10232d' : '#102731');
        stroke(ctx, previous, '#346069');
        for (let c = 0; c < row.length; c++) {
            const glow = gleam(row[c][0], w, t, origin);
            stroke(ctx, [previous[c], row[c]], glow > 0.3 ? '#70bab4' : '#294e59');
            const mapped = arrivalAt(row[c][0], w, arrival);
            if (mapped > 0 && c > 0) {
                ctx.globalAlpha = mapped;
                stroke(
                    ctx,
                    [previous[c - 1], row[c], previous[c]],
                    glow > 0.3 ? '#b4ffed' : '#5fa8ab'
                );
                ctx.fillStyle = '#abf5df';
                ctx.fillRect(row[c][0] - 1, row[c][1] - 1, 2, 2);
                ctx.globalAlpha = 1;
            }
        }
    }
    stroke(ctx, rows[5], '#416e75');
    for (let i = 2; i < rows[2].length - 2; i += 7) {
        const [x, y] = rows[2][i];
        ctx.fillStyle = '#88c2be';
        ctx.fillRect(x - 1, y - 1, 3, 3);
    }
}

function flight(ctx, w, t, origin, arrival, relay) {
    const y = 16;
    ctx.setLineDash([2, 6]);
    ctx.strokeStyle = '#8d805b';
    ctx.beginPath();
    ctx.moveTo(0, y + 4);
    ctx.bezierCurveTo(w * 0.27, -6, w * 0.66, 38, w, y - 7);
    ctx.stroke();
    ctx.setLineDash([]);
    for (const [fraction, base, size] of [
        [0.34, 3, 2],
        [0.41, 11, 1.5],
        [0.46, 5, 1]
    ]) {
        const lift = Math.sin(t * Math.PI);
        const flying = origin != null && t < 1;
        ctx.save();
        ctx.translate(
            w * fraction + lift * (flying ? Math.min(95, w * 0.13) : 17),
            base - lift * 3
        );
        if (flying) {
            ctx.translate(0, 5);
            ctx.scale(1, 1 - Math.sin(t * Math.PI * 8) * 0.52 * lift);
            ctx.translate(0, -5);
        }
        sprite(ctx, BIRD, ['#637e8c', '#aac6ba', '#ffcd88'], 0, 0, size);
        ctx.restore();
    }
    for (const f of [0.08, 0.71, 0.9]) {
        const x = w * f;
        ctx.fillStyle = '#7e9188';
        ctx.fillRect(x, 15, 19, 3);
        ctx.fillRect(x + 5, 11, 9, 4);
    }
    if (relay && t > 0.1 && t < 0.56) {
        const u = (t - 0.1) / 0.46;
        for (const edge of [0, 1]) {
            const x = w * (0.41 + (edge - 0.41) * u);
            const y = 12 + 16 * u - Math.sin(u * Math.PI) * 8;
            ctx.fillStyle = '#ffda92';
            ctx.fillRect(x - 2, y, 5, 5);
            ctx.fillStyle = '#b0dc97';
            ctx.fillRect(x + 1, y - 3, 5, 3);
        }
    }
}

function meadow(ctx, w, t, origin, arrival) {
    const tile = 5,
        base = 54;
    let ground = 0;
    for (let x = 0; x < w; x += tile) {
        const u = x / w;
        const skyline = tile * Math.round(5 + Math.sin(u * 13) * 1.8 + Math.cos(u * 24));
        ctx.fillStyle = '#253c40';
        ctx.fillRect(x, skyline, tile, base - skyline);
        ground = tile * Math.round(8 + Math.sin(u * 17 + 1) * 0.95 + Math.cos(u * 8));
        ctx.fillStyle = '#425a4c';
        ctx.fillRect(x, ground, tile, base - ground + 4);
        ctx.fillStyle = '#849365';
        ctx.fillRect(x, ground, tile, 2);
        if ((x / tile) % 19 === 7) {
            ctx.fillStyle = '#958469';
            ctx.fillRect(x, ground - 6, 3, 6);
            ctx.fillStyle = '#547b67';
            ctx.fillRect(x - 4, ground - 13, 11, 8);
            ctx.fillRect(x - 1, ground - 16, 5, 4);
        }
        if ((x / tile) % 13 === 1) {
            const bloom = arrivalAt(x, w, arrival);
            const lift = gleam(x, w, t, origin) * 9 + bloom * 9;
            ctx.fillStyle = '#849966';
            ctx.fillRect(x, ground - 5 - lift, 2, 5 + lift);
            ctx.fillStyle = (x / tile) % 2 ? '#ecb77a' : '#c79ab4';
            ctx.fillRect(x - 1, ground - 6 - lift, 4, 3);
            if (bloom > 0) {
                ctx.globalAlpha = bloom;
                ctx.fillRect(x - 4, ground - 7 - lift, 10, 4);
                ctx.fillRect(x - 1, ground - 10 - lift, 4, 10);
                ctx.fillStyle = '#ffe9a8';
                ctx.fillRect(x, ground - 6 - lift, 2, 2);
                ctx.fillStyle = '#a6c785';
                ctx.fillRect(x + 2, ground - 5, 4, 3);
                ctx.globalAlpha = 1;
            }
        }
    }
}

export function shipPosition(w, t, launch) {
    if (!launch) return w * 0.5 + Math.sin(Math.PI * t) * 26;
    // 飞出右边界后从左侧回到泊位，热区跟随同一条航线。
    return ((0.5 + t * t * (3 - 2 * t)) % 1) * (w + 24) - 12;
}

function starLane(ctx, w, t, origin) {
    for (let i = 0; i < Math.ceil(w / 32); i++) {
        const x = 12 + i * 32,
            y = 4 + ((i * 19) % 23);
        ctx.fillStyle = i % 3 ? '#6d658b' : '#b2a5d7';
        ctx.fillRect(x, y, 2, 2);
        if (i % 5 === 0) {
            ctx.fillRect(x - 2, y + 1, 6, 1);
            ctx.fillRect(x + 1, y - 2, 1, 6);
        }
    }
    stroke(
        ctx,
        [
            [0, 25],
            [w * 0.24, 25],
            [w * 0.24 + 9, 20],
            [w * 0.38, 20]
        ],
        '#75567f'
    );
    stroke(
        ctx,
        [
            [w * 0.63, 14],
            [w * 0.8, 14],
            [w * 0.8 + 10, 8],
            [w, 8]
        ],
        '#455b77'
    );
    const x = shipPosition(w, t, origin != null);
    const boost = origin == null ? 0 : Math.sin(Math.PI * t);
    ctx.save();
    ctx.translate(x, 17);
    ctx.rotate(Math.PI / 2);
    sprite(ctx, SHIP, ['#b4a0e0', '#989ad5', '#8debde', '#f5c58a'], -9, -8, 2);
    ctx.restore();
    for (let i = 1; i <= 4; i++) {
        ctx.fillStyle = i <= 2 ? '#f1c27b' : '#8f7798';
        ctx.fillRect(x - 14 - i * (8 + boost * 7), 16, 4 + boost * 5, 2);
    }
}

function skyline(ctx, w, t, origin, arrival) {
    const sunX = w * 0.73;
    ctx.save();
    ctx.beginPath();
    ctx.arc(sunX, 27, 20, 0, Math.PI * 2);
    ctx.clip();
    for (let y = 6; y < 47; y += 4) {
        ctx.fillStyle = y < 22 ? '#dfb18b' : '#ad80aa';
        ctx.fillRect(sunX - 21, y, 42, y < 22 ? 4 : 2);
    }
    ctx.restore();
    for (let i = 0, x = 0; x < w; i++) {
        const bw = 11 + ((i * 17) % 25),
            h = 4 + ((i * 19) % 20);
        const y = 42 - h;
        ctx.fillStyle = i % 3 ? '#283045' : '#353348';
        ctx.fillRect(x, y, bw, h);
        ctx.fillStyle = '#736b90';
        ctx.fillRect(x, y, bw, 1);
        const glint = gleam(x, w, t, origin) > 0.2;
        ctx.fillStyle = glint ? '#f6cf86' : '#9a83b3';
        for (let col = 4; col < bw - 2; col += 7) ctx.fillRect(x + col, y + 4, 2, 2);
        const power = arrivalAt(x, w, arrival);
        if (power > 0) {
            ctx.globalAlpha = power;
            ctx.fillStyle = i % 3 ? '#82dfed' : '#e9a4d5';
            if (glint) ctx.fillStyle = '#fdf2c9';
            ctx.fillRect(x, y, bw, 2);
            ctx.fillStyle = '#ffdc88';
            for (let row = 4; row < h - 1; row += 5) {
                for (let col = 3; col < bw - 2; col += 6) ctx.fillRect(x + col, y + row, 3, 2);
            }
            ctx.fillStyle = '#c18fe1';
            ctx.fillRect(x, 41, bw, 2);
            ctx.globalAlpha = 1;
        }
        x += bw + 2;
    }
    stroke(
        ctx,
        [
            [0, 42],
            [w, 42]
        ],
        '#95769f'
    );
    for (let i = -1; i <= 16; i++) {
        const x = (i / 15) * w;
        stroke(
            ctx,
            [
                [w * 0.5 + (x - w * 0.5) * 0.8, 43],
                [x, 63]
            ],
            '#423d58'
        );
    }
    for (const y of [46, 51, 60])
        stroke(
            ctx,
            [
                [0, y],
                [w, y]
            ],
            '#473e58'
        );
}

const borders = { tools: [circuit, terrain], learn: [flight, meadow], games: [starLane, skyline] };

function sideRail(ctx, w, h, kind, side, t, origin, relay) {
    ctx.save();
    if (side === 'right') {
        ctx.translate(w, 0);
        ctx.scale(-1, 1);
    }
    ctx.save();
    ctx.scale(Math.min(1, w / 42), 1);
    const mid = w < 42 ? 21 : w * 0.23;
    const port = railPort(w, kind) / Math.min(1, w / 42);
    function glowAt(y) {
        if (!relay || t >= 1) return gleam(y, h, t, origin);
        const trail = (t * h - y) / Math.max(50, h * 0.2);
        return trail >= 0 ? Math.max(0, 1 - trail) : 0;
    }
    if (kind === 'learn') {
        const vine = [[port, 0]];
        for (let y = 5; y < h - 5; y += 5)
            vine.push([mid + Math.round(Math.sin(y / 23) * 2) * 3, y]);
        vine.push([port, h]);
        stroke(ctx, vine, '#53795d', 2);
    } else {
        stroke(
            ctx,
            [
                [port, 0],
                [mid - 10, h - 13],
                [port, h]
            ],
            kind === 'tools' ? '#406d76' : '#81678a'
        );
    }
    for (let y = 12, i = 0; y < h - 8; y += 14, i++) {
        // 联动时送出向下行进的亮头和尾迹，单独悬停仍从指针向两端扩散。
        const glow = glowAt(y);
        const lit = glow > 0.12;
        if (kind === 'tools') {
            ctx.fillStyle = lit ? '#abfff2' : '#608c96';
            ctx.fillRect(mid - 8, y, i % 3 === 0 ? 16 : 8, lit ? 3 : 1);
            if (i % 3 === 0) ctx.fillRect(mid + 10, y - 1, 3, 3);
        } else if (kind === 'learn') {
            const x = mid + Math.round(Math.sin(y / 23) * 2) * 3;
            const dx = i % 2 === 0 ? -7 : 3;
            ctx.fillStyle = lit ? '#c2e69c' : '#759478';
            ctx.fillRect(x + dx, y, 6, 3);
            if (i % 3 === 0 || lit) {
                const p = lit ? 4 : 2;
                ctx.fillStyle = lit ? '#fbd099' : '#ba9b84';
                ctx.fillRect(x + dx - p, y - p, p * 3, p);
                ctx.fillRect(x + dx, y - p * 2, p, p * 3);
            }
        } else {
            ctx.fillStyle = lit ? '#ffd29c' : i % 3 === 0 ? '#ba8fbf' : '#757799';
            ctx.save();
            ctx.translate(mid, y);
            ctx.transform(1, 0, -0.6, 1, 0, 0);
            ctx.fillRect(-6, 0, lit ? 19 : 13, 4);
            ctx.restore();
        }
    }
    if (relay && t < 1) {
        const head = Math.max(3, Math.min(h - 4, t * h));
        if (kind === 'learn') {
            const x = mid + Math.sin(head / 23) * 6;
            ctx.fillStyle = '#ffcf82';
            ctx.fillRect(x - 4, head - 3, 8, 7);
            ctx.fillStyle = '#d5ed9e';
            ctx.fillRect(x + 2, head - 7, 6, 4);
        } else {
            const ink = kind === 'tools' ? '#76fff0' : '#ffcd81';
            ctx.shadowBlur = 8;
            ctx.shadowColor = ink;
            ctx.fillStyle = ink;
            ctx.fillRect(mid - 13, head - 2, 27, 4);
            ctx.fillStyle = '#fff8db';
            ctx.fillRect(mid - 9, head - 1, 19, 2);
        }
    }
    ctx.restore();
    if (w >= 42) drawRailModules(ctx, w, h, kind, side, glowAt);
    ctx.restore();
}

export function paintFrieze(
    ctx,
    width,
    height,
    kind,
    footer,
    t,
    origin,
    side,
    arrival,
    relay,
    activations
) {
    if (side) {
        sideRail(ctx, width, height, kind, side, t, origin, relay);
        return;
    }
    const scale = height / (footer ? 64 : 32);
    ctx.save();
    ctx.scale(scale, scale);
    borders[kind][Number(footer)](ctx, width / scale, t, origin, arrival, relay);
    if (footer) horizonDetails(ctx, width / scale, kind, arrival, activations);
    else lintelDetails(ctx, width / scale, kind, t);
    // 小接点跨过图案边缘，斜线和像素地景在缩放后也能对准外侧转角。
    for (const right of [false, true]) {
        const x = right ? width / scale : 0;
        const y = (portHeight(kind, footer, right) * height) / scale;
        ctx.fillStyle = { tools: '#559196', learn: '#96a378', games: '#97799b' }[kind];
        ctx.fillRect(right ? x - 6 : x, y - 0.8, 6, 1.6);
    }
    ctx.restore();
}
