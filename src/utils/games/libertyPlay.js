import { group, neighbors, signature } from './liberties.js';

// 同一块棋只数一次气。禁提规则下，最后一气是对方禁点，但未必是己方禁点。
export function libertyMap(board) {
    const width = Math.sqrt(board.length);
    const groups = [];
    const legal = [[], []],
        blocked = [[], []];
    for (const [at, stone] of board.entries()) {
        if (stone === null || groups[at]) continue;
        const link = group(board, at);
        for (const p of link.cells) groups[p] = link;
    }
    for (const [at, stone] of board.entries()) {
        if (stone !== null) continue;
        const escapes = [false, false],
            takes = [false, false];
        for (const p of neighbors(at, width)) {
            const side = board[p];
            if (side === null) escapes.fill(true);
            else if (groups[p].air.size > 1) escapes[side] = true;
            else takes[1 - side] = true;
        }
        for (const side of [0, 1]) {
            if (takes[side]) blocked[side].push({ at, reason: '禁提 · 会填尽对方最后一气' });
            else if (!escapes[side]) blocked[side].push({ at, reason: '自杀 · 落子后整块无气' });
            else legal[side].push(at);
        }
    }
    return { legal, blocked };
}

// 禁提棋只增不减。末段按双方仍可落子的并集穷举，用正负区分胜负，再按余点排序。
function forced(board, side, cache) {
    const key = signature(board) + side;
    if (cache.has(key)) return cache.get(key);
    const room = libertyMap(board);
    const points = room.legal[side];
    let score = points.length ? -Infinity : -1 - room.legal[1 - side].length;
    for (const t of points) {
        board[t] = side;
        score = Math.max(score, -forced(board, 1 - side, cache));
        board[t] = null;
    }
    cache.set(key, score);
    return score;
}

// 假设落一子，给棋盘标出额外封住的点。所落位置本身不计入封锁。
export function closedPoints(before, after, target) {
    const remaining = new Set(after);
    return before.filter((at) => at !== target && !remaining.has(at));
}

export function libertyPreview(board, room, side, action, plan) {
    const next = [...board];
    next[action.target] = side;
    const { legal } = libertyMap(next);
    const rival = 1 - side;
    const danger = closedPoints(room.legal[rival], legal[rival], action.target);
    const counts =
        '落子后我方余 ' + legal[side].length + ' 点，对手余 ' + legal[rival].length + ' 点。';
    let reason = counts;
    if (!legal[rival].length) reason = '对方将无处落子，立即获胜。' + counts;
    else if (new Set(room.legal.flat()).size <= 7) {
        let win = plan?.action.target === action.target ? plan.wins : null;
        if (win == null) win = forced(next, rival, new Map()) < 0;
        reason = (win ? '双方都走最佳应手时，我方能下到最后。' : '对手应对正确就能取胜。') + counts;
    } else if (danger.length) reason = '额外封住 ' + danger.length + ' 处落点。' + counts;
    return { reason, danger };
}

function mobility(legal, side) {
    const enemy = new Set(legal[1 - side]);
    const reserve = legal[side].filter((t) => !enemy.has(t)).length;
    return (legal[side].length - enemy.size) * 6 + reserve;
}

export function planLiberties(board, map, options, side, level) {
    const left = new Set(map.legal.flat());
    const exact = level === 'hard' && left.size <= 7;
    const cache = new Map();
    const width = Math.sqrt(board.length);
    const rival = 1 - side;
    const shared = new Set(map.legal[rival]);
    const ranked = options
        .map((action) => {
            const at = action.target;
            const near = neighbors(at, width);
            const occupied = near.filter((t) => board[t] !== null).length;
            // 留下只有自己可走的点作为收尾手段，优先争夺双方都能走的位置。
            let value =
                (shared.has(at) ? 2 : 0) +
                occupied +
                0.35 * (4 - near.length) +
                Math.random() * 0.6;
            if (level === 'easy') value += Math.random() * 6;
            return { value, action };
        })
        .sort((a, b) => b.value - a.value);
    const limit = level === 'hard' ? 40 : 12;
    const shortlist = ranked.slice(0, level === 'easy' ? 1 : limit);
    for (const entry of shortlist) {
        const t = entry.action.target;
        board[t] = side;
        const { legal } = libertyMap(board);
        entry.counts = legal.map((list) => list.length);
        entry.value = entry.value * 0.18 + mobility(legal, side);
        if (!legal[rival].length) entry.value += 100000;
        else if (exact) {
            const outcome = -forced(board, rival, cache);
            entry.wins = outcome > 0;
            entry.value += outcome * 10000;
        }
        board[t] = null;
    }
    shortlist.sort((a, b) => b.value - a.value);
    if (!exact && level === 'hard') {
        // 对候选点再试算对方最强封锁，限制大棋盘的分支数。
        for (const entry of shortlist.slice(0, 7)) {
            const at = entry.action.target;
            board[at] = side;
            const moves = libertyMap(board).legal[rival];
            const adjacent = new Set(neighbors(at, width));
            const answers = moves.filter(
                (t) => adjacent.has(t) || neighbors(t, width).some((p) => board[p] === side)
            );
            let worst = Infinity;
            for (const p of (answers.length ? answers : moves).slice(0, 16)) {
                board[p] = rival;
                const next = libertyMap(board).legal;
                board[p] = null;
                worst = Math.min(worst, next[side].length ? mobility(next, side) : -2000);
            }
            board[at] = null;
            if (Number.isFinite(worst)) entry.value += worst * 0.75;
        }
        return shortlist.slice(0, 7).sort((a, b) => b.value - a.value)[0];
    }
    return shortlist[0];
}
