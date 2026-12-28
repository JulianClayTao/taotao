import { shuffled } from './session.js';

export const ranks = [
    '军旗',
    '地雷',
    '工兵',
    '排长',
    '连长',
    '营长',
    '团长',
    '旅长',
    '师长',
    '军长',
    '司令',
    '炸弹'
];
export const counts = [1, 3, 3, 3, 3, 2, 2, 2, 2, 1, 1, 2];
export function battle(attacker, defender) {
    if (defender === 0) return 1;
    if (attacker === 11 || defender === 11 || attacker === defender) return 0;
    if (defender === 1) return attacker === 2 ? 1 : -1;
    return Math.sign(attacker - defender);
}

export const armyNames = ['红军', '蓝军', '金军', '绿军'];
export const formations = ['均衡', '突击', '固守'];

export function fits(rank, slot) {
    if (rank === 0) return slot === 1 || slot === 3;
    if (rank === 1) return slot < 10;
    if (rank === 11) return slot < 25;
    return true;
}

// 每人 25 枚，先放约束最多的军旗、地雷和炸弹，再按阵型调节前后排兵力。
export function deploy(board, layout, side, style, random) {
    const positions = layout.homes[side];
    const slots = shuffled(
        positions.map((_, i) => i).filter((i) => !layout.camps.has(positions[i])),
        random
    );
    const units = counts.flatMap((count, rank) => Array(count).fill(rank));
    function place(rank, slot) {
        slots.splice(slots.indexOf(slot), 1);
        units.splice(units.indexOf(rank), 1);
        board[positions[slot]] = { rank, side, shown: false, moved: false };
    }
    const flag = slots.find((i) => fits(0, i));
    place(0, flag);
    place(1, flag + 5);
    for (const rank of [1, 1, 11, 11])
        place(
            rank,
            slots.find((i) => fits(rank, i))
        );
    if (style === 1) {
        for (const rank of [10, 9, 8])
            place(
                rank,
                slots.find((i) => i >= 25)
            );
    } else if (style === 2) {
        for (const rank of [10, 9, 8])
            place(
                rank,
                slots.find((i) => i >= 5 && i < 20)
            );
    }
    const reserve = shuffled(units, random);
    for (const slot of [...slots]) place(reserve.pop(), slot);
}

export function armyMoves(layout, board, source, paths) {
    const piece = board[source];
    if (!piece || piece.rank < 2 || layout.bases.has(source)) return [];
    const reach = new Set(layout.roads.get(source));
    if (piece.rank === 2) {
        // 工兵在相连的铁路上可任意拐弯，遇子止步。
        const queue = new Set([source]);
        paths?.set(source, [source]);
        for (const pos of queue) {
            for (const next of layout.rails.get(pos)) {
                if (paths && !paths.has(next)) paths.set(next, [...paths.get(pos), next]);
                reach.add(next);
                if (!board[next]) queue.add(next);
            }
        }
    } else {
        // 一段铁路可直行到底；四国相邻两翼的弧线属于同一段。
        for (const track of layout.routes.get(source)) {
            const k = track.indexOf(source);
            for (const step of [-1, 1]) {
                for (let i = k + step; i >= 0 && i < track.length; i += step) {
                    const p = track[i];
                    if (paths && !paths.has(p)) {
                        const route =
                            step > 0 ? track.slice(k, i + 1) : track.slice(i, k + 1).reverse();
                        paths.set(p, route);
                    }
                    reach.add(p);
                    if (board[p]) break;
                }
            }
        }
    }
    return [...reach].filter((t) => {
        const target = board[t];
        return !target || (target.side % 2 !== piece.side % 2 && !layout.camps.has(t));
    });
}
