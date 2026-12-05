import { suit, SEATS, SUITS } from '../../utils/mahjong/tiles.js';

export function suggestedExchange(player) {
    const groups = [[], [], []];
    for (const tile of player.hand) groups[suit(tile)].push(tile);
    const choices = groups.filter((group) => group.length >= 3);
    choices.sort((a, b) => a.length - b.length);
    return choices[0].slice(0, 3);
}

// 旧遵义牌局可能已有副露，补定缺时优先保留已经固定的花色。
export function missingSuits(player) {
    const suits = [0, 1, 2];
    const available = suits.filter((s) => !player.melds.some((m) => suit(m.tile) === s));
    return available.length ? available : suits;
}

export function startTurn(game) {
    game.phase = 'turn';
    if (game.mode === 'zunyi' && game.players.some((p) => p.missing == null))
        game.phase = 'missing';
}

export function suggestedMissing(player) {
    const totals = [0, 0, 0];
    for (const tile of player.hand) totals[suit(tile)]++;
    return missingSuits(player).sort((a, b) => totals[a] - totals[b])[0];
}

// 四份选择全部提交后同时移交，电脑不能根据收到的牌改变送牌。
export function exchange(game, seat, tiles) {
    if (
        game.phase !== 'exchange' ||
        game.offers[seat] ||
        !Array.isArray(tiles) ||
        tiles.length !== 3
    )
        return false;
    if (!tiles.every((t) => suit(t) === suit(tiles[0]))) return false;
    const hand = game.players[seat].hand.slice();
    for (const tile of tiles) {
        const i = hand.indexOf(tile);
        if (i < 0) return false;
        hand.splice(i, 1);
    }
    game.offers[seat] = [...tiles];
    if (!game.offers.every(Boolean)) return true;
    for (const [i, p] of game.players.entries()) {
        for (const t of game.offers[i]) p.hand.splice(p.hand.indexOf(t), 1);
        const received = game.offers[(i + 4 - game.exchangeStep) % 4];
        if (i === game.dealer && !p.hand.includes(game.drawn)) game.drawn = received.at(-1);
        p.hand.push(...received);
        p.hand.sort((a, b) => a - b);
    }
    const dealerHand = game.players[game.dealer].hand;
    dealerHand.splice(dealerHand.indexOf(game.drawn), 1);
    dealerHand.push(game.drawn);
    game.phase = 'missing';
    game.log.push('换三张完成，各家定缺。');
    return true;
}

export function declareMissing(game, seat, missing) {
    const player = game.players[seat];
    if (
        game.phase !== 'missing' ||
        player.missing != null ||
        !missingSuits(player).includes(missing)
    )
        return false;
    player.missing = missing;
    if (game.players.every((p) => p.missing != null)) {
        game.phase = 'turn';
        game.log.push(...game.players.map((p, i) => SEATS[i] + '定缺' + SUITS[p.missing]));
    }
    return true;
}
