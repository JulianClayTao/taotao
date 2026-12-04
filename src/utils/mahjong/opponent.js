import { waits } from './hand.js';
import { suit, allTiles, countsOf } from './tiles.js';

// 只评价自己的牌，优先打缺一门，再保留对子和搭子。
function weakestSuit(player) {
    const totals = [0, 0, 0];
    const fixed = new Set(player.melds.map((m) => suit(m.tile)));
    for (const tile of allTiles(player)) totals[suit(tile)]++;
    if (totals.includes(0)) return -1;
    const candidates = [0, 1, 2].filter((s) => !fixed.has(s));
    return candidates.sort((a, b) => totals[a] - totals[b])[0] ?? -1;
}

// 只统计公开弃牌、明刻杠和自己的牌，未知手牌与牌墙不参与估值。
export function visibleCounts(players, seat) {
    const counts = countsOf(allTiles(players[seat]));
    for (const [i, p] of players.entries()) {
        for (const discard of p.river) if (!discard.claimed) counts[discard.tile]++;
        if (i === seat) continue;
        for (const meld of p.melds) {
            if (meld.kind === 'closed') continue;
            counts[meld.tile] += meld.kind === 'pong' ? 3 : 4;
        }
    }
    return counts;
}

export function chooseDiscard(player, level = 'medium', visible = countsOf(allTiles(player))) {
    const counts = countsOf(player.hand);
    const weak = weakestSuit(player);
    if (level === 'easy') {
        const isolated = player.hand.filter((tile) => counts[tile] === 1);
        const pool = isolated.length ? isolated : player.hand;
        return pool[Math.floor(Math.random() * pool.length)];
    }
    let best = null;
    let least = Infinity;
    for (const tile of new Set(player.hand)) {
        const rank = tile % 9;
        let keep = (counts[tile] - 1) * 5;
        for (const step of [-2, -1, 1, 2]) {
            if (rank + step < 0 || rank + step > 8) continue;
            if (counts[tile + step]) keep += 3 - Math.abs(step);
        }
        if (suit(tile) === weak) keep -= 30;
        if (rank === 0 || rank === 8) keep--;
        if (level === 'hard') {
            const hand = [...player.hand];
            hand.splice(hand.indexOf(tile), 1);
            const ready = waits({ hand, melds: player.melds });
            // 候选弃牌若能听牌，优先保留剩余张数多、胡分高的听口。
            for (const win of ready)
                keep -= Math.max(0, 4 - visible[win.tile]) * (45 + win.points * 2);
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
