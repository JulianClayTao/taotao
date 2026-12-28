import { eastValues } from '../../config/xiangqiPieces.js';
import {
    checkedAt,
    coveredMoves,
    xiangqiPiece,
    coveredTargets
} from '../../utils/games/coveredMoves.js';

function value(piece, average) {
    if (!piece) return 0;
    if (piece.hidden) return average[piece.side];
    return eastValues[piece.type];
}

function positionScore(piece, at) {
    const advance = piece.side ? Math.floor(at / 9) : 9 - Math.floor(at / 9);
    const center = 4 - Math.abs(4 - (at % 9));
    if (piece.type === 'k') return center * 0.04 - advance * 0.12;
    if (piece.type === 'p') return (advance >= 5 ? 0.55 : 0) + center * 0.12;
    return center * 0.075 + Math.min(advance, 5) * 0.035;
}

function expectedMove(board, move, side, types, average, hard) {
    const { from, to } = move;
    const original = board[from];
    const capture = value(board[to], average);
    const next = [...board];
    next[from] = null;
    let weighted = 0;
    let total = 0;
    // 对未知真身逐种试算，按尚未揭明的子力数量加权，不访问牌底。
    for (const [type, weight] of types) {
        const piece = xiangqiPiece(side, type);
        next[to] = piece;
        const givingCheck = checkedAt(next, 1 - side) >= 0;
        let score = positionScore(piece, to);
        if (!original.hidden) score -= positionScore(original, from);
        if (givingCheck) score += 0.48;
        const reach = coveredTargets(next, to);
        let threat = 0;
        for (const at of reach) {
            if (next[at]?.type !== 'k') threat = Math.max(threat, value(next[at], average));
        }
        score += Math.min(reach.length, 14) * 0.021 + threat * 0.07;
        if (hard) {
            const replies = coveredMoves(next, 1 - side);
            if (!replies.length) score += 500;
            let loss = 0;
            for (const reply of replies) {
                const victim = next[reply.target];
                if (!victim) continue;
                let risk = value(victim, average);
                const rival = next[reply.source];
                // 试走一次合法回吃，避免把有根的兑子都当成丢子。
                if (risk > loss) {
                    next[reply.source] = null;
                    next[reply.target] = rival;
                    if (guarded(next, reply.target, side)) risk -= value(rival, average) * 0.8;
                    next[reply.source] = rival;
                    next[reply.target] = victim;
                }
                loss = Math.max(loss, risk);
            }
            score -= loss;
        } else {
            for (let i = 0; i < 90; i++) {
                if (next[i]?.side !== 1 - side) continue;
                if (!coveredTargets(next, i).includes(to)) continue;
                score -= value(piece, average) * 0.68;
                break;
            }
        }
        weighted += score * weight;
        total += weight;
    }
    return weighted / total + capture + (original.hidden ? 0.36 : 0);
}

function guarded(board, target, side) {
    for (let source = 0; source < 90; source++) {
        if (board[source]?.side !== side || !coveredTargets(board, source).includes(target))
            continue;
        const taken = board[target];
        board[target] = board[source];
        board[source] = null;
        const safe = checkedAt(board, side) < 0;
        board[source] = board[target];
        board[target] = taken;
        if (safe) return true;
    }
    return false;
}

export function chooseCovered(board, moves, side, pools, level) {
    const average = pools.map(
        (pool) => pool.reduce((sum, t) => sum + eastValues[t], 0) / Math.max(1, pool.length)
    );
    const possibilities = new Map();
    for (const type of pools[side]) possibilities.set(type, (possibilities.get(type) || 0) + 1);
    const ranked = moves.map((move) => {
        const piece = board[move.from];
        const types = piece.hidden ? possibilities : [[piece.type, 1]];
        let score = expectedMove(board, move, side, types, average, false);
        if (level === 'easy') score += Math.random() * 4;
        return { move, types, score };
    });
    ranked.sort((a, b) => b.score - a.score);
    if (level !== 'hard') return ranked[0].move;
    // 所有明子都检查一步杀。暗子保留最有希望的借位着法，每种真身独立验证对方回应。
    const candidates = ranked.filter(({ move }, i) => i < 10 || !board[move.from].hidden);
    for (const item of candidates) {
        item.score = expectedMove(board, item.move, side, item.types, average, true);
    }
    return candidates.sort((a, b) => b.score - a.score)[0].move;
}
