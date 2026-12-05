import test from 'node:test';
import assert from 'node:assert/strict';

import { winningHand } from '../src/utils/mahjong/hand.js';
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
import {
    discardHint,
    chooseAction,
    chooseDiscard,
    visibleCounts
} from '../src/utils/mahjong/opponent.js';
import {
    exchange,
    declareMissing,
    suggestedMissing,
    suggestedExchange
} from '../src/services/mahjong/opening.js';

function table(mode, hands) {
    const game = newRound({ mode, dealer: 0 });
    game.phase = 'turn';
    game.players.forEach((p, i) => {
        p.hand = hands[i] ?? [];
    });
    game.moves = 3;
    return game;
}

const waiting = [0, 1, 2, 3, 4, 5, 9, 10, 11, 12, 13, 14, 6];

test('遵义和四川定缺贯穿手选、托管、碰杠胡及再摸回缺门', () => {
    for (const mode of ['zunyi', 'sichuan']) {
        const g = table(mode, [[...waiting, 18], [18, 18, 18], [], []]);
        g.phase = 'missing';
        g.players.forEach((p, i) => assert.ok(declareMissing(g, i, 2)));
        const p = g.players[0];
        assert.equal(discard(g, 0, 6), false);
        for (const level of ['easy', 'medium', 'hard']) assert.equal(chooseDiscard(p, level), 18);
        assert.deepEqual([...discardHint(p, visibleCounts(g.players, 0)).previews.keys()], [18]);
        assert.ok(discard(g, 0, 18));
        assert.deepEqual(choices(g, 1), []);
        g.actor = 0;
        g.phase = 'draw';
        g.wall = [19, 8, 9, 10, 11];
        draw(g);
        assert.equal(discard(g, 0, 6), false);
        assert.ok(discard(g, 0, 19));
        g.actor = 0;
        g.phase = 'draw';
        draw(g);
        assert.ok(discard(g, 0, 6));
        assert.equal(
            winningHand({ ...p, hand: [0, 1, 2, 3, 4, 5, 18, 19, 20, 21, 22, 23, 24, 24] }),
            null
        );
    }
});

test('逐张预览包含零张听口，遵义四川排除缺门，贵阳平胡显示接炮条件', () => {
    for (const mode of ['zunyi', 'guiyang', 'sichuan', 'guangdong']) {
        const g = table(mode, [[...waiting, 6]]);
        const p = g.players[0];
        if (mode === 'zunyi' || mode === 'sichuan') p.missing = 2;
        g.players[1].river = [
            { tile: 6, claimed: false },
            { tile: 6, claimed: false }
        ];
        const before = p.hand.slice();
        const { previews } = discardHint(p, visibleCounts(g.players, 0));
        const outs = previews.get(6);
        const six = outs.find((w) => w.tile === 6);
        assert.equal(six.remaining, 0);
        assert.equal(six.needsBean, mode === 'guiyang');
        assert.ok(outs.some((w) => w.remaining > 0));
        assert.equal(previews.size, new Set(p.hand).size);
        assert.deepEqual(p.hand, before);
    }
});

test('贵阳可留三门，有豆才可接平胡，抢补杠除外', () => {
    const g = table('guiyang', [[6], waiting]);
    assert.ok(
        winningHand({ ...g.players[0], hand: [0, 1, 2, 9, 10, 11, 18, 19, 20, 3, 4, 5, 6, 6] })
    );
    assert.ok(discard(g, 0, 6));
    assert.ok(!choices(g, 1).some((a) => a.kind === 'win'));
    g.pending.rob = true;
    assert.ok(choices(g, 1).some((a) => a.kind === 'win'));
    g.pending.rob = false;
    g.players[1].hand = waiting.slice(3);
    g.players[1].melds.push({ kind: 'closed', tile: 19, from: 1 });
    assert.ok(act(g, 1, { kind: 'win', tile: 6 }));
    assert.ok(resolveClaims(g));
    assert.equal(g.result.hands[0].points, 1);
});

