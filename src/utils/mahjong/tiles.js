export const SUITS = ['万', '筒', '条'];
export const SEATS = ['你', '下家', '对家', '上家'];
export const CHICKEN = 18;
export const BLACK_CHICKEN = 16;
export const WALL_SIDES = [28, 26, 28, 26];

export function suit(tile) {
    return Math.floor(tile / 9);
}

export function tileName(tile) {
    return (tile % 9) + 1 + SUITS[suit(tile)];
}

export function countsOf(tiles) {
    const counts = Array(27).fill(0);
    for (const tile of tiles) counts[tile]++;
    return counts;
}

export function makeWall(random) {
    const wall = Array.from({ length: 108 }, (_, i) => Math.floor(i / 4));
    for (let i = wall.length - 1; i > 0; i--) {
        const j = Math.floor(random() * (i + 1));
        [wall[i], wall[j]] = [wall[j], wall[i]];
    }
    return wall;
}

export function allTiles(player) {
    const tiles = player.hand.slice();
    for (const meld of player.melds) {
        const count = meld.kind === 'pong' ? 3 : 4;
        for (let i = 0; i < count; i++) tiles.push(meld.tile);
    }
    return tiles;
}
