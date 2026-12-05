import { waits, winningHand } from './hand.js';
import { suit, CHICKEN, allTiles, BLACK_CHICKEN } from './tiles.js';

export function settle(game, winners = [], source = null, tile = null, reason = '') {
    const { players, dealer, wall } = game;
    const entries = [];
    const change = [0, 0, 0, 0];
    const transfer = (from, to, points, label) => {
        if (!points) return;
        entries.push({ from, to, points, label });
        change[from] -= points;
        change[to] += points;
    };
    const hands = [];
    let indicator = null;
    let chicken = null;
    if (winners.length) {
        for (const seat of winners) {
            const extra = source === null ? null : tile;
            const shape = winningHand(players[seat], extra);
            let points = shape.points;
            if (game.mode === 'guiyang') {
                if (source === null) points++;
                if (reason === '杠上花') points++;
                if (reason === '杠上炮') points *= 2;
                if (reason === '抢杠胡') points *= 3;
            } else if (reason) points = Math.max(10, points);
            hands.push({ seat, name: [reason, shape.name].filter(Boolean).join(' · '), points });
            for (let i = 0; i < 4; i++) {
                if (i === seat || (source !== null && i !== source)) continue;
                transfer(i, seat, points, hands.at(-1).name);
            }
        }
        for (const [seat, player] of players.entries()) {
            for (const meld of player.melds) {
                if (meld.kind === 'pong' || meld === game.voidKong) continue;
                for (let i = 0; i < 4; i++) {
                    if (i === seat || (meld.kind === 'open' && i !== meld.from)) continue;
                    transfer(
                        i,
                        seat,
                        3,
                        { open: '点豆', closed: '闷豆', added: '转弯豆' }[meld.kind]
                    );
                }
            }
        }
        if (wall.length) {
            indicator = wall[0];
            chicken = suit(indicator) * 9 + (((indicator % 9) + 1) % 9);
        }
        const fixed = [CHICKEN];
        if (game.blackChicken) fixed.push(BLACK_CHICKEN);
        const values = players.map((player, seat) => {
            const owns = allTiles(player);
            // 点炮牌仅归顺位第一位胡家捉鸡，一张实体牌只计一次。
            if (seat === winners[0] && source !== null) owns.push(tile);
            let points = 0;
            for (const value of owns) {
                if (fixed.includes(value)) points++;
                if (value === chicken) points++;
            }
            for (const discard of player.river) {
                if (!discard.claimed && fixed.includes(discard.tile)) {
                    points += discard.rush ? 2 : 1;
                }
            }
            if (!winners.includes(seat) && !waits(player).length) return 0;
            return points;
        });
        for (let a = 0; a < 4; a++) {
            for (let b = a + 1; b < 4; b++) {
                const diff = values[a] - values[b];
                if (diff > 0) transfer(b, a, diff, '鸡分');
                if (diff < 0) transfer(a, b, -diff, '鸡分');
            }
        }
    } else {
        const ready = players.map(waits);
        for (const [seat, choices] of ready.entries()) {
            if (!choices.length) continue;
            const points = Math.max(...choices.map((choice) => choice.points));
            hands.push({ seat, name: '听牌', points });
            for (const [i, other] of ready.entries()) {
                if (other.length) continue;
                const suits = new Set(allTiles(players[i]).map(suit));
                const notCleared = suits.size === 3 || suits.has(players[i].missing);
                transfer(
                    i,
                    seat,
                    points * (notCleared && game.mode !== 'guiyang' ? 2 : 1),
                    '荒庄查叫'
                );
            }
        }
    }
    return {
        winners,
        source,
        tile,
        reason,
        indicator,
        chicken,
        hands,
        entries,
        change,
        nextDealer: winners[0] ?? dealer
    };
}
