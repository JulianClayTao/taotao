import { waits, winningHand } from './hand.js';
import { suit } from './tiles.js';

// 只记录开杠或胡牌当时仍在场的付款人，血战中已胡的席位不再参与后续收付。
export function recordKong(game, seat, meld) {
    if (!['sichuan', 'guangdong'].includes(game.mode)) return;
    let points = meld.kind === 'closed' ? 2 : 1;
    if (meld.kind === 'open') points = game.mode === 'sichuan' ? 2 : 3;
    const label = { closed: '暗杠', added: '补杠', open: '明杠' }[meld.kind];
    for (const [from, player] of game.players.entries()) {
        if (from === seat || player.won || (meld.kind === 'open' && from !== meld.from)) continue;
        game.kongEntries.push({ from, to: seat, points, label });
    }
}

export function recordWin(game, seats, source, tile, reason) {
    for (const seat of seats) {
        const shape = winningHand(game.players[seat], source === null ? null : tile);
        let points = shape.points;
        if (['杠上花', '抢杠胡', '杠上炮'].includes(reason)) points *= 2;
        if (game.mode === 'sichuan') points = Math.min(16, points);
        const name = [reason || (source === null ? '自摸' : '点胡'), shape.name].join(' · ');
        const payers = game.players.flatMap((p, i) => (i !== seat && !p.won ? [i] : []));
        game.wins.push({
            seat,
            tile,
            source,
            name,
            points,
            payers: source === null ? payers : [source]
        });
        game.players[seat].won = true;
    }
}

export function regionalResult(game, exhausted) {
    const winners = game.wins.map((w) => w.seat);
    const entries = [];
    if (winners.length || game.mode === 'sichuan') entries.push(...game.kongEntries);
    for (const win of game.wins) {
        for (const from of win.payers)
            entries.push({ from, to: win.seat, points: win.points, label: win.name });
    }
    if (game.mode === 'sichuan' && exhausted) {
        const ready = game.players.map((p) => (p.won ? [] : waits(p)));
        const pigs = game.players.map((p) => !p.won && p.hand.some((t) => suit(t) === p.missing));
        for (const [from, p] of game.players.entries()) {
            if (p.won || ready[from].length) continue;
            for (const fee of game.kongEntries.filter((e) => e.to === from))
                entries.push({ from, to: fee.from, points: fee.points, label: '退杠分' });
            for (const [to, other] of game.players.entries()) {
                if (other.won || pigs[to] || from === to) continue;
                if (pigs[from]) entries.push({ from, to, points: 16, label: '查花猪' });
                else if (ready[to].length)
                    entries.push({
                        from,
                        to,
                        points: Math.max(...ready[to].map((w) => w.points)),
                        label: '查大叫'
                    });
            }
        }
    }
    const change = [0, 0, 0, 0];
    for (const { from, to, points } of entries) {
        change[from] -= points;
        change[to] += points;
    }
    const last = game.wins.at(-1);
    let title = '荒庄';
    if (game.mode === 'sichuan') title = exhausted ? '牌墙摸完 · 血战结算' : '三家已胡 · 血战结算';
    return {
        title: winners.length && game.mode !== 'sichuan' ? '' : title,
        winners,
        entries,
        hands: game.wins,
        change,
        indicator: null,
        chicken: null,
        source: last?.source ?? null,
        tile: last?.tile ?? null,
        nextDealer: winners[0] ?? game.dealer
    };
}
