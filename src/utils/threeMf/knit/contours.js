import { ROW_HEIGHT_RATIO } from './pattern.js';

// 每个打印截面的闭合轮廓有独立的圈长和针数。以右侧中线交点作为圈起点，
// 让孔洞、分叉后的多个轮廓也能各自排针，不依赖模型 UV 或预设形状。
function indexLoop(points, pitch, cells) {
    if (points.length < 3) return;
    let minY = Infinity,
        maxY = -Infinity;
    for (const [, y] of points) {
        minY = Math.min(minY, y);
        maxY = Math.max(maxY, y);
    }
    const middle = (minY + maxY) / 2;
    const segments = [];
    let length = 0,
        right = -Infinity,
        seam = 0;
    for (let i = 0; i < points.length; i++) {
        const [x, y] = points[i],
            [endX, endY] = points[(i + 1) % points.length];
        const dx = endX - x,
            dy = endY - y,
            size = Math.hypot(dx, dy);
        if (!size) continue;
        if ((y <= middle && endY > middle) || (endY <= middle && y > middle)) {
            const t = (middle - y) / dy;
            if (x + t * dx > right) {
                right = x + t * dx;
                seam = length + t * size;
            }
        }
        segments.push({ x, y, dx, dy, size, start: length });
        length += size;
    }
    const frequency = Math.max(1, Math.round(length / pitch)) / length;
    for (const edge of segments) {
        edge.phase = (edge.start - seam) * frequency;
        edge.cycles = edge.size * frequency;
        const steps = Math.ceil(edge.size / pitch);
        let previous;
        for (let i = 0; i <= steps; i++) {
            const t = i / steps;
            const key =
                Math.floor((edge.x + t * edge.dx) / pitch) +
                ',' +
                Math.floor((edge.y + t * edge.dy) / pitch);
            if (key === previous) continue;
            previous = key;
            if (!cells.has(key)) cells.set(key, []);
            cells.get(key).push(edge);
        }
    }
}

function nearestPhase(cells, x, y, pitch) {
    const ix = Math.floor(x / pitch),
        iy = Math.floor(y / pitch);
    let best = pitch * pitch,
        phase;
    for (let dx = -1; dx <= 1; dx++) {
        for (let dy = -1; dy <= 1; dy++) {
            const edges = cells.get(ix + dx + ',' + (iy + dy));
            if (!edges) continue;
            for (const edge of edges) {
                const t = Math.min(
                    1,
                    Math.max(
                        0,
                        ((x - edge.x) * edge.dx + (y - edge.y) * edge.dy) / (edge.size * edge.size)
                    )
                );
                const d = (edge.x + t * edge.dx - x) ** 2 + (edge.y + t * edge.dy - y) ** 2;
                if (d < best) {
                    best = d;
                    phase = edge.phase + t * edge.cycles;
                }
            }
        }
    }
    return phase;
}

export function contourSampler(solid, minZ, maxZ, pitch) {
    const rows = new Map();
    const spacing = pitch * ROW_HEIGHT_RATIO;

    function row(index) {
        if (!rows.has(index)) {
            const inset = Math.min(spacing * 0.001, (maxZ - minZ) * 0.1);
            const z = Math.max(minZ + inset, Math.min(maxZ - inset, minZ + spacing * index));
            const slice = solid.slice(z);
            const cells = new Map();
            try {
                for (const loop of slice.toPolygons()) indexLoop(loop, pitch, cells);
            } finally {
                slice.delete();
            }
            rows.set(index, cells);
        }
        return rows.get(index);
    }

    return (x, y, z) => {
        const level = (z - minZ) / spacing;
        const i = Math.floor(level);
        const lower = nearestPhase(row(i), x, y, pitch);
        const upper = nearestPhase(row(i + 1), x, y, pitch);
        if (lower === undefined) return upper;
        if (upper === undefined) return lower;
        const delta = upper - lower;
        return lower + (level - i) * (delta - Math.round(delta));
    };
}
