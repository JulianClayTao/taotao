import test from 'node:test';
import assert from 'node:assert/strict';

import { seededRandom } from '../src/utils/games/session.js';
import { createGame } from '../src/services/games/junqi.js';
import { camps, linked, railway } from '../src/utils/games/armyBoard.js';
import { fits, ranks, counts, deploy, armyMoves } from '../src/utils/games/armyRules.js';
import { armyLayout } from '../src/utils/games/armyLayout.js';
import { newRecord } from '../src/utils/games/arcadeRecords.js';
import { ArcadeSession } from '../src/services/games/ArcadeSession.js';

test('布阵军棋 · 双人图与翻棋的道路、铁路线、行营一致', () => {
    const map = armyLayout(false);
    assert.deepEqual(map.camps, camps);
    for (let i = 0; i < 60; i++)
        for (let j = 0; j < 60; j++) {
            assert.equal(map.roads.get(i).has(j), linked(i, j));
            assert.equal(map.rails.get(i).has(j), railway(i, j));
        }
});

test('四国兵站 · 120 个本阵站与九个枢纽，四翼拥有相同的布阵限制和军衔配额', () => {
    const map = armyLayout(true);
    assert.equal(map.roads.size, 129);
    assert.equal(map.hubs.length, 9);
    assert.equal(map.bases.size, 8);
    assert.equal(map.camps.size, 20);
    for (const [at, peers] of map.roads) {
        for (const peer of peers) assert.ok(map.roads.get(peer).has(at));
        for (const peer of map.rails.get(at)) assert.ok(map.rails.get(peer).has(at));
    }
    for (let seed = 1; seed < 40; seed++) {
        const random = seededRandom(seed);
        const board = Array(289).fill(null);
        for (const side of [0, 1, 2, 3]) {
            const slots = map.homes[side];
            deploy(board, map, side, seed % 3, random);
            for (const [i, at] of slots.entries()) {
                const piece = board[at];
                if (map.camps.has(at)) assert.equal(piece, null);
                else {
                    assert.equal(piece.side, side);
                    assert.ok(fits(piece.rank, i));
                }
            }
            for (const [rank, count] of counts.entries()) {
                assert.equal(
                    board.filter((p) => p?.side === side && p.rank === rank).length,
                    count
                );
            }
        }
        assert.equal(board.filter(Boolean).length, 100);
    }
});

test('四国行军 · 直行、弧线直通、工兵自由转弯、占营保护、大本营锁定与友军阻挡', () => {
    const map = armyLayout(true);
    const [south, west, north] = map.homes;
    const board = Array(289).fill(null);
    const from = south[5];
    board[from] = { side: 0, rank: 4 };
    const moves = () => armyMoves(map, board, from);
    assert.ok(moves().includes(west[9]));
    assert.ok(moves().includes(north[9]));
    assert.ok(!moves().includes(map.hubs[4]));
    board[from].rank = 2;
    assert.ok(moves().includes(map.hubs[4]));
    board[from].rank = 4;
    board[south[20]] = { side: 2, rank: 10 };
    assert.ok(!moves().includes(south[20]));
    assert.ok(!moves().includes(south[25]));
    board[south[20]].side = 1;
    assert.ok(moves().includes(south[20]));
    assert.ok(!moves().includes(south[25]));
    board[south[11]] = { side: 1, rank: 2 };
    assert.ok(!moves().includes(south[11]));
    board[south[1]] = { side: 0, rank: 9 };
    assert.deepEqual(armyMoves(map, board, south[1]), []);
});

