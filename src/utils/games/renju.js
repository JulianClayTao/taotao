export const gridSize = 15;
export const directions = [
    [1, 0],
    [0, 1],
    [1, 1],
    [1, -1]
];

export function cellAt(origin, dx, dy, offset) {
    const x = (origin % gridSize) + dx * offset;
    const y = Math.floor(origin / gridSize) + dy * offset;
    if (x < 0 || x >= gridSize || y < 0 || y >= gridSize) return -1;
    return y * gridSize + x;
}

// 三、四与成五只看穿过落点的四条线。窗口两侧多留一格，区分恰好五子和长连。
const rays = Array.from({ length: gridSize * gridSize }, (_, origin) =>
    directions.map(([dx, dy]) =>
        Array.from({ length: 11 }, (_, i) => cellAt(origin, dx, dy, i - 5))
    )
);

function examine(board, origin, side, exact, profile) {
    let overline = false;
    const fours = new Set();
    const threes = new Map();
    for (const line of rays[origin]) {
        let left = 5,
            right = 5;
        while (left > 0 && board[line[left - 1]] === side) left--;
        while (right < 10 && board[line[right + 1]] === side) right++;
        const length = right - left + 1;
        if (length === 5 || (!exact && length > 5)) return '五连';
        if (length > 5) overline = true;
        let stones = 0;
        for (let i = 1; i < 10; i++) if (board[line[i]] === side) stones++;
        if (stones < (profile ? 2 : 3)) continue;
        for (const width of [5, 4]) {
            for (let start = 6 - width; start <= 5; start++) {
                const end = start + width;
                const before = board[line[start - 1]],
                    after = board[line[end]];
                if (width === 5 && exact && (before === side || after === side)) continue;
                if (width === 4) {
                    // 活三必须能长成两头都可以取胜的直四。
                    if (before !== null || after !== null) continue;
                    if (exact && (board[line[start - 2]] === side || board[line[end + 1]] === side))
                        continue;
                }
                const occupied = [];
                let gap = -1;
                let blocked = false;
                for (let k = start; k < end; k++) {
                    const value = board[line[k]];
                    if (value === side) occupied.push(line[k]);
                    else if (value === null) gap = line[k];
                    else {
                        blocked = true;
                        break;
                    }
                }
                if (blocked || gap < 0) continue;
                if (profile && width === 5) {
                    if (occupied.length === 2) profile.pairs++;
                    if (occupied.length === 3) profile.triples++;
                }
                if (occupied.length !== width - 1) continue;
                // 同一活四的两个赢点只算一个四，但对手需要同时防两个不同的点。
                const key = occupied.join(',');
                if (width === 5) {
                    fours.add(key);
                    profile?.finishes.add(gap);
                } else {
                    if (!threes.has(key)) threes.set(key, []);
                    threes.get(key).push(gap);
                }
            }
        }
    }
    if (exact && overline) return '长连';
    if (exact && fours.size >= 2) return '四四';
    if (!profile && threes.size < 2) return '';
    // 假活三不能计入三三。试着必须合法且不同时成五。
    let open = 0;
    for (const extensions of threes.values()) {
        if (!exact || extensions.some((gap) => blackMove(board, gap) === '')) open++;
        if (exact && open === 2) return '三三';
    }
    if (profile) {
        profile.open = open;
        profile.fours = fours.size;
    }
    return '';
}

function trial(board, target, side, exact, profile) {
    if (board[target] !== null) return '已占用';
    board[target] = side;
    try {
        return examine(board, target, side, exact, profile);
    } finally {
        board[target] = null;
    }
}

export function blackMove(board, target) {
    return trial(board, target, 0, true);
}

export function forbiddenAt(board, target) {
    const rule = blackMove(board, target);
    return rule === '五连' ? '' : rule;
}

export function stoneThreats(board, target, side, restricted) {
    const profile = { pairs: 0, triples: 0, open: 0, fours: 0, finishes: new Set(), win: false };
    const rule = trial(board, target, side, restricted && side === 0, profile);
    if (rule && rule !== '五连') return null;
    profile.win = rule === '五连';
    return profile;
}
