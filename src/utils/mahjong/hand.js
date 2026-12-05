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
    if (i >= 27 || i % 9 > 6 || !counts[i + 1] || !counts[i + 2]) return false;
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
    const mode = player.mode ?? 'zunyi';
    if (mode === 'zunyi' || mode === 'sichuan') {
        if (suits.size > 2 || suits.has(player.missing)) return null;
    }
    const counts = countsOf(hand);
    if (countsOf(tiles).some((n) => n > 4)) return null;
    const pure = suits.size === 1;
    if (mode === 'guangdong' && !player.melds.length) {
        const terminals = [0, 8, 9, 17, 18, 26, 27, 28, 29, 30, 31, 32, 33];
        if (terminals.every((t) => counts[t]) && terminals.some((t) => counts[t] === 2))
            return { name: '十三幺', points: 8 };
    }
    if (!player.melds.length && counts.every((n) => n % 2 === 0)) {
        const dragon = counts.includes(4);
        if (mode === 'sichuan' || mode === 'guangdong')
            return regionalShape(mode, suits, tiles, true, false);
        if (mode === 'guiyang') {
            if (pure && dragon) return { name: '清龙七对', points: 20 };
            if (pure) return { name: '清七对', points: 17 };
            if (!dragon) return { name: '七对', points: 7 };
        }
        if (pure && dragon) return { name: '清龙七对', points: 20 };
        if (dragon) return { name: '龙七对', points: 10 };
        if (pure) return { name: '清七对', points: 10 };
        return { name: '七对', points: 5 };
    }
    // 同一副牌可能有多种拆法，先判全刻，避免较早找到的顺子拆法压低得分。
    const triplets =
        !player.melds.some((m) => m.kind === 'chow') &&
        counts.filter((n) => n === 2).length === 1 &&
        counts.every((n) => n === 0 || n === 2 || n === 3);
    if (!triplets) {
        const fits = counts.some((n, i) => {
            if (n < 2) return false;
            counts[i] -= 2;
            const valid = groupsFit(counts);
            counts[i] += 2;
            return valid;
        });
        if (!fits) return null;
    }
    if (mode === 'sichuan' || mode === 'guangdong')
        return regionalShape(mode, suits, tiles, false, triplets);
    if (mode === 'guiyang') {
        if (player.melds.length === 4) return { name: '大吊车', points: 17 };
        if (pure && triplets) return { name: '清大对', points: 15 };
        if (!pure && !triplets) return { name: '平胡', points: 1 };
    }
    if (pure) return { name: '清一色', points: 10 };
    if (triplets) return { name: '大对子', points: 5 };
    return { name: '平胡', points: 3 };
}

function regionalShape(mode, suits, tiles, pairs, triplets) {
    const pure = suits.size === 1;
    if (mode === 'guangdong') {
        if (pure && suits.has(3)) return { name: '字一色', points: 8 };
        if (pure) return { name: '清一色', points: 4 };
        if (suits.size === 2 && suits.has(3)) return { name: '混一色', points: 2 };
        if (pairs) return { name: '七对', points: 2 };
        if (triplets) return { name: '碰碰胡', points: 2 };
        return { name: '鸡胡', points: 1 };
    }
    let points = 1;
    let name = '平胡';
    if (pairs) {
        points = 4;
        name = '七对';
    } else if (triplets) {
        points = 2;
        name = '大对子';
    }
    if (pure) {
        points *= 4;
        name = name === '平胡' ? '清一色' : '清一色·' + name;
    }
    const roots = countsOf(tiles).filter((n) => n === 4).length;
    if (roots) name += '·' + roots + '根';
    return { name, points: Math.min(16, points * 2 ** roots) };
}

export function canWinDiscard(player, shape) {
    if (player.mode !== 'guiyang' || shape.name !== '平胡') return true;
    return player.melds.some((m) => m.kind !== 'pong');
}

export function waits(player) {
    const result = [];
    for (let tile = 0; tile < (player.mode === 'guangdong' ? 34 : 27); tile++) {
        const win = winningHand(player, tile);
        if (win) result.push({ tile, ...win });
    }
    return result;
}