test('广东三路吃牌由下家选择，碰优先，字牌不能吃或凑顺', () => {
    for (const pong of [false, true]) {
        const g = table('guangdong', [[3], [1, 2, 4, 5], [3, 3], [1, 2]]);
        discard(g, 0, 3);
        assert.deepEqual(
            choices(g, 1)
                .filter((o) => o.kind === 'chow')
                .map((o) => o.start),
            [1, 2, 3]
        );
        assert.deepEqual(choices(g, 3), []);
        assert.equal(act(g, 1, { kind: 'chow', tile: 3, start: 0 }), false);
        assert.ok(act(g, 1, { kind: 'chow', tile: 3, start: 2 }));
        assert.ok(act(g, 2, { kind: pong ? 'pong' : 'pass', tile: 3 }));
        assert.ok(resolveClaims(g));
        assert.equal(g.actor, pong ? 2 : 1);
        if (!pong)
            assert.deepEqual(
                allTiles(g.players[1]).sort((a, b) => a - b),
                [1, 2, 3, 4, 5]
            );
    }
    const g = table('guangdong', [[28], [27, 29]]);
    discard(g, 0, 28);
    assert.deepEqual(choices(g, 1), []);
    assert.equal(
        winningHand({ ...g.players[0], hand: [0, 1, 2, 3, 4, 5, 9, 10, 11, 27, 28, 29, 33, 33] }),
        null
    );
    assert.equal(
        winningHand({
            ...g.players[0],
            hand: [0, 8, 9, 17, 18, 26, 27, 28, 29, 30, 31, 32, 33, 33]
        }).name,
        '十三幺'
    );
});

test('同一副牌可拆顺也可拆刻时取较高番型，抢杠和杠上花按桌规结算', () => {
    const hand = [0, 0, 0, 1, 1, 1, 2, 2, 2, 3, 3, 3, 4, 4];
    for (const [mode, points] of [
        ['sichuan', 8],
        ['guiyang', 15],
        ['guangdong', 4]
    ]) {
        const g = table(mode, [hand.slice()]);
        assert.equal(winningHand(g.players[0]).points, points);
    }
    for (const [mode, points] of [
        ['guiyang', 3],
        ['guangdong', 2]
    ]) {
        const g = table(mode, [[6], waiting.slice()]);
        g.players[0].melds.push({ kind: 'pong', tile: 6, from: 2 });
        g.drawn = 6;
        assert.ok(act(g, 0, { kind: 'added', tile: 6 }));
        assert.ok(act(g, 1, { kind: 'win', tile: 6 }));
        assert.ok(resolveClaims(g));
        assert.equal(g.result.hands[0].points, points);
        assert.deepEqual(g.kongEntries, []);
        const self = table(mode, [[...waiting, 6]]);
        self.drawn = 6;
        self.replacement = true;
        assert.ok(act(self, 0, { kind: 'win', tile: 6 }));
        assert.equal(self.result.hands[0].points, mode === 'guangdong' ? 2 : 3);
    }
});

test('血战同时胡牌后的顺位、跳过胡家和自摸付款范围', () => {
    const g = table('sichuan', [[6], waiting.slice(), waiting.slice(), waiting.slice()]);
    g.players.forEach((p) => {
        p.missing = 2;
    });
    discard(g, 0, 6);
    for (const seat of [1, 2]) act(g, seat, { kind: 'win', tile: 6 });
    act(g, 3, { kind: 'pass', tile: 6 });
    resolveClaims(g);
    assert.equal(g.actor, 3);
    assert.deepEqual(g.wonTiles, [6]);
    assert.equal(g.phase, 'draw');
    g.wall = [6];
    draw(g);
    assert.ok(act(g, 3, { kind: 'win', tile: 6 }));
    assert.equal(g.phase, 'end');
    assert.deepEqual(g.result.change, [-3, 1, 1, 1]);
    assert.deepEqual(g.result.winners, [1, 2, 3]);
});

