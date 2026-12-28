import { cellAt, directions, stoneThreats } from './renju.js';
import { shapeValue } from './gomokuTactics.js';

export const pairGoal = 5;

// 只看本手新形成的「己、敌、敌、己」。对手主动塞进夹缝不会被动失子。
export function capturedPairs(board, target, side) {
    const removed = [];
    for (const [dx, dy] of directions) {
        for (const sign of [-1, 1]) {
            const near = cellAt(target, dx, dy, sign);
            if (board[near] !== 1 - side) continue;
            const far = cellAt(target, dx, dy, sign * 2);
            if (board[far] !== 1 - side) continue;
            if (board[cellAt(target, dx, dy, sign * 3)] === side) removed.push(near, far);
        }
    }
    return removed;
}

export function pairProfile(board, target, side, pairs) {
    const removed = capturedPairs(board, target, side);
    // 夹走棋子后可能多出新的连五端点，须按移除后的棋形判断。
    for (const at of removed) board[at] = null;
    try {
        const shape = stoneThreats(board, target, side, false);
        const count = removed.length / 2;
        const total = pairs[side] + count;
        const win = total >= pairGoal || shape.win;
        let score = shapeValue(shape) + count * (360 + total * 85);
        if (count && total === pairGoal - 1) score += 1300;
        if (win) score = 1000000;
        return { removed, count, shape, score, win };
    } finally {
        for (const at of removed) board[at] = 1 - side;
    }
}

// 已形成冲四时，试走能挡住胜点的回应，包括从侧面夹掉两颗进攻子的情况。
function stopsFinish(board, at, side, removed, finishes, need) {
    if (!removed.length) return finishes.size === 1 && finishes.has(at);
    for (const p of removed) board[p] = null;
    board[at] = 1 - side;
    try {
        for (const end of finishes) {
            if (board[end] !== null) continue;
            if (stoneThreats(board, end, side, false).win) return false;
            if (capturedPairs(board, end, side).length >= 2 * need) return false;
        }
        return true;
    } finally {
        board[at] = null;
        for (const p of removed) board[p] = side;
    }
}

export function pairReplies(board, target, side, pairs, own) {
    board[target] = side;
    for (const at of own.removed) board[at] = null;
    const need = pairGoal - pairs[side] - own.count;
    const finishes = new Set(own.shape.finishes);
    let risk = 0;
    let defense = null;
    try {
        // 夹吃的终点也能与连五组成双威胁，需同时检查两种胜法。
        if (need <= 3) {
            for (let at = 0; at < board.length; at++) {
                if (board[at] !== null) continue;
                if (capturedPairs(board, at, side).length >= 2 * need) finishes.add(at);
            }
        }
        for (let at = 0; at < board.length; at++) {
            if (board[at] !== null) continue;
            const counter = pairProfile(board, at, 1 - side, pairs);
            if (counter.win) return { risk: counter.score, forced: false, defense: at, finishes };
            if (finishes.size && !stopsFinish(board, at, side, counter.removed, finishes, need))
                continue;
            let score = counter.score;
            if (counter.removed.includes(target)) score += 1200;
            if (finishes.size && counter.count) score += 900;
            if (defense == null || score > risk) {
                defense = at;
                risk = score;
            }
        }
        const forced = finishes.size > 0 && defense == null;
        return { risk, forced, defense, finishes };
    } finally {
        board[target] = null;
        for (const at of own.removed) board[at] = 1 - side;
    }
}

export function choosePairMove(board, moves, side, pairs, level, distance) {
    const ranked = [];
    for (const action of moves) {
        const { target } = action;
        const own = pairProfile(board, target, side, pairs);
        if (own.win) return action;
        const defense = pairProfile(board, target, 1 - side, pairs);
        const block = defense.win ? 150000 : defense.score;
        let score = own.score * 1.1 + block - distance(target) * 0.5;
        if (level === 'easy') score += Math.random() * 25;
        ranked.push({ action, own, score });
    }
    ranked.sort((a, b) => b.score - a.score);
    if (level === 'easy') return ranked[0].action;
    const count = level === 'hard' ? 14 : 5;
    // 列入所有可夹吃的候选，允许用夹子同时拆解两个胜点。
    const selected = ranked.filter(({ own }, i) => i < count || own.count);
    for (const item of selected) {
        const { risk, forced } = pairReplies(board, item.action.target, side, pairs, item.own);
        if (forced) return item.action;
        // 一手可拆的双端四不能沿用自由五子棋的必胜评分。
        if (item.own.shape.finishes.size >= 2)
            item.score -= 1.1 * (shapeValue(item.own.shape) - 1600);
        item.score -= 0.94 * risk;
    }
    return selected.sort((a, b) => b.score - a.score)[0].action;
}
