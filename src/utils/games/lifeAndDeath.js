import { group, neighbors, placement, signature } from './liberties.js';

export function eyeProblem(puzzle) {
    const { shape, corner, save, white, moves } = puzzle;
    const player = Number(!!white);
    const defender = save ? player : 1 - player;
    const board = Array(81).fill(null);
    const w = shape[0].length,
        h = shape.length;
    const x = corner ? 0 : Math.floor((9 - w) / 2);
    const y = corner ? 0 : Math.floor((9 - h) / 2);
    const points = [];
    for (let j = corner ? 0 : -2; j < h + 2; j++) {
        for (let i = corner ? 0 : -2; i < w + 2; i++) {
            const at = (y + j) * 9 + x + i;
            if (shape[j]?.[i] === '.') {
                points.push(at);
                continue;
            }
            const outer = i === -2 || j === -2 || i === w + 1 || j === h + 1;
            board[at] = outer ? 1 - defender : defender;
        }
    }
    const anchor = (y + h) * 9 + x + w;

    function eyes(state) {
        const chain = group(state, anchor);
        const result = [];
        for (const i of chain.air) {
            if (neighbors(i).every((n) => chain.cells.has(n))) result.push(i);
        }
        return result;
    }

    // 只判断题中被围的那一块，外壁视为厚势。做到两个独立真眼才算做活。
    function verdict(state, ply) {
        if (state[anchor] !== defender) return save ? 'loss' : 'win';
        if (eyes(state).length >= 2) return save ? 'win' : 'loss';
        if (ply >= moves * 2 - 1) return 'loss';
        return '';
    }

    function choices(state, side, seen) {
        const list = [];
        for (const target of points) {
            const move = placement(state, target, side);
            if (!move) continue;
            const key = signature(move.next);
            if (!seen.has(key)) list.push({ target, key, next: move.next });
        }
        return list;
    }

    // 在限定眼位内穷举合法攻防。提回后也检查全局同形，避免提示引导到禁着点。
    function search(state, side, ply, seen) {
        const result = verdict(state, ply);
        if (result) return result === 'win' ? 100 - ply : ply - 100;
        const maximize = side === player;
        const replies = choices(state, side, seen);
        if (!replies.length) {
            if (maximize) return -100;
            return search(state, 1 - side, ply + 1, seen);
        }
        let value = maximize ? -Infinity : Infinity;
        for (const move of replies) {
            seen.add(move.key);
            const score = search(move.next, 1 - side, ply + 1, seen);
            seen.delete(move.key);
            value = maximize ? Math.max(value, score) : Math.min(value, score);
        }
        return value;
    }

    function evaluate(next, side, ply, seen) {
        const key = signature(next);
        seen.add(key);
        try {
            return search(next, 1 - side, ply + 1, seen);
        } finally {
            seen.delete(key);
        }
    }

    function choose(state, side, ply, seen, options) {
        const candidates = choices(state, side, seen);
        let best = options[0],
            value = -Infinity;
        for (const action of options) {
            const move = candidates.find((item) => item.target === action.target);
            if (!move) continue;
            const score = evaluate(move.next, side, ply, seen) * (side === player ? 1 : -1);
            if (score > value) {
                best = action;
                value = score;
            }
        }
        return best;
    }

    return {
        board,
        player,
        points,
        anchor,
        zone: { x, y, w, h },
        eyes,
        verdict,
        choices,
        choose,
        evaluate
    };
}
