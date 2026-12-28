// 限时逐层搜索。只采用完整搜完的一层，超时或遇到终局时始终撤回试走。
export function searchChess(
    engine,
    options,
    values,
    east,
    budget = 850,
    checks = null,
    race = null
) {
    const deadline = performance.now() + budget;
    const expired = Symbol('time');

    function push(move) {
        engine.move(move);
        checks?.push();
        race?.push(move);
    }

    function pop() {
        checks?.pop();
        race?.pop();
        engine.undo();
    }

    function moveValue(move) {
        const notation = move.san ?? move.label ?? '';
        if (move.mate || move.isCheckmate || notation.includes('#')) return 10000;
        let value = (values[move.captured ?? move.capture] ?? 0) * 10;
        if (race) value += race.priority(move, Number(engine.turn() === 'b'));
        value += (values[move.promotion] ?? 0) * 10;
        if (move.check || move.isCheck || notation.includes('+')) {
            if (checks?.scores[Number(engine.turn() === 'b')] === 2) return 10000;
            value += checks ? 24 : 2;
        }
        if (notation.startsWith('O-O')) value += 1.5;
        if (race && move.piece === 'k') return value;
        return value - (values[move.piece] ?? 0) * 0.1;
    }

    function evaluate() {
        let value = checks?.advantage(0) ?? 0;
        const rows = engine.board(),
            mid = (rows[0].length - 1) / 2;
        if (race) {
            const [light, dark] = race.progress(rows.flat());
            value += light - dark;
        }
        const kings = [];
        let force = 0;
        for (const [y, row] of rows.entries()) {
            for (const [x, p] of row.entries()) {
                if (!p) continue;
                const advance = p.color === 'w' ? rows.length - 1 - y : y;
                const center = mid - Math.abs(x - mid);
                const sign = p.color === 'w' ? 1 : -1;
                if (p.type === 'k') {
                    kings.push({ advance, center, sign });
                    continue;
                }
                let positional = center * 0.04;
                if (p.type === 'p') {
                    const active = Math.max(0, advance - (east ? 3 : 1));
                    positional = active * (0.045 + center * 0.035);
                    if (east && advance >= 5) positional += 0.42;
                    if (!east && advance >= 5) positional += (advance - 4) * 0.4;
                } else {
                    force += values[p.type];
                    if (p.type === 'n' || (!east && p.type === 'b')) {
                        positional += Math.min(advance, 2) * 0.08;
                        if (p.type === 'n' && !center) positional -= 0.15;
                    }
                    if (east && p.type === 'c' && center === mid) positional += 0.16;
                    if (east && p.type === 'r' && advance > 0) positional += 0.17;
                    if (!east && p.type === 'r' && advance === 6) positional += 0.24;
                }
                value += sign * (values[p.type] + positional);
            }
        }
        for (const { advance, center, sign } of kings) {
            // 象棋将帅守中路，国际象棋少子残局应让王参与争夺中心。
            let safety = (center - mid) * 0.14 - advance * 0.1;
            if (!east && force <= 16) {
                safety = (center + Math.min(advance, 7 - advance)) * 0.12;
            } else if (!east) {
                safety = advance === 0 && center <= 1 ? 0.34 : -advance * 0.08;
            }
            value += sign * safety;
        }
        return engine.turn() === 'w' ? value : -value;
    }

    function search(depth, alpha, beta, ply, capturedAt) {
        if (performance.now() >= deadline) throw expired;
        if (checks?.won || race?.won) return -10000 + ply;
        if (engine.isCheckmate() || (east && engine.isStalemate())) return -10000 + ply;
        if ((checks ?? race)?.draw() ?? engine.isDraw()) return 0;
        if (race && depth <= 0) {
            const side = Number(engine.turn() === 'b');
            if (
                race.imminent(side) &&
                engine.moves({ verbose: true }).some((m) => race.finishes(m, side))
            )
                return 10000 - ply - 1;
        }
        // 叶节点刚发生交换时，再试算该格的合法回吃，避免把送炮换马误判作白赚一子。
        let best = -Infinity;
        // 被将军时必须应将，不能直接按静态子力计分或只看原地回吃。
        const chase = checks?.scores[Number(engine.turn() === 'b')] === 2;
        const evasions = depth <= 0 && depth > -2 && engine.isCheck();
        if (chase && depth <= 0 && !evasions) {
            const wins = engine.moves().some((san) => san.endsWith('+') || san.endsWith('#'));
            if (wins) return 10000 - ply - 1;
        }
        if (depth <= 0 && !evasions) {
            best = evaluate();
            if (!capturedAt || depth <= -2 || best >= beta) return best;
            if (!engine.isAttacked(capturedAt, engine.turn())) return best;
            alpha = Math.max(alpha, best);
        }
        const replies = engine
            .moves({ verbose: true })
            .filter((move) => depth > 0 || evasions || move.to === capturedAt)
            .sort((a, b) => moveValue(b) - moveValue(a));
        for (const m of replies) {
            push(m);
            try {
                const reply = search(depth - 1, -beta, -alpha, ply + 1, m.captured ? m.to : null);
                best = Math.max(best, -reply);
            } finally {
                pop();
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
                push(action);
                let value;
                try {
                    // 只在根节点轻微降低旧局面的优先级。对应调整窗口，不改变对强制胜负的取舍。
                    const cost = race?.repeats() ? 0.36 : 0;
                    value =
                        -search(
                            depth - 1,
                            -Infinity,
                            -best - cost,
                            1,
                            action.capture ? action.to : null
                        ) - cost;
                } finally {
                    pop();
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
