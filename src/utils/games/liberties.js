export const size = 9;

export function neighbors(i, n = size) {
    const out = [];
    if (i % n) out.push(i - 1);
    if (i % n < n - 1) out.push(i + 1);
    if (i >= n) out.push(i - n);
    if (i < n * (n - 1)) out.push(i + n);
    return out;
}

export function group(board, i) {
    const width = Math.sqrt(board.length);
    const cells = new Set([i]),
        air = new Set(),
        side = board[i];
    for (const point of cells)
        for (const n of neighbors(point, width)) {
            if (board[n] === side) cells.add(n);
            else if (board[n] === null) air.add(n);
        }
    return { cells, air };
}

export function placement(board, t, side) {
    if (board[t] !== null) return null;
    const next = [...board];
    next[t] = side;
    const captured = [];
    for (const n of neighbors(t, Math.sqrt(board.length))) {
        if (next[n] !== 1 - side) continue;
        const enemy = group(next, n);
        if (!enemy.air.size) {
            for (const p of enemy.cells) next[p] = null;
            captured.push(...enemy.cells);
        }
    }
    const own = group(next, t);
    return own.air.size ? { next, took: captured.length, captured, own } : null;
}

export function signature(board) {
    return board.map((p) => (p === null ? '.' : String(p))).join('');
}

export function scoreArea(board, komi = 7.5) {
    const territory = Array(board.length).fill(null);
    const width = Math.sqrt(board.length);
    const points = [0, komi],
        seen = new Set();
    for (let i = 0; i < board.length; i++) {
        if (board[i] !== null) {
            points[board[i]]++;
            continue;
        }
        if (seen.has(i)) continue;
        const region = group(board, i).cells,
            border = new Set();
        for (const p of region) {
            seen.add(p);
            for (const n of neighbors(p, width)) if (board[n] !== null) border.add(board[n]);
        }
        if (border.size === 1) {
            const [side] = border;
            points[side] += region.size;
            for (const p of region) territory[p] = side;
        }
    }
    return { points, territory };
}

export function area(board, komi) {
    return scoreArea(board, komi).points;
}

// 固定让子按对角、四角、边星和天元布置。五、七、九子才占天元。
export function starPoints(width, count = 9) {
    const low = width === 9 ? 2 : 3;
    const high = width - 1 - low;
    const mid = (width - 1) / 2;
    const pairs = [
        [high, low],
        [low, high],
        [high, high],
        [low, low],
        [low, mid],
        [high, mid],
        [mid, low],
        [mid, high]
    ];
    const center = count >= 5 && count % 2;
    const layout = pairs.slice(0, count - Number(center));
    if (center) layout.push([mid, mid]);
    return layout.map(([x, y]) => y * width + x);
}
