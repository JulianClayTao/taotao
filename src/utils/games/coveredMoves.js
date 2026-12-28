import { eastern, backRank } from '../../config/xiangqiPieces.js';

const straight = [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1]
];
const diagonal = [
    [1, 1],
    [1, -1],
    [-1, 1],
    [-1, -1]
];

export function xiangqiPiece(side, type, hidden = false) {
    const label = eastern[side ? 'b' : 'w'][type];
    if (hidden) return { side, type, hidden, label, borrowed: label };
    return { side, type, label };
}

// 暗子盘只存原位走法。真身由对局单独保管，生成合法走法和分析威胁时无法读取。
export function coveredBoard() {
    const board = Array(90).fill(null);
    for (const side of [0, 1]) {
        const home = side ? 0 : 81;
        const step = side ? 9 : -9;
        for (const [file, type] of backRank.entries())
            board[home + file] = xiangqiPiece(side, type, type !== 'k');
        for (const file of [1, 7]) board[home + step * 2 + file] = xiangqiPiece(side, 'c', true);
        for (const file of [0, 2, 4, 6, 8])
            board[home + step * 3 + file] = xiangqiPiece(side, 'p', true);
    }
    return board;
}

function at(x, y) {
    return x >= 0 && x <= 8 && y >= 0 && y <= 9 ? y * 9 + x : -1;
}

function palace(side, x, y) {
    return x >= 3 && x <= 5 && (side ? y <= 2 : y >= 7);
}

function across(side, y) {
    return side ? y >= 5 : y <= 4;
}

function rayTargets(board, source, targets) {
    const { type, side } = board[source];
    for (const [dx, dy] of straight) {
        let screen = false;
        for (let i = 1; i <= 9; i++) {
            const target = at((source % 9) + dx * i, Math.floor(source / 9) + dy * i);
            if (target < 0) break;
            const occupant = board[target];
            if (!occupant) {
                if (!screen) targets.push(target);
                continue;
            }
            if (type === 'c' && !screen) {
                screen = true;
                continue;
            }
            if (occupant.side !== side) targets.push(target);
            break;
        }
    }
}

// 返回该子按现有明暗状态控制的点，包含将帅照面和炮隔子吃的威胁。
export function coveredTargets(board, source) {
    const { side, type, hidden } = board[source];
    const x = source % 9;
    const y = Math.floor(source / 9);
    const targets = [];
    function add(col, row) {
        const point = at(col, row);
        if (point >= 0 && board[point]?.side !== side) targets.push(point);
    }
    if (type === 'r' || type === 'c') rayTargets(board, source, targets);
    if (type === 'p') {
        add(x, y + (side ? 1 : -1));
        if (across(side, y)) {
            add(x + 1, y);
            add(x - 1, y);
        }
    }
    if (type === 'k') {
        for (const [dx, dy] of straight) {
            if (palace(side, x + dx, y + dy)) add(x + dx, y + dy);
        }
        const step = side ? 9 : -9;
        for (let i = source + step; i >= 0 && i < 90; i += step) {
            if (!board[i]) continue;
            if (board[i].type === 'k' && board[i].side !== side) targets.push(i);
            break;
        }
    }
    if (type === 'a') {
        for (const [dx, dy] of diagonal) {
            if (!hidden || palace(side, x + dx, y + dy)) add(x + dx, y + dy);
        }
    }
    if (type === 'b') {
        for (const [dx, dy] of diagonal) {
            if (hidden && across(side, y + 2 * dy)) continue;
            if (!board[at(x + dx, y + dy)]) add(x + 2 * dx, y + 2 * dy);
        }
    }
    if (type === 'n') {
        for (const [dx, dy] of straight) {
            if (board[at(x + dx, y + dy)]) continue;
            for (const sign of [-1, 1]) add(x + 2 * dx + sign * dy, y + 2 * dy + sign * dx);
        }
    }
    return targets;
}

export function checkedAt(board, side) {
    const king = board.findIndex((p) => p?.side === side && p.type === 'k');
    for (let i = 0; i < 90; i++) {
        if (board[i]?.side === 1 - side && coveredTargets(board, i).includes(king)) return king;
    }
    return -1;
}

export function coveredMoves(board, side) {
    const moves = [];
    for (let source = 0; source < 90; source++) {
        const piece = board[source];
        if (piece?.side !== side) continue;
        for (const target of coveredTargets(board, source)) {
            const capture = board[target];
            if (capture?.type === 'k') continue;
            // 本手是否自陷将军，只与占位变化有关，不预揭暗子。
            board[source] = null;
            board[target] = piece;
            const safe = checkedAt(board, side) < 0;
            board[target] = capture;
            board[source] = piece;
            if (safe) moves.push({ source, target });
        }
    }
    return moves;
}
