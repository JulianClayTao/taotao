// 限时逐层搜索。只采用完整搜完的一层，超时或遇到终局时始终撤回试走。
export function searchChess(engine, options, values, east) {
    const deadline = performance.now() + 850;
    const expired = Symbol('time');
    const moveValue = (m) =>
        (values[m.captured ?? m.capture] ?? 0) * 10 +
        (values[m.promotion] ?? 0) * 10 -
        (values[m.piece] ?? 0) * 0.1;
    function evaluate() {
        let value = 0;
        const rows = engine.board(),
            mid = (rows[0].length - 1) / 2;
        for (const [y, row] of rows.entries())
            for (const [x, p] of row.entries()) {
                if (!p) continue;
                const advance = p.color === 'w' ? rows.length - 1 - y : y;
                const center = mid - Math.abs(x - mid);
                const positional =
                    p.type === 'p' ? advance * 0.075 + center * 0.035 : center * 0.04;
                value += (p.color === 'w' ? 1 : -1) * (values[p.type] + positional);
            }
        return engine.turn() === 'w' ? value : -value;
    }

    function search(depth, alpha, beta, ply) {
        if (performance.now() >= deadline) throw expired;
        if (engine.isCheckmate() || (east && engine.isStalemate())) return -10000 + ply;
        if (engine.isDraw()) return 0;
        if (!depth) return evaluate();
        const replies = engine.moves({ verbose: true }).sort((a, b) => moveValue(b) - moveValue(a));
        let best = -Infinity;
        for (const m of replies) {
            engine.move(m);
            try {
                best = Math.max(best, -search(depth - 1, -beta, -alpha, ply + 1));
            } finally {
                engine.undo();
            }
            alpha = Math.max(alpha, best);
            if (alpha >= beta) break;
        }
        return best;
    }
    let ranked = options
        .map((action) => ({ action, value: moveValue(action) }))
        .sort((a, b) => b.value - a.value);
    for (let depth = 1; depth <= 3; depth++) {
        const next = [];
        let best = -Infinity;
        try {
            for (const { action } of ranked) {
                engine.move(action);
                let value;
                try {
                    value = -search(depth - 1, -Infinity, -best, 1);
                } finally {
                    engine.undo();
                }
                next.push({ action, value });
                best = Math.max(best, value);
                if (value >= 9999) return action;
            }
        } catch (error) {
            if (error !== expired) throw error;
            break;
        }
        ranked = next.sort((a, b) => b.value - a.value);
    }
    return ranked[0].action;
}
