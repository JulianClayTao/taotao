import { waits, canWinDiscard } from './hand.js';
import { suit, allTiles, countsOf, tileName, meldTiles, discardsFor } from './tiles.js';

// 只评价自己的牌，优先打缺一门，再保留对子和搭子。
function weakestSuit(player) {
    if (player.missing != null) return player.missing;
    if (player.mode && player.mode !== 'zunyi') return -1;
    const totals = [0, 0, 0];
    const fixed = new Set(player.melds.map((m) => suit(m.tile)));
    for (const tile of allTiles(player)) totals[suit(tile)]++;
    if (totals.includes(0)) return -1;
    const candidates = [0, 1, 2].filter((s) => !fixed.has(s));
    return candidates.sort((a, b) => totals[a] - totals[b])[0] ?? -1;
}

// 仅计自己的牌和公开牌；血战胡家亮牌后，才可见其原本的暗牌。
export function visibleCounts(players, seat, wonTiles = []) {
    const counts = countsOf(allTiles(players[seat]));
    if (players[seat].mode === 'guangdong') while (counts.length < 34) counts.push(0);
    for (const tile of wonTiles) counts[tile]++;
    for (const [i, p] of players.entries()) {
        for (const discard of p.river) if (!discard.claimed) counts[discard.tile]++;
        if (i === seat) continue;
        if (p.won) for (const tile of p.hand) counts[tile]++;
        for (const meld of p.melds) {
            if (meld.kind === 'closed' && !p.won) continue;
            for (const tile of meldTiles(meld)) counts[tile]++;
        }
    }
    return counts;
}

// 弃牌从手牌移到明牌，仍算已见，不能把刚打的那张加回听口。
export function discardWaits(player, tile, visible) {
    const hand = player.hand.slice();
    const index = hand.indexOf(tile);
    if (index < 0) return [];
    hand.splice(index, 1);
    return waits({ ...player, hand }).map((win) => ({
        ...win,
        remaining: Math.max(0, 4 - (visible[win.tile] ?? 0)),
        needsBean: !canWinDiscard(player, win)
    }));
}

export function chooseDiscard(
    player,
    level = 'medium',
    visible = countsOf(allTiles(player)),
    previews
) {
    const counts = countsOf(player.hand);
    const weak = weakestSuit(player);
    const allowed = discardsFor(player);
    if (level === 'easy') {
        const isolated = allowed.filter((tile) => counts[tile] === 1);
        const pool = isolated.length ? isolated : allowed;
        return pool[Math.floor(Math.random() * pool.length)];
    }
    let best = null;
    let least = Infinity;
    for (const tile of new Set(allowed)) {
        const rank = tile % 9;
        let keep = (counts[tile] - 1) * 5;
        for (const step of [-2, -1, 1, 2]) {
            if (tile >= 27 || rank + step < 0 || rank + step > 8) continue;
            if (counts[tile + step]) keep += 3 - Math.abs(step);
        }
        if (suit(tile) === weak) keep -= 30;
        if (rank === 0 || rank === 8) keep--;
        if (level === 'hard') {
            const ready = discardWaits(player, tile, visible);
            previews?.set(tile, ready);
            // 候选弃牌若能听牌，优先保留剩余张数多、胡分高的听口。
            for (const win of ready) keep -= win.remaining * (45 + win.points * 2);
            if (
                counts[tile] >= 2 &&
                !player.melds.length &&
                counts.filter((n) => n >= 2).length >= 4
            )
                keep += 9;
            for (const delta of [-1, 1]) {
                const near = tile + delta;
                if (near < 0 || near >= 27 || suit(near) !== suit(tile)) continue;
                if (counts[near] === 1) keep += Math.max(0, 4 - visible[near]) * 0.45;
            }
        }
        if (keep < least) {
            least = keep;
            best = tile;
        }
    }
    return best;
}

export function discardHint(player, visible) {
    const previews = new Map();
    const tile = chooseDiscard(player, 'hard', visible, previews);
    const ready = previews.get(tile);
    let reason = '优先保留对子和相邻数牌。';
    if (ready.length) {
        const outs = ready.map((w) => tileName(w.tile) + '（未见 ' + w.remaining + ' 张）');
        reason = '可听 ' + outs.join('、') + '。';
    } else if (suit(tile) === player.missing) reason = '先清定缺花色。';
    else if (suit(tile) === weakestSuit(player)) reason = '先清较少的一门，准备缺门胡牌。';
    else if (tile >= 27) reason = '这张字牌无法组成顺子。';
    return { tile, previews, text: '建议打' + tileName(tile) + '。' + reason };
}

export function chooseAction(player, options, level = 'medium', visible) {
    const win = options.find((o) => o.kind === 'win');
    if (win) return win;
    const weak = weakestSuit(player);
    const pass = options.find((o) => o.kind === 'pass');
    if (level === 'easy' && pass && Math.random() < 0.55) return pass;
    if (level === 'hard' && pass) {
        const ready = waits(player);
        if (ready.some((w) => (visible?.[w.tile] ?? 0) < 4)) return pass;
        if (!player.melds.length && countsOf(player.hand).filter((n) => n >= 2).length >= 5)
            return pass;
    }
    const meld = options.find((o) => o.kind !== 'pass' && suit(o.tile) !== weak);
    return meld ?? options.find((o) => o.kind === 'pass');
}
