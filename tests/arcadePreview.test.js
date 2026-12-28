import test from 'node:test';
import assert from 'node:assert/strict';

import { goPuzzles } from '../src/config/goPuzzles.js';
import { createGame as go } from '../src/services/games/go.js';
import { gameRegistry } from '../src/config/gameRegistry.js';
import { findDecision, reviewScenes, replayMoments } from '../src/utils/games/matchReview.js';
import { createChessMatch } from '../src/services/games/chessMatch.js';
import { newRecord, readLibrary, saveLibrary } from '../src/utils/games/arcadeRecords.js';
import { ArcadeSession } from '../src/services/games/ArcadeSession.js';

test('关键时刻 · 覆盖开局和中盘，试走跳到本人行动之前，不能读取悔棋后的分支', () => {
    const steps = Array.from({ length: 101 }, (_, i) => ({ by: i % 2 ? 'bot' : 'human' }));
    for (const i of [1, 5, 51, 81]) steps[i].moment = '技能';
    for (const i of [3, 7, 49]) steps[i].moment = '破军';
    for (const i of [8, 62, 75]) steps[i].moment = '调粮';
    steps[98].by = 'assist';
    steps[99].moment = '阵亡';
    steps[100].moment = '救援';
    const record = { id: 'kingdoms', steps, cursor: 100 };
    const scenes = reviewScenes(record);
    assert.equal(scenes.length, 4);
    assert.equal(scenes[0].cursor, 2);
    assert.ok(scenes.some((s) => s.cursor >= 40 && s.cursor <= 60));
    assert.deepEqual(scenes.at(-1), { cursor: 100, moment: '阵亡', origin: 98 });
    assert.equal(replayMoments(record).at(-1).moment, '阵亡');
    assert.equal(findDecision(record, 99, -1), 98);
    assert.equal(findDecision(record, 99, 1), -1);
    assert.equal(findDecision(record, 0, 0), -1);
    const bots = { id: 'werewolf', steps: [{ by: 'bot' }], cursor: 1 };
    assert.deepEqual(reviewScenes(bots), [{ cursor: 1, moment: '终局', origin: -1 }]);
});

function session(id, setup, seed = 4172) {
    const record = newRecord(id, { setup });
    record.seed = seed;
    record.key = record.startedAt + '-' + seed;
    return new ArcadeSession(id, record);
}

test('每种赛制的行动预览只读，不能在回放或电脑回合试探行动', () => {
    for (const { id, modes } of Object.values(gameRegistry)) {
        for (const { id: variant } of modes) {
            const live = session(id, { variant });
            while (live.snapshot.turn && !live.snapshot.result && live.cursor < 60) {
                assert.equal(live.preview(0), null);
                live.play('bot', null, 'easy');
            }
            assert.ok(!live.snapshot.result && live.snapshot.turn === 0, id + variant);
            const frame = structuredClone(live.frame());
            const original = structuredClone(live.engine.view());
            for (const invalid of [-1, 0.5, '0', live.options.length]) {
                assert.equal(live.preview(invalid), null);
            }
            const replay = new ArcadeSession(id, live.record, true, { origin: live.cursor });
            assert.equal(replay.preview(0), null);
            for (const index of new Set([0, live.options.length - 1])) {
                const action = live.preview(index);
                assert.ok(action.reason, id + variant);
                assert.equal(action.index, index);
                assert.equal(action.label, frame.options[index].label);
                assert.deepEqual(live.engine.view(), original);
                assert.deepEqual(live.frame(), frame);
            }
        }
    }
});

