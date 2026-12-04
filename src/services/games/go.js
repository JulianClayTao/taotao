import { journal, bestAction } from '../../utils/games/session.js';
import { area, size, group, neighbors, placement, signature } from '../../utils/games/liberties.js';

export function createGame() {
    let board = Array(size * size).fill(null),
        turn = 0,
        ply = 0,
        passes = 0,
        scoring = false,
        result = '';
    const dead = new Set(),
        seen = new Set([signature(board)]),
        taken = [0, 0],
        log = journal();
    const coordinate = (t) => 'ABCDEFGHJ'[t % size] + (size - Math.floor(t / size));

    function actions() {
        if (result) return [];
        const out = [];
        if (scoring) {
            const inspected = new Set();
            for (let t = 0; t < board.length; t++)
                if (board[t] !== null && !inspected.has(t)) {
                    for (const n of group(board, t).cells) {
                        inspected.add(n);
                        out.push({
                            kind: 'mark',
                            target: n,
                            label: (dead.has(t) ? '恢复 ' : '标死 ') + coordinate(n)
                        });
                    }
                }
            return [
                ...out,
                { kind: 'accept', label: '同意数子' },
                { kind: 'resume', label: '恢复行棋' }
            ];
        }
        for (let t = 0; t < board.length; t++) {
            const move = placement(board, t, turn);
            if (move && !seen.has(signature(move.next)))
                out.push({ target: t, kind: 'stone', label: coordinate(t) });
        }
        out.push({ kind: 'pass', label: '停一手' });
        return out;
    }

    function provisional() {
        return area(board.map((p, i) => (dead.has(i) ? null : p)));
    }

    function play(a) {
        if (a.kind === 'mark') {
            const clear = dead.has(a.target);
            for (const p of group(board, a.target).cells) {
                if (clear) dead.delete(p);
                else dead.add(p);
            }
            log.record(a.label + ' · 整块棋', a.target, '标记');
            return;
        }
        if (a.kind === 'accept') {
            const [b, w] = provisional();
            result = (b > w ? '黑' : '白') + '胜 ' + Math.abs(b - w) / 2 + ' 子';
            log.record(result);
            return;
        }
        if (a.kind === 'resume') {
            scoring = false;
            dead.clear();
            passes = 0;
            log.record('恢复行棋');
            return;
        }
        const color = turn ? '白' : '黑';
        ply++;
        if (a.kind === 'pass') {
            passes++;
            log.record(color + '方停着');
        } else {
            const move = placement(board, a.target, turn);
            board = move.next;
            seen.add(signature(board));
            taken[turn] += move.took;
            passes = 0;
            log.record(
                color + ' · ' + a.label + (move.took ? ' 提 ' + move.took + ' 子' : ''),
                a.target,
                move.took ? '提子' : '落子'
            );
        }
        turn = 1 - turn;
        // 双停后由本机玩家确认死活。恢复行棋时保留双停后的行棋权。
        if (passes === 2) {
            scoring = true;
            log.record('双方停着 · 点击整块死棋后数子');
        }
    }

    function choose(options, level = 'medium') {
        if (scoring) return options.find((a) => a.kind === 'accept');
        return bestAction(options, (a) => {
            if (a.kind === 'pass') return passes || ply > 95 ? 1.1 : -2;
            const t = a.target,
                n = neighbors(t),
                move = placement(board, t, turn);
            if (n.every((i) => board[i] === turn) && !move.took) return -10;
            if (level === 'easy')
                return (
                    move.took * 3 +
                    Math.random() * 2 -
                    (move.own.air.size === 1 ? 1 : 0) -
                    (ply > 80 ? 1.5 : 0)
                );
            let v = move.took * 8;
            if (level === 'hard') {
                // 对手若能立即提掉己方整块棋，按实际损失扣分。逃征、联络及紧气时考虑整块大小。
                const adjacentGroups = new Set();
                for (const i of n) {
                    if (board[i] !== turn || adjacentGroups.has(i)) continue;
                    const original = group(board, i);
                    for (const q of original.cells) adjacentGroups.add(q);
                    if (original.air.size <= 2 && move.own.air.size > 2)
                        v += original.cells.size * 1.8;
                }
                if (move.own.air.size === 1) {
                    const liberty = [...move.own.air][0],
                        reply = placement(move.next, liberty, 1 - turn);
                    if (reply && !seen.has(signature(reply.next))) v -= reply.took * 6;
                }
                const enemyGroups = new Set();
                for (const i of n) {
                    if (move.next[i] !== 1 - turn || enemyGroups.has(i)) continue;
                    const enemy = group(move.next, i);
                    for (const q of enemy.cells) enemyGroups.add(q);
                    if (enemy.air.size === 1) v += Math.min(6, enemy.cells.size) * 1.4;
                }
            }
            const adjacent = n.filter((i) => board[i] === turn);
            if (adjacent.some((i) => group(board, i).air.size === 1)) v += 3;
            if (
                n.some(
                    (i) =>
                        board[i] === 1 - turn &&
                        move.next[i] !== null &&
                        group(move.next, i).air.size === 1
                )
            )
                v += 1.8;
            if (move.own.air.size === 1) v -= 5;
            const x = t % size,
                y = Math.floor(t / size);
            return (
                v +
                (adjacent.length > 2 ? -1 : 0.1) +
                Math.min(x, y, 8 - x, 8 - y, 2) * 0.35 +
                Math.random() * 0.65
            );
        });
    }

    function view() {
        const points = scoring ? provisional() : null;
        return {
            ...log.display(),
            turn: scoring ? 0 : turn,
            round: ply + 1,
            cols: size,
            rows: size,
            result,
            status: result || (scoring ? '终局确认' : turn ? '白方思考' : '黑方行棋'),
            info: scoring ? '点击棋块标记或恢复死子' : '你执黑 · 白贴 3¾ 子',
            detail: points
                ? '黑 ' + points[0] + ' 点 · 白 ' + points[1] + ' 点（含贴点）'
                : '提子　黑 ' + taken[0] + '　白 ' + taken[1],
            board: board.map((side, i) =>
                side === null ? null : { side, label: side ? '白' : '黑', dead: dead.has(i) }
            )
        };
    }
    return { view, actions, play, choose };
}
