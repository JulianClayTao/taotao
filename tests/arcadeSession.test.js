import test from 'node:test';
import assert from 'node:assert/strict';

import {
    newRecord,
    readLibrary,
    saveLibrary,
    validRecord,
    rememberFrame
} from '../src/utils/games/arcadeRecords.js';
import { ArcadeSession } from '../src/services/games/ArcadeSession.js';

const boardGames = ['go', 'junqi', 'chess', 'gomoku', 'xiangqi'];

function opening(id, seed = 835, options) {
    const record = newRecord(id, options);
    record.seed = seed;
    record.key = record.startedAt + '-' + seed;
    return new ArcadeSession(id, record);
}

function copy(record) {
    return JSON.parse(JSON.stringify(record));
}

function restored(session) {
    return new ArcadeSession(session.record.id, copy(session.record));
}

function samePosition(a, b) {
    assert.equal(a.cursor, b.cursor);
    assert.deepEqual(a.snapshot, b.snapshot);
    assert.deepEqual(a.frame().options, b.frame().options);
}

for (const id of [...boardGames, 'kingdoms', 'werewolf']) {
    test(id + ' · 合法提示只计算一次，代打执行同一步，续玩保留原局', () => {
        const session = opening(id);
        while (session.snapshot.turn !== 0 && !session.snapshot.result) {
            assert.deepEqual(session.frame().options, []);
            assert.equal(session.suggest(), null);
            session.play('bot');
        }
        assert.equal(session.snapshot.turn, 0);
        const before = restored(session);
        const hint = session.suggest();
        assert.ok(hint.reason);
        assert.equal(hint, session.suggest());
        assert.equal(hint.label, session.frame().options[hint.index].label);
        samePosition(before, session);
        before.play('human', hint.index);
        session.play('assist');
        samePosition(before, session);
        assert.equal(session.record.steps.at(-1).by, 'assist');
        samePosition(session, restored(session));
    });
}

test('选中另一枚棋子后只推荐该子可走的棋，代打与提示一致，取消选择恢复全局建议', () => {
    const game = opening('chess');
    const global = game.suggest();
    const another = game.options.find((option) => option.source !== global.source);
    const scope = { source: another.source, target: null };
    const hint = game.suggest(scope);
    assert.equal(hint.source, another.source);
    assert.equal(game.suggest(), global);
    assert.equal(game.suggest({ source: another.source, target: hint.target }), hint);
    assert.equal(game.suggest({ source: 10000 }), null);
    game.play('assist', undefined, 'easy', scope);
    assert.equal(game.snapshot.event.from, hint.source);
    assert.equal(game.snapshot.event.at, hint.target);
});

for (const id of boardGames) {
    test(id + ' · 悔棋重做含电脑回复，退出再进仍能重做，改走清除旧分支', () => {
        const session = opening(id);
        const start = restored(session);
        session.play('human', 0);
        const midway = restored(session);
        session.undo();
        samePosition(start, session);
        session.redo();
        samePosition(midway, session);
        session.play('bot', null, 'easy');
        const after = restored(session);
        session.undo();
        samePosition(start, session);
        const saved = restored(session);
        assert.ok(saved.canRedo);
        saved.redo();
        samePosition(after, saved);
        saved.undo();
        saved.play('human', 1);
        assert.equal(saved.canRedo, false);
        assert.equal(saved.record.steps.length, 1);
        assert.equal(saved.record.steps[0].index, 1);
        samePosition(saved, restored(saved));
    });
}

test('三国杀两个版本与狼人杀从中局回看开局、终局，原局保留且不开放操作', () => {
    for (const [id, mode] of [
        ['kingdoms', 'army'],
        ['kingdoms', 'classic'],
        ['werewolf', 'army']
    ]) {
        const game = opening(id, 1032, { mode, hero: '张辽' });
        const first = copy(game.snapshot);
        const frames = [first];
        while (!game.snapshot.result && game.cursor < 5000) {
            game.play(game.snapshot.turn === 0 ? 'assist' : 'bot');
            frames.push(copy(game.snapshot));
        }
        assert.ok(game.snapshot.result);
        assert.ok(['win', 'loss'].includes(game.snapshot.outcome));
        assert.ok(!game.canUndo);
        const record = copy(game.record);
        const replay = new ArcadeSession(id, record, true);
        const middle = Math.floor(game.cursor / 2);
        for (const index of [middle, 0, game.cursor, middle, game.cursor]) {
            replay.seek(index);
            assert.deepEqual(copy(replay.snapshot), frames[index]);
            assert.equal(replay.frame().record, null);
            assert.deepEqual(replay.frame().options, []);
            assert.equal(replay.suggest(), null);
            replay.play('assist');
            replay.undo();
            replay.redo();
            assert.equal(replay.cursor, index);
        }
        assert.deepEqual(record, game.record);
        samePosition(game, restored(game));
    }
});

