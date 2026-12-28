import { stoneThreats } from './renju.js';

const winScore = 1000000;

export function shapeValue(threat) {
    if (!threat) return 0;
    if (threat.win) return winScore;
    const { finishes, open, pairs, triples } = threat;
    let value = pairs * 3 + triples * 24 + open * 290;
    if (finishes.size >= 2) return 78000 + value;
    if (finishes.size) value += open ? 16500 : 1600;
    if (open >= 2) value += 4600;
    return value;
}

// 一路冲四后，防守方只能堵唯一的成五点。若防守本身产生冲四，下一手还必须反挡。
function forcedWin(board, target, side, threat, restricted, depth, budget) {
    if (!threat?.finishes.size) return false;
    if (threat.finishes.size >= 2) return true;
    const [block] = threat.finishes;
    board[target] = side;
    try {
        const defense = stoneThreats(board, block, 1 - side, restricted);
        if (!defense) return true;
        if (defense.win || defense.finishes.size >= 2 || depth === 0) return false;
        board[block] = 1 - side;
        const only = defense.finishes.size ? [...defense.finishes][0] : null;
        for (let at = 0; at < board.length; at++) {
            if (board[at] !== null || (only !== null && at !== only)) continue;
            if (--budget.left < 0) return false;
            const next = stoneThreats(board, at, side, restricted);
            if (next?.win || forcedWin(board, at, side, next, restricted, depth - 1, budget))
                return true;
        }
        return false;
    } finally {
        board[target] = null;
        board[block] = null;
    }
}

export function chooseStone(board, options, side, restricted, hard, distance) {
    const candidates = [];
    for (const action of options) {
        const { target } = action;
        const own = stoneThreats(board, target, side, restricted);
        if (!own) continue;
        if (own.win) return action;
        const rival = stoneThreats(board, target, 1 - side, restricted);
        const bias = distance(target) * 0.28;
        const score = shapeValue(own) * 1.08 + shapeValue(rival) - bias;
        candidates.push({ action, own, rival, score });
    }
    if (!candidates.length) return;
    candidates.sort((a, b) => b.score - a.score);
    const block = candidates.find((item) => item.rival?.win);
    if (block) return block.action;
    if (!hard) return candidates[0].action;
    // 搜索预算按试着数分配，保证同一局面的提示和托管能复现同一条路线。
    const attack = { left: 4400 };
    const guard = { left: 3400 };
    const forcing = candidates.filter((item) => item.own.finishes.size);
    const double = forcing.find((item) => item.own.finishes.size >= 2);
    if (double) return double.action;
    for (const { action, own } of forcing) {
        if (forcedWin(board, action.target, side, own, restricted, 2, attack)) return action;
    }
    for (const item of candidates) {
        if (!item.rival?.finishes.size) continue;
        if (forcedWin(board, item.action.target, 1 - side, item.rival, restricted, 1, guard)) {
            item.score += 46000;
        }
    }
    // 再看对手的最强应手。若冲四，只有挡住缺口的走法有效。
    const best = candidates.sort((a, b) => b.score - a.score).slice(0, 12);
    for (const item of best) {
        const { target } = item.action;
        board[target] = side;
        let reply = 0;
        try {
            for (let at = 0; at < board.length; at++) {
                if (board[at] !== null) continue;
                if (item.own.finishes.size && !item.own.finishes.has(at)) continue;
                const counter = stoneThreats(board, at, 1 - side, restricted);
                reply = Math.max(reply, shapeValue(counter));
            }
        } finally {
            board[target] = null;
        }
        item.score -= reply * 0.86;
    }
    return best.sort((a, b) => b.score - a.score)[0].action;
}
