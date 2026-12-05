import { startTurn } from './opening.js';
import { winningHand, canWinDiscard } from '../../utils/mahjong/hand.js';
import { RULES } from '../../config/mahjongRules.js';
import {
    suit,
    SEATS,
    CHICKEN,
    countsOf,
    makeWall,
    tileName,
    WALL_SIDES,
    discardsFor,
    HONOR_SIDES,
    BLACK_CHICKEN
} from '../../utils/mahjong/tiles.js';
import { settle } from '../../utils/mahjong/settlement.js';
import { recordWin, recordKong, regionalResult } from '../../utils/mahjong/regionalScore.js';

function announce(game, kind, seat, text, tile = null) {
    game.event = { id: game.event.id + 1, kind, seat, text, tile };
    game.log.push(text);
}

export function newRound({
    dealer,
    mode = 'zunyi',
    scores = [0, 0, 0, 0],
    number = 1,
    blackChicken = true,
    random = Math.random
} = {}) {
    dealer ??= Math.floor(random() * 4);
    const dice = [1 + Math.floor(random() * 6), 1 + Math.floor(random() * 6)];
    if (!Object.hasOwn(RULES, mode)) throw new Error('未知麻将玩法');
    const sides = mode === 'guangdong' ? HONOR_SIDES : WALL_SIDES;
    const wall = makeWall(
        random,
        sides.reduce((a, b) => a + b)
    );
    const side = (dealer + dice[0] + dice[1] - 1) % 4;
    const sideStart = sides.slice(0, side).reduce((total, size) => total + size, 0);
    const cut = (sideStart + Math.min(...dice) * 2) % wall.length;
    wall.push(...wall.splice(0, cut));
    const players = SEATS.map(() => ({
        mode,
        hand: [],
        melds: [],
        river: [],
        passed: false,
        missing: null,
        won: false
    }));
    for (const amount of [4, 4, 4, 1]) {
        for (let i = 0; i < 4; i++) players[(dealer + i) % 4].hand.push(...wall.splice(0, amount));
    }
    for (const player of players) player.hand.sort((a, b) => a - b);
    const drawn = wall.shift();
    players[dealer].hand.push(drawn);
    const game = {
        dealer,
        scores: scores.slice(),
        number,
        mode,
        blackChicken: RULES[mode].chicken && blackChicken,
        wins: [],
        kongEntries: [],
        wonTiles: [],
        offers: Array(4).fill(null),
        exchangeStep: mode === 'sichuan' ? 1 + Math.floor(random() * 3) : 0,
        dice,
        cut,
        draws: 53,
        wall,
        players,
        actor: dealer,
        drawn,
        phase: 'deal',
        replacement: false,
        lastKong: null,
        voidKong: null,
        pending: null,
        result: null,
        log: [],
        moves: 0,
        event: { id: 0 }
    };
    announce(game, 'deal', dealer, SEATS[dealer] + '坐庄，掷出 ' + dice.join('、'));
    return game;
}

function remove(hand, tile, count) {
    for (let i = 0; i < count; i++) hand.splice(hand.indexOf(tile), 1);
}

function finish(game, winners, source, tile, reason) {
    if (game.mode === 'sichuan' || game.mode === 'guangdong') {
        if (winners.length) {
            recordWin(game, winners, source, tile, reason);
            if (source !== null) game.wonTiles.push(tile);
        }
        if (game.mode === 'sichuan' && winners.length && game.wins.length < 3) {
            game.actor = nextSeat(game, winners.at(-1));
            game.phase = 'draw';
            game.replacement = false;
            game.lastKong = null;
            game.drawn = null;
            announce(
                game,
                'win',
                winners[0],
                winners.map((i) => SEATS[i]).join('、') +
                    (source === null ? '自摸' : '胡牌') +
                    ' · ' +
                    tileName(tile) +
                    '，血战继续',
                tile
            );
            return;
        }
        game.result = regionalResult(game, !winners.length);
    } else game.result = settle(game, winners, source, tile, reason);
    game.scores = game.scores.map((score, i) => score + game.result.change[i]);
    game.phase = 'end';
    const seat = winners[0];
    let text = game.result.title || '荒庄 · 查叫';
    if (winners.length) {
        const name = winners.map((i) => SEATS[i]).join('、');
        text = name + (source === null ? '自摸' : '胡牌') + ' · ' + tileName(tile);
    }
    announce(game, winners.length ? 'win' : 'drawEnd', seat ?? game.dealer, text, tile);
}