test('阵型互换仅提供合法选择，暗棋出战前后不泄露对手军衔，明棋和盟友可见', () => {
    for (const variant of ['open', 'dark', 'four']) {
        const game = createGame(seededRandom(123), { variant });
        const map = armyLayout(variant === 'four');
        for (let i = 0; i < 3; i++) {
            game.play(game.actions().find((a) => a.kind === 'preset' && a.style === i));
            const board = game.view().board;
            const own = map.homes[0];
            for (const action of game.actions().filter((a) => a.kind === 'place')) {
                const { source, target } = action;
                assert.ok(own.includes(source) && own.includes(target));
                assert.ok(fits(ranks.indexOf(board[source].label), own.indexOf(target)));
                assert.ok(fits(ranks.indexOf(board[target].label), own.indexOf(source)));
            }
            assert.ok(board.filter((p) => p && p.side !== 0).every((p) => p.hidden));
        }
        const swap = game.actions().find((a) => a.kind === 'place');
        const initial = game.view().board[swap.source];
        game.play(swap);
        assert.deepEqual(game.view().board[swap.target], initial);
        const ready = game.choose(game.actions(), 'hard');
        assert.equal(ready.kind, 'ready');
        game.play(ready);
        const hidden = game.view().board.filter((p) => p?.hidden);
        const total = { open: 0, dark: 25, four: 50 };
        assert.equal(hidden.length, total[variant]);
        for (const p of hidden) {
            assert.equal(p.side % 2, 1);
            assert.equal(p.label, '?');
            assert.equal(p.rank, undefined);
        }
    }
});

test('暗棋、明棋和四国自动对局可结算，布阵、阵亡与换席可按步还原', (t) => {
    t.mock.method(Math, 'random', seededRandom(4932));
    for (const variant of ['dark', 'open', 'four']) {
        const game = new ArcadeSession('junqi', newRecord('junqi', { setup: { variant } }));
        game.play('human', 2);
        game.play('human', 5);
        const formation = game.snapshot;
        game.play('assist');
        game.play('assist');
        while (game.snapshot.turn && !game.snapshot.result) game.play('bot');
        game.undo();
        assert.equal(game.snapshot.preparing, false);
        game.undo();
        assert.deepEqual(game.snapshot, formation);
        game.redo();
        game.redo();
        while (!game.snapshot.result && game.cursor < 1200) {
            game.play(game.snapshot.turn ? 'bot' : 'assist');
        }
        assert.ok(game.snapshot.result);
        const replay = new ArcadeSession('junqi', structuredClone(game.record), true);
        replay.seek(game.cursor);
        assert.deepEqual(replay.snapshot, game.snapshot);
        replay.seek(2);
        assert.deepEqual(replay.snapshot, formation);
    }
});

test('四国铁路 · 工兵的提示和棋谱沿可达车站行军，弧线和拐点均不穿子', () => {
    const map = armyLayout(true);
    const board = Array(289).fill(null);
    const [south, west] = map.homes;
    const from = south[5];
    board[from] = { side: 0, rank: 4 };
    const paths = new Map();
    armyMoves(map, board, from, paths);
    const curved = paths.get(west[9]);
    assert.equal(curved[0], from);
    assert.equal(curved.at(-1), west[9]);
    assert.ok(
        curved.some(
            (point, i) =>
                i &&
                Math.floor(point / 17) !== Math.floor(curved[i - 1] / 17) &&
                point % 17 !== curved[i - 1] % 17
        )
    );
    board[from].rank = 2;
    board[south[10]] = { side: 0, rank: 3 };
    const turns = new Map();
    const goals = armyMoves(map, board, from, turns);
    const middle = map.hubs[4];
    assert.ok(goals.includes(middle));
    const route = turns.get(middle);
    assert.ok(!route.includes(south[10]));
    for (let i = 1; i < route.length; i++) assert.ok(map.rails.get(route[i - 1]).has(route[i]));
    const record = newRecord('junqi', { setup: { variant: 'four' } });
    record.seed = 8;
    record.key = record.startedAt + '-8';
    const game = new ArcadeSession('junqi', record);
    game.play('assist');
    const next = game.options.find((a) => a.route?.length > 3 && !game.snapshot.board[a.target]);
    const saved = game.suggest({ source: next.source, target: next.target });
    assert.deepEqual(saved.route, next.route);
    game.play('human', saved.index);
    assert.deepEqual(game.snapshot.route, next.route);
    const replay = new ArcadeSession('junqi', structuredClone(record), true);
    replay.seek(2);
    assert.deepEqual(replay.snapshot.route, next.route);
});
