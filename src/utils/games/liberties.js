export const size = 9;
export function neighbors(i) {
    const out = [];
    if (i % size) out.push(i - 1);
    if (i % size < size - 1) out.push(i + 1);
    if (i >= size) out.push(i - size);
    if (i < size * (size - 1)) out.push(i + size);
    return out;
}
export function group(board, i) {
    const cells = new Set([i]),
        air = new Set(),
        side = board[i];
    for (const point of cells)
        for (const n of neighbors(point)) {
            if (board[n] === side) cells.add(n);
            else if (board[n] === null) air.add(n);
        }
    return { cells, air };
}
export function placement(board, t, side) {
    if (board[t] !== null) return null;
    const next = [...board];
    next[t] = side;
    let took = 0;
    for (const n of neighbors(t)) {
        if (next[n] !== 1 - side) continue;
        const enemy = group(next, n);
        if (!enemy.air.size) {
            for (const p of enemy.cells) next[p] = null;
            took += enemy.cells.size;
        }
    }
    const own = group(next, t);
    return own.air.size ? { next, took, own } : null;
}
export function signature(board) {
    return board.map((p) => (p === null ? '.' : String(p))).join('');
}
export function area(board) {
    const points = [0, 7.5],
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
            for (const n of neighbors(p)) if (board[n] !== null) border.add(board[n]);
        }
        if (border.size === 1) points[[...border][0]] += region.size;
    }
    return points;
}
