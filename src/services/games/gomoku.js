import { journal, bestAction } from '../../utils/games/session.js';

const size = 15,
    directions = [
        [1, 0],
        [0, 1],
        [1, 1],
        [1, -1]
    ];

function streak(board, i, side, dx, dy) {
    let x = (i % size) + dx,
        y = Math.floor(i / size) + dy;
    const cells = [];
    while (x >= 0 && x < size && y >= 0 && y < size && board[y * size + x] === side) {
        cells.push(y * size + x);
        x += dx;
        y += dy;
    }
    return {
        cells,
        open: x >= 0 && x < size && y >= 0 && y < size && board[y * size + x] === null
    };
}

function patterns(board, t, side) {
    return directions.map(([dx, dy]) => {
        const a = streak(board, t, side, -dx, -dy),
            b = streak(board, t, side, dx, dy);
        return {
            cells: [...a.cells.reverse(), t, ...b.cells],
            open: Number(a.open) + Number(b.open)
        };
    });
}

function strength(board, t, side) {
    let score = 0;
    for (const p of patterns(board, t, side)) {
        const n = p.cells.length;
        if (n >= 5) return 1000000;
        const weights = [0, 0, 3, 60, 1500];
        score += weights[n] * p.open * p.open;
    }
    return score;
}
export function createGame() {
    const board = Array(size * size).fill(null),
        log = journal();
    let turn = 0,
        ply = 0,
        result = '',
        line = [];

    function actions() {
        if (result) return [];
        const moves = [];
        for (const [i, side] of board.entries()) {
            if (side !== null) continue;
            const file = String.fromCharCode(65 + (i % size));
            moves.push({ target: i, label: file + (size - Math.floor(i / size)) });
        }
        return moves;
    }

    function play(a) {
        const t = a.target;
        board[t] = turn;
        ply++;
        const win = patterns(board, t, turn).find((p) => p.cells.length >= 5);
        if (win) {
            line = win.cells;
            result = (turn ? '白' : '黑') + '方连珠胜';
        } else if (ply === board.length) result = '满盘和棋';
        log.record((turn ? '白' : '黑') + ' · ' + a.label, t, win ? '五连' : '落子');
        turn = 1 - turn;
    }

    function choose(options, level = 'medium') {
        if (level === 'easy')
            return bestAction(
                options,
                (a) =>
                    strength(board, a.target, turn) +
                    Math.random() * 10 -
                    Math.hypot((a.target % size) - 7, Math.floor(a.target / size) - 7) * 0.5
            );
        if (level === 'hard') {
            const candidates = options
                .map((a) => ({
                    a,
                    v:
                        strength(board, a.target, turn) * 1.08 +
                        strength(board, a.target, 1 - turn) -
                        Math.hypot((a.target % size) - 7, Math.floor(a.target / size) - 7) * 0.2
                }))
                .sort((a, b) => b.v - a.v);
            if (candidates[0].v >= 990000) return candidates[0].a;
            // 试落后数双方的成五点。两个独立杀点不能用一手同时挡住。
            for (const item of candidates.slice(0, 12)) {
                board[item.a.target] = turn;
                let threats = 0,
                    reply = 0;
                try {
                    for (const { target } of options) {
                        if (board[target] !== null) continue;
                        if (strength(board, target, turn) >= 1000000) threats++;
                        reply = Math.max(reply, strength(board, target, 1 - turn));
                    }
                } finally {
                    board[item.a.target] = null;
                }
                item.v += threats * 200 + (threats >= 2 ? 40000 : 0) - reply * 0.82;
            }
            return candidates.slice(0, 12).sort((a, b) => b.v - a.v)[0].a;
        }
        return bestAction(
            options,
            (a) =>
                strength(board, a.target, turn) * 1.08 +
                strength(board, a.target, 1 - turn) * 0.98 -
                Math.hypot((a.target % size) - 7, Math.floor(a.target / size) - 7) * 0.2
        );
    }

    function view() {
        return {
            ...log.display(),
            turn,
            result,
            round: ply + 1,
            cols: size,
            rows: size,
            line,
            status: result || (turn ? '白方思考' : '黑方落子'),
            info: '你执黑 · 自由五子棋',
            detail: '已落 ' + ply + ' 子',
            board: board.map((side) => (side === null ? null : { side, label: side ? '白' : '黑' }))
        };
    }
    return { view, actions, play, choose };
}