test('围棋双停、标死与恢复行棋的连续个人决策逐步撤销', () => {
    const session = opening('go');
    session.play('human', 0);
    session.play('bot');
    // 双方都停着后，数子、改判和恢复行棋可以在同一玩家回合内依次进行。
    session.play(
        'human',
        session.options.findIndex((a) => a.kind === 'pass')
    );
    const source = copy(session.record);
    source.steps.push({ by: 'bot', index: session.options.findIndex((a) => a.kind === 'pass') });
    source.cursor++;
    const confirm = new ArcadeSession('go', source);
    const initial = restored(confirm);
    confirm.play('human', 0);
    const marked = restored(confirm);
    assert.ok(marked.snapshot.board.some((p) => p?.dead));
    confirm.play(
        'human',
        confirm.options.findIndex((a) => a.kind === 'resume')
    );
    confirm.undo();
    samePosition(marked, confirm);
    confirm.undo();
    samePosition(initial, confirm);
    confirm.redo();
    samePosition(marked, confirm);
    confirm.play('assist');
    assert.match(confirm.snapshot.result, /胜/);
    samePosition(confirm, restored(confirm));
});

test('国际象棋三次重复和棋，存档回放保留历史，结算只统计一次', () => {
    const game = opening('chess');
    const moves = ['Nf3', 'Nf6', 'Ng1', 'Ng8'];
    for (const label of [...moves, ...moves]) {
        const index = game.options.findIndex((a) => a.label === label);
        const by = game.snapshot.turn ? 'bot' : 'human';
        assert.ok(index >= 0);
        game.record.steps.push({ index, by });
        game.seek(game.cursor + 1);
    }
    assert.equal(game.snapshot.outcome, 'draw');
    assert.match(game.snapshot.result, /三次重复/);
    const replay = restored(game);
    samePosition(game, replay);
    const storage = new Map();
    const store = {
        getItem: (key) => storage.get(key),
        setItem: (key, value) => storage.set(key, value)
    };
    const shelf = readLibrary('chess', store);
    rememberFrame(shelf, game.record, game.snapshot);
    rememberFrame(shelf, replay.record, replay.snapshot);
    assert.equal(shelf.current, null);
    assert.equal(shelf.recent.length, 1);
    assert.equal(shelf.recent[0].manual, 4);
    assert.equal(shelf.stats.draw, 1);
    saveLibrary('chess', shelf, store);
    assert.deepEqual(readLibrary('chess', store), shelf);
    assert.equal(readLibrary('go', store).recent.length, 0);
});

test('狼人杀回放在非玩家的夜间行动中只显示公开阶段', () => {
    const session = opening('werewolf');
    while (session.snapshot.turn === 0) session.play('assist');
    assert.equal(session.snapshot.night, true);
    session.play('bot');
    const replay = new ArcadeSession('werewolf', copy(session.record), true);
    replay.seek(session.cursor);
    assert.equal(replay.frame().caption, '夜间行动中');
    assert.equal(replay.frame().record, null);
});

test('只保留最近二十局回放，累计胜负与每款游戏的偏好仍然保留', () => {
    const storage = new Map();
    const store = {
        getItem: (key) => storage.get(key),
        setItem: (key, value) => storage.set(key, value)
    };
    const shelf = readLibrary('gomoku', store);
    shelf.settings.sound = false;
    shelf.settings.fast = true;
    for (let i = 0; i < 21; i++) {
        const game = opening('gomoku', i);
        for (const target of [0, 15, 1, 16, 2, 17, 3, 18, 4]) {
            const index = game.options.findIndex((move) => move.target === target);
            const by = game.snapshot.turn === 0 ? 'human' : 'bot';
            game.record.steps.push({ index, by });
            game.seek(game.cursor + 1);
        }
        rememberFrame(shelf, game.record, game.snapshot);
    }
    saveLibrary('gomoku', shelf, store);
    const saved = readLibrary('gomoku', store);
    assert.equal(saved.recent.length, 20);
    assert.equal(saved.recent.at(-1).record.seed, 1);
    assert.equal(saved.recent[0].record.seed, 20);
    assert.equal(saved.stats.win, 21);
    assert.equal(saved.settings.sound, false);
    assert.equal(saved.settings.fast, true);
    assert.equal(readLibrary('go', store).settings.sound, true);
});

test('损坏、跨游戏或越界存档不会被当作正常局面，禁用本地存储时提示用户', () => {
    const a = opening('gomoku');
    const record = a.record;
    assert.equal(validRecord(record, 'go'), false);
    assert.equal(validRecord({ ...record, version: -1 }, 'gomoku'), false);
    assert.equal(validRecord({ ...record, cursor: 2 }, 'gomoku'), false);
    assert.throws(() => a.seek(-1), /步数/);
    const invalid = { ...record, steps: [{ index: 1000, by: 'human' }], cursor: 1 };
    assert.throws(() => new ArcadeSession('gomoku', invalid), /不匹配/);
    const bad = readLibrary('gomoku', { getItem: () => '{' });
    assert.ok(bad.damaged);
    assert.ok(bad.warning);
    let overwritten = false;
    saveLibrary('gomoku', bad, {
        setItem: () => {
            overwritten = true;
        }
    });
    assert.equal(overwritten, false);
    const shelf = readLibrary('gomoku', { getItem: () => null });
    rememberFrame(shelf, record, a.snapshot);
    saveLibrary('gomoku', shelf, {
        setItem: () => {
            throw new Error('空间不足');
        }
    });
    assert.match(shelf.warning, /当前页面/);
    assert.equal(shelf.current, record);
});
