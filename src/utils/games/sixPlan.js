import { cellAt, gridSize, directions } from './renju.js';

// 六子窗口按几何位置去重，横竖斜线都允许长连。
const windows = makeWindows();

function makeWindows() {
    const lines = [];
    for (let origin = 0; origin < gridSize * gridSize; origin++) {
        for (const [dx, dy] of directions) {
            if (cellAt(origin, dx, dy, 5) < 0) continue;
            lines.push(Array.from({ length: 6 }, (_, i) => cellAt(origin, dx, dy, i)));
        }
    }
    return lines;
}

function openLines(board, side) {
    const lines = [];
    for (const cells of windows) {
        const empty = [];
        let blocked = false;
        for (const t of cells) {
            if (board[t] === 1 - side) {
                blocked = true;
                break;
            }
            if (board[t] == null) empty.push(t);
        }
        if (!blocked && empty.length) lines.push(empty);
    }
    return lines;
}

// 要同时破坏所有六连线路，第一子必须落在第一条线的空点之一。剩余路线再交给第二子。
function defend(lines, left) {
    if (!lines.length) return true;
    if (!left) return false;
    for (const t of lines[0]) {
        const remaining = lines.filter((points) => !points.includes(t));
        if (defend(remaining, left - 1)) return true;
    }
    return false;
}

// 返回对手完成一条六连所需的最少落点。两个点要同时占到，不标为两个独立胜点。
export function sixReply(board, side) {
    let pair = null;
    for (const points of openLines(board, side)) {
        if (points.length === 1) return points;
        if (points.length === 2 && !pair) pair = points;
    }
    return pair;
}

function influence(lines, weights, scores) {
    for (const points of lines) {
        for (const t of points) scores[t] += weights[points.length];
    }
}

function inspectPlan(stones, attack, threats) {
    const left = threats.filter((points) => !points.some((t) => stones.includes(t))).length;
    let value = -left * 100000;
    const pressure = [];
    for (const points of attack) {
        const remaining = points.filter((t) => !stones.includes(t));
        // 第二子要把第一子已经造出的威胁一起计入，对手两子必须同时封住这些线路。
        if (remaining.length <= 2) pressure.push(remaining);
        if (remaining.length === points.length) continue;
        if (!remaining.length) return { value: 1e7 - stones.length, reason: 'win' };
        value += [0, 105, 58, 18, 5, 1][remaining.length];
    }
    if (!left && !defend(pressure, 2)) return { value: value + 1000000, reason: 'fork' };
    let reason = 'build';
    if (threats.length) reason = left ? 'danger' : 'block';
    return { value, reason };
}

export function sixPlan(board, options, turn, left, level, distance) {
    const mine = openLines(board, turn);
    const rival = openLines(board, 1 - turn);
    const own = new Map(options.map((a) => [a.target, a]));
    const win = mine.find((points) => points.length === 1 && own.has(points[0]));
    if (win) return { action: own.get(win[0]), reason: 'win' };
    if (left === 2) {
        const pair = mine.find((p) => p.length === 2 && p.every((t) => own.has(t)));
        if (pair) return { action: own.get(pair[0]), next: pair[1], reason: 'win' };
    }
    const threats = rival.filter((p) => p.length <= 2);
    const score = board.map((_, t) => -distance(t) * 0.38);
    influence(mine, [0, 1200, 170, 24, 6, 1, 0.1], score);
    influence(rival, [0, 390, 220, 16, 4, 0.9, 0.1], score);
    // 第二子的困难提示也用于预览，局面相同时保持落点一致。
    const spread = { easy: 18, medium: 5, hard: left === 1 ? 0 : 0.8 }[level];
    if (spread) {
        for (const t of own.keys()) score[t] += Math.random() * spread;
    }
    const candidates = [...own.keys()].sort((a, b) => score[b] - score[a]);
    if (level === 'easy') return { action: own.get(candidates[0]), reason: 'build' };
    // 必防点全部纳入，困难档同时考察两子的组合，而非连续两次挑选单点。
    const limit = level === 'hard' ? 24 : 10;
    const shortlist = new Set(candidates.slice(0, limit));
    for (const points of threats) for (const t of points) if (own.has(t)) shortlist.add(t);
    const lines = mine.filter((p) => p.length < 6);
    let best = null;
    const choices = [...shortlist];
    for (const [i, first] of choices.entries()) {
        const partners = left === 2 && choices.length > 1 ? choices.slice(i + 1) : [null];
        for (const second of partners) {
            const stones = second === null ? [first] : [first, second];
            const { value, reason } = inspectPlan(stones, lines, threats);
            const rank = value + score[first] * 0.6 + (second === null ? 0 : score[second] * 0.6);
            if (!best || rank > best.rank)
                best = { rank, reason, action: own.get(first), next: second };
        }
    }
    return best;
}

export function explainSix(plan, label) {
    const next = plan.next == null ? '' : '，可再落 ' + label(plan.next);
    if (plan.reason === 'win')
        return next ? '先占这里' + next + '，本回合可连六。' : '这一子即可连六，立即结束对局。';
    if (plan.reason === 'fork') return '从这里发起进攻' + next + '，将留下对手两子也堵不全的线路。';
    if (plan.reason === 'block') return '堵住对手下回合的六连线路' + next + '。';
    if (plan.reason === 'danger') return '对手有多条成六路线，尽量多封几路' + next + '。';
    return '与邻子形成接应' + next + '，争取横斜两路延伸。';
}