function nextSeat(game, source) {
    let seat = (source + 1) % 4;
    while (game.players[seat].won) seat = (seat + 1) % 4;
    return seat;
}

export function mustWin(game) {
    return game.mode === 'zunyi' && game.wall.length < 4;
}

export function dealComplete(game) {
    if (game.phase !== 'deal') return;
    if (game.mode === 'sichuan') game.phase = 'exchange';
    else startTurn(game);
}

export function draw(game) {
    if (game.phase !== 'draw') return;
    if (!game.wall.length) {
        finish(game, [], null, null, '');
        return;
    }
    const player = game.players[game.actor];
    let tile;
    if (game.replacement) tile = game.wall.pop();
    else {
        tile = game.wall.shift();
        game.draws++;
    }
    player.passed = false;
    player.hand.sort((a, b) => a - b);
    player.hand.push(tile);
    game.drawn = tile;
    startTurn(game);
    announce(
        game,
        'draw',
        game.actor,
        SEATS[game.actor] + (game.replacement ? '杠后补牌' : '摸牌')
    );
}

export function choices(game, seat) {
    const player = game.players[seat];
    const options = [];
    if (player.won) return options;
    if (game.phase === 'turn' && game.actor === seat) {
        if (game.drawn !== null && winningHand(player)) {
            options.push({ kind: 'win', tile: game.drawn });
            if (mustWin(game)) return options;
        }
        if (game.wall.length && game.drawn !== null) {
            const counts = countsOf(player.hand);
            for (const [tile, n] of counts.entries())
                if (n === 4 && suit(tile) !== player.missing)
                    options.push({ kind: 'closed', tile });
            for (const meld of player.melds) {
                if (meld.kind === 'pong' && suit(meld.tile) !== player.missing && counts[meld.tile])
                    options.push({ kind: 'added', tile: meld.tile });
            }
        }
        return options;
    }
    if (game.phase !== 'claim' || seat === game.actor || Object.hasOwn(game.pending.replies, seat))
        return options;
    const { tile, rob } = game.pending;
    if (suit(tile) === player.missing) return options;
    const shape = !player.passed && winningHand(player, tile);
    if (shape && (rob || canWinDiscard(player, shape))) {
        options.push({ kind: 'win', tile });
        if (mustWin(game)) return options;
    }
    if (!rob) {
        const n = player.hand.filter((value) => value === tile).length;
        if (game.wall.length && n === 3) options.push({ kind: 'open', tile });
        if (n >= 2 && game.wall.length) options.push({ kind: 'pong', tile });
        if (
            game.mode === 'guangdong' &&
            seat === (game.actor + 1) % 4 &&
            tile < 27 &&
            game.wall.length
        ) {
            for (let start = tile - 2; start <= tile; start++) {
                if (start < 0 || suit(start) !== suit(tile) || suit(start + 2) !== suit(tile))
                    continue;
                const sequence = [start, start + 1, start + 2];
                if (sequence.every((v) => v === tile || player.hand.includes(v)))
                    options.push({ kind: 'chow', tile, start });
            }
        }
    }
    if (options.length) options.push({ kind: 'pass', tile });
    return options;
}

export function discard(game, seat, tile) {
    if (game.phase !== 'turn' || game.actor !== seat) return false;
    const player = game.players[seat];
    if (!discardsFor(player).includes(tile)) return false;
    if (mustWin(game) && game.drawn !== null && winningHand(player)) return false;
    remove(player.hand, tile, 1);
    player.hand.sort((a, b) => a - b);
    const fixed =
        RULES[game.mode].chicken &&
        (tile === CHICKEN || (game.blackChicken && tile === BLACK_CHICKEN));
    const first = fixed && !game.players.some((p) => p.river.some((d) => d.tile === tile));
    player.river.push({ tile, rush: first, claimed: false });
    game.moves++;
    game.drawn = null;
    game.phase = 'claim';
    game.pending = { tile, rob: false, replies: {} };
    announce(game, 'discard', seat, SEATS[seat] + '打出' + tileName(tile), tile);
    return true;
}

