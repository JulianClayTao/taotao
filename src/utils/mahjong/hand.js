import { suit, allTiles, countsOf } from './tiles.js';

// 每次消去最小的一张，最多递归四组，不展开整副牌的排列。
function groupsFit(counts) {
    const i = counts.findIndex((count) => count > 0);
    if (i < 0) return true;
    if (counts[i] >= 3) {
        counts[i] -= 3;
        const fits = groupsFit(counts);
        counts[i] += 3;
        if (fits) return true;
    }
    if (i % 9 > 6 || !counts[i + 1] || !counts[i + 2]) return false;
    counts[i]--;
    counts[i + 1]--;
    counts[i + 2]--;
    const fits = groupsFit(counts);
    counts[i]++;
    counts[i + 1]++;
    counts[i + 2]++;
    return fits;
}

export function winningHand(player, extra = null) {
    const hand = player.hand.slice();
    const tiles = allTiles(player);
    if (extra !== null) {
        hand.push(extra);
        tiles.push(extra);
    }
    if (hand.length !== 14 - player.melds.length * 3) return null;
    const suits = new Set(tiles.map(suit));
    if (suits.size > 2) return null;
    const counts = countsOf(hand);
    if (countsOf(tiles).some((n) => n > 4)) return null;
    const pure = suits.size === 1;
    if (!player.melds.length && counts.every((n) => n % 2 === 0)) {
        const dragon = counts.includes(4);
        if (pure && dragon) return { name: '清龙七对', points: 20 };
        if (dragon) return { name: '龙七对', points: 10 };
        if (pure) return { name: '清七对', points: 10 };
        return { name: '七对', points: 5 };
    }
    for (let i = 0; i < counts.length; i++) {
        if (counts[i] < 2) continue;
        counts[i] -= 2;
        const triplets = counts.every((n) => n % 3 === 0);
        const valid = triplets || groupsFit(counts);
        counts[i] += 2;
        if (!valid) continue;
        if (pure) return { name: '清一色', points: 10 };
        if (triplets) return { name: '大对子', points: 5 };
        return { name: '平胡', points: 3 };
    }
    return null;
}

export function waits(player) {
    const result = [];
    for (let tile = 0; tile < 27; tile++) {
        const win = winningHand(player, tile);
        if (win) result.push({ tile, ...win });
    }
    return result;
}
