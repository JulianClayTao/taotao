import { journal, shuffled, bestAction } from '../../utils/games/session.js';
import { camps, linked, railway } from '../../utils/games/armyBoard.js';

const ranks = [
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
const counts = [1, 3, 3, 3, 3, 2, 2, 2, 2, 1, 1, 2];
export function battle(attacker, defender) {
    if (defender === 0) return 1;
    if (attacker === 11 || defender === 11 || attacker === defender) return 0;
    if (defender === 1) return attacker === 2 ? 1 : -1;
    return Math.sign(attacker - defender);
}
export function createGame() {
    const log = journal(),
        bag = shuffled(
            [0, 1].flatMap((side) =>
                counts.flatMap((n, rank) =>
                    Array.from({ length: n }, () => ({ rank, side, open: false }))
                )
            )
        );
    const board = Array.from({ length: 60 }, (_, i) => (camps.has(i) ? null : bag.pop()));
    let turn = 0,
        ply = 0,
        quiet = 0,
        result = '',
        first = null;
    const mines = [3, 3],
        recent = [[], []];
    const color = () => (turn === 0 ? first : 1 - first);

    function actions(side = color(), layout = board) {
        if (result) return [];
        const out = [],
            protectedFlag = mines[1 - side] > 0;
        for (const [i, p] of layout.entries()) {
            if (!p) continue;
            if (!p.open) {
                out.push({ target: i, label: '翻开 ' + (i + 1) });
                continue;
            }
            if (p.side !== side || p.rank < 2) continue;
            const reach = new Set();
            for (let n = 0; n < 60; n++) if (linked(i, n)) reach.add(n);
            const queue = [i],
                visited = new Set(queue);
            for (let j = 0; j < queue.length; j++) {
                const a = queue[j];
                for (const d of [-5, 5, -1, 1]) {
                    const b = a + d;
                    if (b < 0 || b >= 60 || visited.has(b) || !railway(a, b)) continue;
                    if (
                        p.rank !== 2 &&
                        a !== i &&
                        i % 5 !== b % 5 &&
                        Math.floor(i / 5) !== Math.floor(b / 5)
                    )
                        continue;
                    reach.add(b);
                    visited.add(b);
                    if (!layout[b]) queue.push(b);
                }
            }
            for (const t of reach) {
                const target = layout[t];
                if (target && (!target.open || target.side === side || camps.has(t))) continue;
                if (target?.rank === 0 && protectedFlag) continue;
                out.push({
                    source: i,
                    target: t,
                    label: ranks[p.rank] + ' ' + (i + 1) + ' → ' + (t + 1)
                });
            }
        }
        return out;
    }

    function play(a) {
        const t = a.target,
            p = board[t];
        recent[turn].push(t);
        if (recent[turn].length > 8) recent[turn].shift();
        quiet++;
        ply++;
        if (a.source === undefined) {
            p.open = true;
            if (first === null) first = p.side;
            log.record('翻出' + ['红', '蓝'][p.side] + ranks[p.rank], t, '侦察');
            quiet = 0;
        } else {
            const unit = board[a.source];
            board[a.source] = null;
            if (!p) {
                board[t] = unit;
                log.record(a.label, t, '调动', a.source);
            } else {
                const outcome = battle(unit.rank, p.rank);
                if (p.rank === 1 && outcome >= 0) mines[p.side]--;
                if (outcome > 0) board[t] = unit;
                else if (!outcome) board[t] = null;
                log.record(
                    ranks[unit.rank] +
                        ' 对 ' +
                        ranks[p.rank] +
                        ' · ' +
                        ['失利', '同归于尽', '攻克'][outcome + 1],
                    t,
                    '交锋',
                    outcome > 0 ? a.source : null
                );
                quiet = 0;
                if (p.rank === 0) result = (turn === 0 ? '你' : '电脑') + '夺得军旗';
            }
        }
        turn = 1 - turn;
        if (!result && !actions().length)
            result = (turn === 0 ? '电脑' : '你') + '获胜 · 对方无棋可走';
        if (!result && quiet >= 80) result = '和局 · 连续 80 手无翻棋或交锋';
    }

    function distance(a, b) {
        return Math.abs((a % 5) - (b % 5)) + Math.abs(Math.floor(a / 5) - Math.floor(b / 5));
    }

    function counterRisk(a, unit) {
        const next = [...board],
            defender = next[a.target];
        next[a.source] = null;
        if (!defender || battle(unit.rank, defender.rank) > 0) next[a.target] = unit;
        else if (battle(unit.rank, defender.rank) === 0) next[a.target] = null;
        let risk = 0;
        for (const reply of actions(1 - unit.side, next)) {
            if (reply.source === undefined) continue;
            const target = next[reply.target];
            if (!target?.open) continue;
            if (!target.rank) return 140;
            const foe = next[reply.source];
            if (battle(foe.rank, target.rank) > 0) risk = Math.max(risk, target.rank + 2);
        }
        return risk;
    }

    function choose(options, level = 'medium') {
        const enemies = board.flatMap((piece, i) =>
            piece?.open && piece.side !== color() ? [{ i, rank: piece.rank }] : []
        );
        return bestAction(options, (a) => {
            if (a.source === undefined) return 5 + Math.random() * 2;
            const unit = board[a.source],
                target = board[a.target];
            if (level === 'easy') {
                if (target?.rank === 0) return 100;
                return (target ? battle(unit.rank, target.rank) * 4 : 0) + Math.random() * 7;
            }
            const risk = level === 'hard' ? counterRisk(a, unit) : 0;
            if (target) {
                if (!target.rank) return 100;
                const outcome = battle(unit.rank, target.rank);
                if (outcome < 0) return -12;
                if (target.rank === 1) return 20 - risk;
                if (!outcome) return target.rank + 3 - (unit.rank === 2 ? 5 : 0);
                return 9 + target.rank - risk;
            }
            // 可见目标中，优先向可夺的旗和可排的雷推进，避免来回调动同一枚棋。
            let pursuit = -3;
            for (const enemy of enemies) {
                if (camps.has(enemy.i)) continue;
                if (!enemy.rank && mines[1 - unit.side]) continue;
                if (battle(unit.rank, enemy.rank) < 0) continue;
                const next = distance(a.target, enemy.i);
                const approach = distance(a.source, enemy.i) - next;
                let priority = 2;
                if (enemy.rank === 1) priority = 6;
                if (!enemy.rank) priority = 12;
                pursuit = Math.max(pursuit, priority / (next + 1) + Math.sign(approach) * 1.5);
            }
            const repeats = recent[turn].filter((i) => i === a.target).length;
            return pursuit - risk - repeats * 1.5 + Math.random() * 1.4;
        });
    }

    function view() {
        return {
            ...log.display(),
            cols: 5,
            rows: 12,
            turn,
            result,
            round: ply + 1,
            status: result || (turn ? '电脑调度' : '轮到你行动'),
            info: first === null ? '首翻决定阵营' : '你执' + ['红军', '蓝军'][first],
            detail: '未侦明 ' + board.filter((p) => p && !p.open).length + ' 枚',
            board: board.map((p) => {
                if (!p) return null;
                if (!p.open) return { label: '?', hidden: true, side: 2 };
                return { label: ranks[p.rank], side: p.side };
            })
        };
    }
    return { view, play, choose, actions };
}