function kong(game, seat, meld) {
    game.actor = seat;
    game.lastKong = meld;
    game.replacement = true;
    game.drawn = null;
    game.phase = 'draw';
    recordKong(game, seat, meld);
    const label = RULES[game.mode].chicken
        ? { open: '点豆', closed: '闷豆', added: '转弯豆' }[meld.kind]
        : { open: '明杠', closed: '暗杠', added: '补杠' }[meld.kind];
    const face = meld.kind === 'closed' && seat !== 0 ? '' : ' ' + tileName(meld.tile);
    announce(game, 'kong', seat, SEATS[seat] + ' · ' + label + face, meld.tile);
}

export function act(game, seat, action) {
    const options = choices(game, seat);
    if (
        !action ||
        !options.some(
            (o) => o.kind === action.kind && o.tile === action.tile && o.start === action.start
        )
    )
        return false;
    const { kind, tile } = action;
    const player = game.players[seat];
    if (game.phase === 'claim') {
        if (Object.hasOwn(game.pending.replies, seat)) return false;
        if (kind !== 'win' && options.some((o) => o.kind === 'win')) player.passed = true;
        game.pending.replies[seat] = kind;
        if (kind === 'chow') game.pending.start = action.start;
        return true;
    }
    if (kind === 'win') {
        let reason = '';
        if (game.replacement) reason = '杠上花';
        else if (game.mode === 'zunyi' && !game.moves && seat === game.dealer) reason = '天胡';
        finish(game, [seat], null, tile, reason);
    } else if (kind === 'added') {
        game.pending = { tile, rob: true, replies: {} };
        game.phase = 'claim';
        announce(game, 'offer', seat, SEATS[seat] + '申请补杠', tile);
    } else if (kind === 'closed') {
        remove(player.hand, tile, 4);
        const meld = { kind, tile, from: seat };
        player.melds.push(meld);
        kong(game, seat, meld);
    }
    return true;
}

// 全部响应收齐后统一裁决，避免先点击的碰或杠抢过另一家的胡牌。
export function resolveClaims(game) {
    if (game.phase !== 'claim') return false;
    const source = game.actor;
    const { tile, rob, start, replies } = game.pending;
    const order = [1, 2, 3].map((n) => (source + n) % 4);
    if (order.some((seat) => !Object.hasOwn(replies, seat) && choices(game, seat).length))
        return false;
    const winners = order.filter((seat) => replies[seat] === 'win');
    const player = game.players[source];
    game.pending = null;
    if (winners.length) {
        let reason = '';
        if (rob) {
            remove(player.hand, tile, 1);
            reason = '抢杠胡';
        } else {
            player.river.at(-1).claimed = true;
            if (game.replacement) game.voidKong = game.lastKong;
            if (game.mode === 'zunyi' && game.moves === 1) reason = '地胡';
            if (game.replacement && ['guiyang', 'sichuan'].includes(game.mode)) reason = '杠上炮';
        }
        finish(game, winners, source, tile, reason);
        return true;
    }
    if (rob) {
        const meld = player.melds.find((m) => m.kind === 'pong' && m.tile === tile);
        remove(player.hand, tile, 1);
        meld.kind = 'added';
        kong(game, source, meld);
        return true;
    }
    game.replacement = false;
    game.lastKong = null;
    const seat =
        order.find((i) => replies[i] === 'pong' || replies[i] === 'open') ??
        order.find((i) => replies[i] === 'chow');
    if (seat === undefined) {
        game.actor = nextSeat(game, source);
        game.phase = 'draw';
        return true;
    }
    const claimant = game.players[seat];
    const kind = replies[seat];
    const meld = { kind, tile, from: source };
    if (kind === 'chow') {
        meld.start = start;
        for (const value of [start, start + 1, start + 2])
            if (value !== tile) remove(claimant.hand, value, 1);
    } else remove(claimant.hand, tile, kind === 'open' ? 3 : 2);
    claimant.melds.push(meld);
    player.river.at(-1).claimed = true;
    game.actor = seat;
    if (kind === 'open') kong(game, seat, meld);
    else {
        startTurn(game);
        announce(
            game,
            kind,
            seat,
            SEATS[seat] + (kind === 'chow' ? '吃' : '碰') + tileName(tile),
            tile
        );
    }
    return true;
}
