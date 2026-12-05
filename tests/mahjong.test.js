import test from 'node:test';
import assert from 'node:assert/strict';

import { waits, winningHand } from '../src/utils/mahjong/hand.js';
import { allTiles, countsOf } from '../src/utils/mahjong/tiles.js';
import {
    act,
    draw,
    choices,
    discard,
    newRound,
    dealComplete,
    resolveClaims
} from '../src/services/mahjong/round.js';
import { chooseAction, chooseDiscard } from '../src/utils/mahjong/opponent.js';
import { declareMissing, suggestedMissing } from '../src/services/mahjong/opening.js';
import { settle } from '../src/utils/mahjong/settlement.js';

const player = (hand) => ({ hand, melds: [], river: [], passed: false });
const singleWait = [0, 1, 2, 3, 4, 5, 9, 10, 11, 12, 13, 14, 6];

test('胡后九接一翻鸡，冲锋鸡和本鸡按家结差；热炮取消最后一豆', () => {
    const g = newRound({ dealer: 0 });
    g.players = [player([0, 1, 2, 3, 4, 5, 6, 7, 8, 18, 18]), player([]), player([]), player([])];
    const meld = { kind: 'open', tile: 21, from: 2 };
    g.players[0].melds.push(meld);
    g.players[0].river.push({ tile: 16, rush: true, claimed: false });
    g.wall = [26];
    const result = settle(g, [0], null, 18);
    assert.equal(result.chicken, 18);
    assert.deepEqual(result.change, [30, -9, -12, -9]);
    g.voidKong = meld;
    assert.deepEqual(settle(g, [0], null, 18).change, [27, -9, -9, -9]);
});

test('荒庄未缺门者双赔，庄家保留，豆与鸡不另结', () => {
    const g = newRound({ dealer: 2 });
    g.players = [player(singleWait.slice()), player([0, 9, 18]), player([]), player([])];
    const result = settle(g);
    assert.equal(result.nextDealer, 2);
    assert.deepEqual(result.change, [12, -6, -3, -3]);
    assert.ok(result.entries.every((entry) => entry.label === '荒庄查叫'));
});

test('缺门约束含副露，识别清龙七对和开放大对子', () => {
    assert.equal(winningHand(player([0, 0, 0, 0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5])).points, 20);
    assert.equal(
        winningHand({
            ...player([0, 1, 2, 3, 4, 5, 9, 10, 11, 12, 12]),
            melds: [{ kind: 'pong', tile: 18 }]
        }),
        null
    );
    assert.equal(
        winningHand({
            ...player([0, 0, 0, 1, 1, 1, 9, 9, 9, 12, 12]),
            melds: [{ kind: 'open', tile: 10 }]
        }).name,
        '大对子'
    );
    assert.ok(waits(player(singleWait)).some((w) => w.tile === 6));
});

test('两家点胡优先于碰，首胡接庄，积分守恒', () => {
    const game = newRound({ dealer: 0 });
    game.phase = 'turn';
    game.moves = 5;
    game.wall = [1, 2, 3, 4, 5];
    game.players = [
        player([6]),
        player(singleWait.slice()),
        player([6, 6]),
        player(singleWait.slice())
    ];
    assert.ok(discard(game, 0, 6));
    assert.ok(act(game, 2, { kind: 'pong', tile: 6 }));
    assert.equal(resolveClaims(game), false);
    for (const seat of [3, 1]) assert.ok(act(game, seat, { kind: 'win', tile: 6 }));
    assert.ok(resolveClaims(game));
    assert.deepEqual(game.result.winners, [1, 3]);
    assert.equal(game.result.nextDealer, 1);
    assert.equal(
        game.result.change.reduce((a, b) => a + b),
        0
    );
});

test('补杠先留出抢杠窗口，抢中保留原碰；过胡锁到本人下次摸牌', () => {
    const game = newRound({ dealer: 0 });
    game.phase = 'turn';
    game.players = [player([6]), player(singleWait.slice()), player([]), player([])];
    game.players[0].melds = [{ kind: 'pong', tile: 6, from: 3 }];
    game.drawn = 6;
    assert.ok(act(game, 0, { kind: 'added', tile: 6 }));
    assert.ok(act(game, 1, { kind: 'win', tile: 6 }));
    assert.ok(resolveClaims(game));
    assert.equal(game.result.reason, '抢杠胡');
    assert.equal(game.players[0].melds[0].kind, 'pong');
    const next = newRound({ dealer: 0 });
    next.phase = 'claim';
    next.players = game.players;
    next.pending = { tile: 6, rob: false, replies: {} };
    assert.ok(act(next, 1, { kind: 'pass', tile: 6 }));
    assert.ok(next.players[1].passed);
    next.phase = 'draw';
    next.actor = 1;
    draw(next);
    assert.equal(next.players[1].passed, false);
});

test('暗杠、点杠、补杠均从墙尾补牌', () => {
    for (const kind of ['closed', 'open', 'added']) {
        const game = newRound({ dealer: 0 });
        game.phase = 'turn';
        game.wall = [1, 2, 3, 4, 19];
        game.drawn = 6;
        game.players = [player([]), player([]), player([]), player([])];
        const seat = kind === 'open' ? 1 : 0;
        if (kind === 'closed') game.players[0].hand = [6, 6, 6, 6];
        if (kind === 'added') {
            game.players[0].hand = [6];
            game.players[0].melds = [{ kind: 'pong', tile: 6, from: 1 }];
        }
        if (kind === 'open') {
            game.players[0].hand = [6];
            game.players[1].hand = [6, 6, 6];
            discard(game, 0, 6);
        }
        assert.ok(act(game, seat, { kind, tile: 6 }));
        if (game.phase === 'claim') assert.ok(resolveClaims(game));
        assert.equal(game.phase, 'draw');
        draw(game);
        assert.equal(game.drawn, 19);
        assert.equal(game.players[seat].melds[0].kind, kind);
        assert.equal(game.wall[0], 1);
    }
});

test('连续模拟 100 局，108 张实体牌守恒，均能合法结算与续庄', () => {
    let seed = 12345;
    const random = () => {
        seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
        return seed / 4294967296;
    };
    const outcomes = new Set();
    for (let n = 0; n < 100; n++) {
        const g = newRound({ random });
        dealComplete(g);
        assert.equal(g.phase, 'missing');
        g.players.forEach((p, i) => declareMissing(g, i, suggestedMissing(p)));
        let steps = 0;
        while (g.phase !== 'end') {
            assert.ok(++steps < 400);
            const tiles = [...g.wall];
            for (const p of g.players) {
                tiles.push(...allTiles(p), ...p.river.filter((d) => !d.claimed).map((d) => d.tile));
            }
            assert.deepEqual(countsOf(tiles), Array(27).fill(4));
            if (g.phase === 'draw') {
                draw(g);
                continue;
            }
            if (g.phase === 'claim') {
                for (let seat = 0; seat < 4; seat++) {
                    const a = chooseAction(g.players[seat], choices(g, seat));
                    if (a) assert.ok(act(g, seat, a));
                }
                assert.ok(resolveClaims(g));
                continue;
            }
            const seat = g.actor,
                p = g.players[seat],
                action = chooseAction(p, choices(g, seat));
            if (action) assert.ok(act(g, seat, action));
            else assert.ok(discard(g, seat, chooseDiscard(p)));
        }
        outcomes.add(g.result.winners.length ? 'win' : 'exhausted');
        assert.equal(
            g.scores.reduce((a, b) => a + b),
            0
        );
    }
    assert.equal(outcomes.size, 2);
});
