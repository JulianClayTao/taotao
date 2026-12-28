// 国际象棋与象棋翻面后，己方的目标仍在上方。军棋沿用未旋转的站号。
export function objectiveMark(snapshot, at) {
    if (snapshot.duo?.includes(at)) return snapshot.duo[0] === at ? 'first-stone' : 'second-stone';
    if (snapshot.incursions) {
        if (snapshot.incursions[0].includes(at)) return 'outpost-red';
        if (snapshot.incursions[1].includes(at)) return 'outpost-blue';
        return snapshot.landmarks.includes(at) ? 'outpost' : '';
    }
    if (!snapshot.landmarks?.includes(at)) return '';
    if (snapshot.rows === 8) return 'hill';
    return at < snapshot.board.length / 2 ? 'advance' : 'defend';
}

// 平面和三维棋盘使用相同的点位，避免把不可落子点当作推荐点。
export function fieldMarks(snapshot, inspection) {
    const { blocked, territory, zone, eyes, board, cols, anchor } = snapshot;
    const marks = new Map();
    const goals = snapshot.duo ?? snapshot.landmarks;
    if (goals) {
        for (const at of goals) marks.set(at, objectiveMark(snapshot, at));
        for (const points of snapshot.incursions ?? []) {
            for (const at of points) marks.set(at, objectiveMark(snapshot, at));
        }
    }
    for (const at of snapshot.sites ?? []) {
        const troop = board[at];
        let type = 'outpost';
        if (troop) type = troop.side % 2 ? 'outpost-blue' : 'outpost-red';
        marks.set(at, type);
    }
    if (zone) {
        for (let y = zone.y; y < zone.y + zone.h; y++) {
            for (let x = zone.x; x < zone.x + zone.w; x++) {
                const at = y * cols + x;
                if (!board[at]) marks.set(at, 'zone');
            }
        }
    }
    if (territory)
        for (const [at, side] of territory.entries()) {
            if (side != null) marks.set(at, side ? 'white-area' : 'black-area');
        }
    if (eyes) for (const at of eyes) marks.set(at, 'eye');
    if (anchor != null && board[anchor]) marks.set(anchor, 'anchor');
    if (inspection) {
        for (const i of inspection.cells) marks.set(i, 'chain');
        for (const i of inspection.air) marks.set(i, 'liberty');
    }
    if (blocked) for (const { at } of blocked) marks.set(at, 'forbidden');
    if (snapshot.checked >= 0) marks.set(snapshot.checked, 'checked');
    return marks;
}

export function pieceGlyph(piece) {
    if (!piece.hidden || piece.borrowed) return piece.label;
    return piece.moved ? '◇' : '✦';
}

export function seatBadge(piece) {
    if (piece.reference) return '参照';
    if (piece.badge) return '警长';
    if (piece.candidate) return '候选';
    if (piece.ally) return '同盟';
    return '';
}

// 三维悬停、长按和读屏仅读取当前快照公开的字段。
export function describeSeat(index, piece) {
    const name = index + 1 + ' 号席 · ' + piece.label;
    const facts = [name, seatBadge(piece), piece.sub];
    if (piece.note && !piece.note.startsWith(index + 1 + ' 号席')) facts.push(piece.note);
    return facts.filter(Boolean).join(' · ');
}
