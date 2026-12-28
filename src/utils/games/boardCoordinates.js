import { objectiveMark } from './fieldMarks.js';

const goalNames = {
    hill: '王丘',
    advance: '我方突破线',
    defend: '对方突破线',
    outpost: '送信目标',
    'outpost-red': '红军已送达',
    'outpost-blue': '蓝军已送达',
    'first-stone': '本手第一子',
    'second-stone': '本手第二子'
};

// 围棋跳过 I。象棋坐标沿用引擎的零起点，执黑翻盘只改变显示方向。
export const goFiles = 'ABCDEFGHJKLMNOPQRST';
export const boardFiles = 'ABCDEFGHIJKLMNOPQRS';

export function squareName(id, at, cols, rows = cols, flipped = false) {
    const files = id === 'go' ? goFiles : boardFiles;
    const position = flipped ? cols * rows - 1 - at : at;
    const file = files[position % cols];
    const rank = rows - Math.floor(position / cols);
    if (id === 'xiangqi') return file.toLowerCase() + (rank - 1);
    if (id === 'chess') return file.toLowerCase() + rank;
    return file + rank;
}

// 每日棋图可旋转或镜像，同一变换也要作用于围棋的预置让子。
export function transformPoint(at, width, symmetry = 0) {
    const edge = width - 1;
    let x = at % width;
    let y = Math.floor(at / width);
    if (symmetry & 4) x = edge - x;
    for (let i = 0; i < (symmetry & 3); i++) [x, y] = [edge - y, x];
    return y * width + x;
}

export function placeDiagram(board, id, diagram, symmetry = 0) {
    const size = Math.sqrt(board.length);
    const files = id === 'go' ? goFiles : boardFiles;
    for (const [side, stones] of [diagram.black, diagram.white].entries()) {
        if (!stones) continue;
        for (const point of stones.split(' ')) {
            const x = files.indexOf(point[0]);
            const y = size - Number(point.slice(1));
            const at = transformPoint(y * size + x, size, symmetry);
            if (x < 0 || x >= size || y < 0 || y >= size || board[at] !== null) {
                throw new Error('棋图交点无效或重叠 · ' + point);
            }
            board[at] = side;
        }
    }
}

// UV 的原点在左下角，棋局索引从左上角开始。最右和最下边缘仍归属末格。
export function boardHit(uv, { cols, rows }, targets) {
    const x = uv.x * cols;
    const y = (1 - uv.y) * rows;
    const row = Math.min(rows - 1, Math.floor(y));
    const column = Math.min(cols - 1, Math.floor(x));
    const index = row * cols + column;
    // 高棋子会挡住后排。格心和点亮的目的地优先，边缘仍可点棋身选子。
    const centered = Math.max(Math.abs(x - column - 0.5), Math.abs(y - row - 0.5)) <= 0.32;
    return { index, direct: centered || targets.includes(index) };
}

// 悬停和键盘读屏共用玩家可见的棋子信息，暗子不读取军衔。
export function describeSquare(id, snapshot, at) {
    const { cols, rows, board, flipped, blocked, checked } = snapshot;
    const flipArmy = id === 'junqi' && snapshot.preparing == null;
    let name = flipArmy ? String(at + 1) : squareName(id, at, cols, rows, flipped);
    if (snapshot.sites?.includes(at)) name += ' · 铁路据点';
    const goal = objectiveMark(snapshot, at);
    if (goal) name += ' · ' + goalNames[goal];
    if (snapshot.couriers?.includes(at)) name += ' · 已送信';
    const reason = blocked?.find((p) => p.at === at)?.reason;
    if (reason) return name + ' · ' + reason;
    const piece = board[at];
    if (!piece) return name + ' · 空位';
    if (piece.borrowed)
        return name + ' · ' + (piece.side ? '黑' : '红') + '暗子 · 借' + piece.borrowed + '走法';
    if (piece.hidden) return name + (piece.moved ? ' · 暗子已移动' : ' · 未知暗子');
    let label = piece.label;
    if (id === 'chess') label = (piece.side ? '黑' : '白') + label;
    if (id === 'xiangqi') label = (piece.side ? '黑' : '红') + label;
    if (at === checked) label += ' · 被将军';
    return name + ' · ' + label;
}