test('预览不拆开暗棋、揭棋或未公开的对方军策', () => {
    for (const [id, variant] of [
        ['junqi', 'flip'],
        ['xiangqi', 'covered']
    ]) {
        const first = session(id, { variant }, 1);
        const second = session(id, { variant }, 2);
        assert.deepEqual(
            first.options.map((_, i) => first.preview(i)),
            second.options.map((_, i) => second.preview(i))
        );
    }
    const duel = session('kingdoms', { variant: 'stratagem' });
    const choice = duel.preview(0);
    assert.equal(choice.order.name, '破军');
    for (const secret of ['prediction', 'score', 'name', 'cards'])
        assert.ok(!Object.hasOwn(choice, secret));
    duel.play('human', 0);
    assert.equal(duel.preview(0), null);
    assert.deepEqual(duel.frame().snapshot.strategy.history, []);
    assert.equal(duel.frame().options.length, 0);
});

test('双落连六的第二子标记与实际后续提示一致，换选和读档都应重算', () => {
    const live = session('gomoku', { variant: 'six' });
    assert.equal(live.preview(112).follow, undefined);
    for (const at of [112, 111, 113]) {
        const index = live.options.findIndex((a) => a.target === at);
        const by = live.snapshot.turn ? 'bot' : 'human';
        const step = { by, index };
        live.apply(live.options[index], step);
        live.record.steps.push(step);
        live.record.cursor = live.cursor;
    }
    const first = live.suggest();
    const alternate = live.preview(0);
    assert.notEqual(first.target, alternate.target);
    for (const action of [alternate, first]) {
        assert.ok(Number.isInteger(action.follow));
        assert.notEqual(action.follow, action.target);
        live.play('human', action.index);
        assert.equal(live.suggest().target, action.follow);
        const restored = new ArcadeSession('gomoku', structuredClone(live.record));
        assert.equal(restored.suggest().target, action.follow);
        live.undo();
    }
});

test('预览标明王丘致胜应手与禁提新增封点，执行后按同一格结算', () => {
    const chess = createChessMatch('chess', '8/8/5k2/8/8/7R/7K/8 w - - 0 1', { variant: 'summit' });
    const before = structuredClone(chess.view());
    const move = chess.actions().find((a) => a.from === 'h3' && a.to === 'a3');
    const { danger } = chess.preview(move);
    assert.deepEqual(chess.view(), before);
    chess.play(move);
    const wins = chess
        .actions()
        .filter((a) => a.piece === 'k' && chess.view().landmarks.includes(a.target));
    assert.deepEqual(
        danger,
        wins.map((a) => a.target)
    );
    assert.ok(danger.length > 0);

    const game = go({ variant: 'liberty', opening: 2 });
    for (const action of game.actions()) {
        const forecast = game.preview(action);
        const copy = go({ variant: 'liberty', opening: 2 });
        copy.play(action);
        assert.deepEqual(forecast.danger, copy.view().sealed);
        assert.ok(!forecast.danger.includes(action.target));
    }
});

test('死活题预览区分直三正解与两边误手，提示不会改写劫争记录', () => {
    const game = go({ variant: 'challenge', challenge: 1 });
    const choices = game.actions();
    assert.equal(choices.length, 3);
    const before = structuredClone(game.view());
    const reasons = choices.map((a) => game.preview(a).reason);
    assert.equal(reasons[1], goPuzzles[1].tip);
    assert.match(reasons[0], /无法/);
    assert.match(reasons[2], /无法/);
    assert.deepEqual(game.view(), before);
    assert.deepEqual(game.actions(), choices);
    assert.equal(game.choose(choices, 'hard'), choices[1]);
});

test('行动预览按游戏记忆，旧存档与错误设置沿用一次点击执行', () => {
    const records = new Map();
    const storage = {
        getItem: (key) => records.get(key),
        setItem: (key, value) => records.set(key, value)
    };
    const shelf = readLibrary('go', storage);
    assert.equal(shelf.settings.preview, false);
    shelf.settings.preview = true;
    saveLibrary('go', shelf, storage);
    assert.equal(readLibrary('go', storage).settings.preview, true);
    assert.equal(readLibrary('chess', storage).settings.preview, false);
    records.set('taotao.arcade.go', JSON.stringify({ settings: { preview: 'true' } }));
    assert.equal(readLibrary('go', storage).settings.preview, false);
});
