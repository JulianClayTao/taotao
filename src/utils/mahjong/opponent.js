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

export function chooseDiscard(player) {
    const counts = countsOf(player.hand);
    const weak = weakestSuit(player);
    let best = null;
    let least = Infinity;
    for (const tile of player.hand) {
        const rank = tile % 9;
        let keep = (counts[tile] - 1) * 5;
        for (const step of [-2, -1, 1, 2]) {
            if (rank + step < 0 || rank + step > 8) continue;
            if (counts[tile + step]) keep += 3 - Math.abs(step);
        }
        if (suit(tile) === weak) keep -= 30;
        if (rank === 0 || rank === 8) keep--;
        if (keep < least) {
            least = keep;
            best = tile;
        }
    }
    return best;
}

export function chooseAction(player, options) {
    const win = options.find((o) => o.kind === 'win');
    if (win) return win;
    const weak = weakestSuit(player);
    const meld = options.find((o) => o.kind !== 'pass' && suit(o.tile) !== weak);
    return meld ?? options.find((o) => o.kind === 'pass');
}
