// 九站中四角和正中是据点。双方同时计分，越线同分时继续争夺。
export function railOccupation(board, sites) {
    const tally = [0, 0];
    for (const at of sites) {
        const unit = board[at];
        if (unit) tally[unit.side % 2]++;
    }
    return tally;
}

export function scoreRails(scores, gains, goal) {
    const next = scores.map((points, i) => points + gains[i]);
    let winner = null;
    if (Math.max(...next) >= goal && next[0] !== next[1]) winner = Number(next[1] > next[0]);
    return { scores: next, winner };
}

export function railMoveScore(board, sites, source, target, scores, goal, distance) {
    const unit = board[source];
    const team = unit.side % 2;
    const own = sites.includes(source);
    const reaches = sites.includes(target);
    const pressure = railOccupation(board, sites);
    const mustContest = scores[1 - team] + pressure[1 - team] >= goal;
    const canSeal = scores[team] + pressure[team] >= goal;
    let value = 0;
    if (own && !reaches) value -= canSeal ? 45 : 12;
    if (reaches && !own) {
        value += 16;
        if (scores[team] + pressure[team] + 1 >= goal) value += 15;
        // 部署能守站的重兵，把工兵留给铁路突袭和排雷。
        if (unit.rank >= 7 && unit.rank <= 10) value += 2;
    }
    if (reaches && board[target]) value += mustContest ? 38 : 8;
    const free = sites.filter((at) => !board[at] || board[at].side % 2 !== team);
    if (free.length && !reaches && !own) {
        const d = (from) => Math.min(...free.map((at) => distance(from, at)));
        value += Math.sign(d(source) - d(target)) * 2.2;
    }
    return value;
}
