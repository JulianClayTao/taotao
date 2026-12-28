import { group, neighbors, placement, signature } from './liberties.js';

// 同一局面每块棋只计算一次气，十九路枚举时避免为每个空点复制全盘再遍历大龙。
export function readBoard(board, turn, seen) {
    const width = Math.sqrt(board.length);
    const chains = new Map();
    const key = signature(board);
    const moves = new Map();
    const blocked = [];
    const atari = new Set();
    for (const [i, stone] of board.entries()) {
        if (stone === null || chains.has(i)) continue;
        const chain = group(board, i);
        if (stone === turn && chain.air.size === 1) {
            const [liberty] = chain.air;
            atari.add(liberty);
        }
        for (const cell of chain.cells) chains.set(cell, chain);
    }
    for (const [target, stone] of board.entries()) {
        if (stone !== null) continue;
        const allies = new Set(),
            enemies = new Set(),
            air = [];
        for (const i of neighbors(target, width)) {
            if (board[i] === null) air.push(i);
            else if (board[i] === turn) allies.add(chains.get(i));
            else enemies.add(chains.get(i));
        }
        const attack = [...enemies];
        const friendly = [...allies];
        const takes = attack.filter((chain) => chain.air.size === 1);
        const escapes = friendly.some((chain) => chain.air.size > 1);
        if (!takes.length && !air.length && !escapes) {
            blocked.push({ at: target, reason: '禁入点 · 落子后无气' });
            continue;
        }
        const move = takes.length ? placement(board, target, turn) : null;
        const after = move
            ? signature(move.next)
            : key.slice(0, target) + turn + key.slice(target + 1);
        if (seen.has(after)) {
            blocked.push({ at: target, reason: '全局同形 · 请先在别处应劫' });
            continue;
        }
        let snapback = 0;
        if (move && move.own.air.size === 1) {
            // 打劫时立即提回会全局同形，倒扑则能合法提掉更多子。
            const [liberty] = move.own.air;
            const reply = placement(move.next, liberty, 1 - turn);
            if (reply && reply.took > move.took && !seen.has(signature(reply.next)))
                snapback = reply.took;
        }
        moves.set(target, { friendly, attack, air, move, snapback });
    }
    return { moves, blocked, atari };
}

// 己方有棋被打吃时，试算落子后尚存的提子威胁，包括先提对方解围的走法。
export function captureRisk(board, turn, action, atari, seen) {
    if (!atari.size) return 0;
    let next = board;
    if (action.kind !== 'pass') next = placement(board, action.target, turn).next;
    let loss = 0;
    for (const at of atari) {
        if (next[at] !== null) continue;
        const reply = placement(next, at, 1 - turn);
        if (!reply?.took || seen.has(signature(reply.next))) continue;
        loss = Math.max(loss, reply.took);
    }
    return Math.min(loss, 24) * 5;
}

export function goPriority(board, target, analysis, stars, level, opening) {
    const { friendly, attack, air, move, snapback } = analysis;
    const width = Math.sqrt(board.length);
    const x = target % width,
        y = Math.floor(target / width);
    const edge = Math.min(x, y, width - 1 - x, width - 1 - y);
    const take = move?.took ?? 0;
    if (!air.length && !attack.length && friendly.length === 1) return -18;
    const liberties = new Set(air);
    let rescued = 0;
    let size = 1;
    for (const chain of friendly) {
        for (const p of chain.air) liberties.add(p);
        if (chain.air.size === 1) rescued += chain.cells.size;
        size += chain.cells.size;
    }
    liberties.delete(target);
    const count = move?.own.air.size ?? liberties.size;
    if (level === 'easy') return take * 3 + Math.random() * 2 - (count === 1 ? 2 : 0);
    const hard = level === 'hard';
    if (snapback) return take * 6 - snapback * (hard ? 12 : 8);
    let score = take * 9;
    if (count === 1 && !take) return -4 - (hard ? size : 1);
    if (rescued && count >= 2) score += 3 + Math.min(20, rescued) * (hard ? 3 : 1);
    if (hard) {
        const pressured = attack.filter((chain) => chain.air.size === 2);
        if (pressured.length >= 2 && count >= 2) score += 6;
        if (!air.length && !attack.length && !rescued) score -= 3;
        // 优先联络薄弱棋块。劫提只剩一气也可以成立，不能一概按送子扣除。
        if (friendly.length >= 2 && count >= 3) score += 1.6;
        for (const chain of friendly) {
            if (chain.air.size === 2 && count > 2) score += Math.min(6, chain.cells.size) * 0.65;
        }
    }
    for (const enemy of attack) {
        if (enemy.air.size === 2 && count >= 2)
            score += 2.3 + (hard ? Math.min(6, enemy.cells.size) * 1.4 : 0);
        if (enemy.air.size === 3 && count >= 3) score += 0.7;
    }
    if (attack.length && friendly.length) score += 0.45;
    if (!attack.length && friendly.length === 1 && air.length <= 1) score -= 1.8;
    if (opening && !attack.length && !friendly.length) {
        if (stars.includes(target)) score += 2.7;
        const corner = (x <= 3 || x >= width - 4) && (y <= 3 || y >= width - 4);
        if (hard && corner && edge >= 2) score += 1.5;
        if (edge === (width === 9 ? 2 : 3)) score += 0.8;
        if (edge < 2) score -= 2;
        for (let j = -2; j <= 2; j++)
            for (let i = -2; i <= 2; i++) {
                if (x + i >= 0 && x + i < width && board[target + j * width + i] != null)
                    score -= 0.55;
            }
    }
    return score + Math.min(edge, 3) * 0.16 + Math.random() * 0.5;
}

// 吃子赛要判断下一手能否结束对局。气紧时也要看能否先提解围、能否合法反提。
export function racePriority(board, turn, option, analysis, seen, taken, goal, level, passes) {
    const { moves, atari } = analysis;
    const pass = option.kind === 'pass';
    const lead = taken[turn] - taken[1 - turn];
    if (pass && passes && lead > 0) return 50000;
    const move = pass ? null : moves.get(option.target);
    const capture = move?.move?.took ?? 0;
    if (capture + taken[turn] >= goal) return 100000 + capture;
    if (pass && passes && lead < 0) return -100000;
    let score = pass ? -12 : capture * 22;
    if (!pass) {
        score += goPriority(board, option.target, move, [], level, false);
        const threats = move.attack.filter((chain) => chain.air.size === 2);
        if (threats.length >= 2) score += 18;
        if (threats.length) score += 4;
        if (!move.attack.length && !move.friendly.length) {
            const n = Math.sqrt(board.length);
            const x = option.target % n;
            const y = Math.floor(option.target / n);
            score -= Math.hypot(x - (n - 1) / 2, y - (n - 1) / 2) * 0.12;
        }
    }
    if (level === 'easy') return score;
    const trial = pass ? null : (move.move ?? placement(board, option.target, turn));
    const risks = new Set(atari);
    if (trial?.own.air.size === 1) risks.add([...trial.own.air][0]);
    let liability = 0;
    for (const liberty of risks) {
        const reply = placement(trial?.next ?? board, liberty, 1 - turn);
        if (!reply?.took || seen.has(signature(reply.next))) continue;
        if (taken[1 - turn] + reply.took >= goal) return score - 20000;
        liability = Math.max(liability, reply.took);
    }
    if (pass && passes && !lead) return -3;
    return score - liability * (level === 'hard' ? 36 : 20);
}