test('四川开局校验换三张、定缺及三个难度的强制缺门弃牌', () => {
    const g = newRound({ mode: 'sichuan' });
    dealComplete(g);
    assert.equal(exchange(g, 0, [0, 9, 18]), false);
    const hands = g.players.map((p) => [...p.hand]);
    g.players.forEach((p, i) => assert.ok(exchange(g, i, suggestedExchange(p))));
    for (const [i, p] of g.players.entries()) {
        const remaining = [...hands[i]];
        for (const t of g.offers[i]) remaining.splice(remaining.indexOf(t), 1);
        remaining.push(...g.offers[(i + 4 - g.exchangeStep) % 4]);
        assert.deepEqual(
            remaining.sort((a, b) => a - b),
            [...p.hand].sort((a, b) => a - b)
        );
    }
    assert.equal(declareMissing(g, 0, 8), false);
    g.players.forEach((p, i) => assert.ok(declareMissing(g, i, 2)));
    const p = g.players[g.actor];
    p.hand = [0, 1, 2, 9, 10, 11, 18];
    for (const level of ['easy', 'medium', 'hard']) assert.equal(chooseDiscard(p, level), 18);
    assert.equal(discardHint(p, visibleCounts(g.players, g.actor)).tile, 18);
    assert.equal(discard(g, g.actor, 0), false);
});

test('血战牌尽查花猪、查叫及退杠分，广东荒庄不收杠分', () => {
    for (const mode of ['sichuan', 'guangdong']) {
        const g = table(mode, [[18], waiting, [], []]);
        g.players.forEach((p) => {
            p.missing = 2;
        });
        g.kongEntries.push({ from: 1, to: 2, points: 2, label: '暗杠' });
        g.phase = 'draw';
        g.wall = [];
        draw(g);
        assert.deepEqual(g.result.change, mode === 'sichuan' ? [-48, 18, 15, 15] : [0, 0, 0, 0]);
    }
});

test('三种新桌各连续模拟 45 局，检查实体牌、合法响应、零和结算', () => {
    let seed = 3421;
    const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
    for (const mode of ['guiyang', 'sichuan', 'guangdong']) {
        for (let i = 0; i < 45; i++) {
            const g = newRound({ mode, random });
            dealComplete(g);
            if (mode === 'sichuan') {
                g.players.forEach((p, s) => exchange(g, s, suggestedExchange(p)));
                g.players.forEach((p, s) => declareMissing(g, s, suggestedMissing(p)));
            }
            let steps = 0;
            while (g.phase !== 'end') {
                assert.ok(++steps < 500);
                const tiles = [...g.wall, ...g.wonTiles];
                for (const p of g.players)
                    tiles.push(
                        ...allTiles(p),
                        ...p.river.filter((d) => !d.claimed).map((d) => d.tile)
                    );
                assert.deepEqual(countsOf(tiles), Array(mode === 'guangdong' ? 34 : 27).fill(4));
                if (g.phase === 'draw') {
                    draw(g);
                    continue;
                }
                const seats = g.phase === 'claim' ? [0, 1, 2, 3] : [g.actor];
                for (const s of seats) {
                    const p = g.players[s];
                    const level = i < 3 ? 'hard' : 'medium';
                    const visible = visibleCounts(g.players, s, g.wonTiles);
                    const a = chooseAction(p, choices(g, s), level, visible);
                    if (a) assert.ok(act(g, s, a));
                    else if (g.phase === 'turn')
                        assert.ok(discard(g, s, chooseDiscard(p, level, visible)));
                }
                if (seats.length === 4) assert.ok(resolveClaims(g));
            }
            assert.equal(
                g.result.change.reduce((a, b) => a + b, 0),
                0
            );
            assert.equal(new Set(g.result.winners).size, g.result.winners.length);
        }
    }
});
