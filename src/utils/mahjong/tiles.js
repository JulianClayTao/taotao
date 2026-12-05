export const SUITS = ['万', '筒', '条'];
export const HONORS = ['东', '南', '西', '北', '中', '发', '白'];
export const SEATS = ['你', '下家', '对家', '上家'];
export const CHICKEN = 18;
export const BLACK_CHICKEN = 16;
export const WALL_SIDES = [28, 26, 28, 26];

export const HONOR_SIDES = [34, 34, 34, 34];

export function suit(tile) {
    return Math.floor(tile / 9);
}

export function tileName(tile) {
    if (tile >= 27) return HONORS[tile - 27];
    return (tile % 9) + 1 + SUITS[suit(tile)];
}

export function countsOf(tiles) {
    const counts = Array(tiles.some((tile) => tile >= 27) ? 34 : 27).fill(0);
    for (const tile of tiles) counts[tile]++;
    return counts;
}

export function makeWall(random, size = 108) {
    const wall = Array.from({ length: size }, (_, i) => Math.floor(i / 4));
    for (let i = wall.length - 1; i > 0; i--) {
        const j = Math.floor(random() * (i + 1));
        [wall[i], wall[j]] = [wall[j], wall[i]];
    }
    return wall;
}

export function meldTiles(meld) {
    if (meld.kind === 'chow') return [meld.start, meld.start + 1, meld.start + 2];
    return Array(meld.kind === 'pong' ? 3 : 4).fill(meld.tile);
}

export function discardsFor(player) {
    const missing = player.hand.filter((tile) => suit(tile) === player.missing);
    return missing.length ? missing : player.hand;
}

export function allTiles(player) {
    const tiles = player.hand.slice();
    for (const meld of player.melds) {
        tiles.push(...meldTiles(meld));
    }
    return tiles;
}
