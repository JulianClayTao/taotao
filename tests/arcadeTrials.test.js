import test from 'node:test';
import assert from 'node:assert/strict';

import { trials } from '../src/config/arcadeTrials.js';
import { gameRegistry } from '../src/config/gameRegistry.js';
import { group } from '../src/utils/games/liberties.js';
import { tableChoices, inspectStones } from '../src/utils/games/tableInput.js';
import {
    newRecord,
    readLibrary,
    saveLibrary,
    validRecord,
    rememberFrame
} from '../src/utils/games/arcadeRecords.js';
import {
    localDay,
    dayStreak,
    dailyTrial,
    trialTarget,
    readProgress,
    updateProgress
} from '../src/utils/games/arcadeProgress.js';
import { ArcadeSession } from '../src/services/games/ArcadeSession.js';

function localStore() {
    const entries = new Map();
    return {
        getItem: (key) => entries.get(key) ?? null,
        setItem: (key, value) => entries.set(key, value)
    };
}

test('挑战册 · 七款游戏的常驻与每日开局能还原，每天题目固定且轮换', () => {
    assert.deepEqual(Object.keys(trials).sort(), Object.keys(gameRegistry).sort());
    for (const id of Object.keys(trials)) {
        const selected = dailyTrial(id, '2026-12-25');
        const next = dailyTrial(id, '2026-12-26');
        assert.notEqual(selected.index, next.index);
        assert.equal(trials[id].length, 3);
        for (const trial of [{ index: 0 }, { index: 1 }, { index: 2 }, selected]) {
            const record = newRecord(id, { trial });
            assert.equal(record.seed, newRecord(id, { trial }).seed);
            assert.equal(record.setup.variant, gameRegistry[id].feature);
            assert.ok(validRecord(record, id));
            const game = new ArcadeSession(id, record);
            assert.ok(game.options.length > 0);
            const restored = new ArcadeSession(id, JSON.parse(JSON.stringify(record)));
            assert.deepEqual(restored.snapshot, game.snapshot);
        }
    }
});

test('挑战册 · 重播校验对手、阵容、日期与开局，不接受跨玩法写入', () => {
    const id = 'kingdoms';
    const record = newRecord(id, { trial: { index: 0 } });
    const setup = record.setup;
    const replacements = [
        { trial: { index: 3, day: '' } },
        { trial: { index: 0, day: '2026-02-29' } },
        { trial: { index: 0, day: '2026/02/27' } },
        { rewinds: -1 },
        { mode: 'classic' },
        { hero: '关羽' },
        { setup: { ...setup, partner: record.hero } },
        { setup: { ...setup, partner: '刘备' } },
        { setup: { ...setup, variant: 'duel' } },
        { setup: { ...setup, clock: 'quick' } }
    ];
    for (const patch of replacements) assert.equal(validRecord({ ...record, ...patch }, id), false);
    const chess = newRecord('chess', { trial: { index: 2 } });
    delete chess.trial;
    assert.equal(validRecord(chess, 'chess'), false);
});

test('每日连胜按本机日历计算，尚未挑战的当天保留昨天的连胜', () => {
    assert.equal(localDay(new Date(2024, 1, 29, 23, 59, 59)), '2024-02-29');
    const results = {
        '2024-02-27': { stars: 0 },
        '2024-02-28': { stars: 1 },
        '2024-02-29': { stars: 3 },
        '2024-03-01': { stars: 2 },
        '2024-03-02': { stars: 0 }
    };
    assert.equal(dayStreak(results, '2024-03-01'), 3);
    assert.equal(dayStreak(results, '2024-03-02'), 3);
    assert.equal(dayStreak(results, '2024-03-03'), 0);
});

// 一气决胜：黑 B9，白 A9，黑 A8。把电脑应手作为棋谱输入，避免随机决策。
function cornerStart() {
    const session = new ArcadeSession('go', newRecord('go', { trial: { index: 0 } }));
    const first = session.options.findIndex((a) => a.target === 1);
    session.play('human', first);
    session.record.steps.push({
        index: session.options.findIndex((a) => a.target === 0),
        by: 'bot'
    });
    session.seek(2);
    return session;
}

test('挑战进度 · 回放按当前手数计进度，查气和回看都不会改动棋谱', () => {
    const game = cornerStart();
    const { board } = game.snapshot;
    const groupAtCorner = inspectStones(board, 0);
    assert.deepEqual(groupAtCorner.air, new Set([9]));
    assert.match(groupAtCorner.label, /白棋 1 子 · 1 口气 · 被打吃/);
    assert.equal(inspectStones(board, 0, groupAtCorner), null);
    game.play('human', game.suggest().index);
    assert.equal(game.snapshot.outcome, 'win');

    const replay = new ArcadeSession('go', structuredClone(game.record), true);
    for (const [cursor, count] of [
        [0, 0],
        [1, 1],
        [2, 1],
        [3, 2],
        [0, 0]
    ]) {
        replay.seek(cursor);
        const target = trialTarget(replay.record, replay.snapshot, replay.cursor);
        assert.equal(target.value, count + ' / 18 手');
        assert.equal(target.met, true);
        assert.deepEqual(replay.record, game.record);
    }
});

test('赤壁破阵 · 军令与手牌分开筛选，选中转化牌后提示和代打只针对合法目标', () => {
    const game = new ArcadeSession('kingdoms', newRecord('kingdoms', { trial: { index: 0 } }));
    const choices = (source = null, focus = null) =>
        tableChoices(gameRegistry.kingdoms, game.frame().options, game.snapshot, { source, focus });
    const orders = choices();
    assert.deepEqual(orders.targets, [0, 2]);
    assert.ok(orders.buttons.every((a) => a.order && !a.source));
    const self = choices(null, 0);
    assert.equal(self.buttons.length, 1);
    assert.equal(self.buttons[0].order.name, '列盾');
    assert.equal(game.suggest({ source: null, target: 0 }).index, self.buttons[0].index);

    game.play('human', orders.buttons.find((a) => a.order.name === '蓄令').index);
    const available = choices();
    assert.ok(available.buttons.every((a) => !a.source));
    const card = available.hand.find((source) => source.includes('闪'));
    assert.ok(card);
    assert.ok(!available.commandSources.includes(card));
    const selected = choices(card);
    assert.equal(selected.selectedHand, card);
    assert.deepEqual(selected.targets, [1, 2]);
    const scope = { source: card, target: 1 };
    const hint = game.suggest(scope);
    assert.equal(choices(card, 1).buttons[0].index, hint.index);
    assert.match(hint.label, /龙胆/);
    assert.equal(game.suggest({ source: card, target: 0 }), null);
    game.play('assist', undefined, 'easy', scope);
    assert.equal(game.record.steps.at(-1).index, hint.index);
});

test('挑战星级 · 只看提示仍可得三星，代打或悔棋重做后限一星，续玩不能重置', () => {
    const storage = localStore();
    for (const kind of ['提示', '代打', '悔棋']) {
        const shelf = readLibrary('go', storage);
        let m = cornerStart();
        m.record.startedAt = shelf.stats.win + 1;
        m.record.key = m.record.startedAt + '-' + m.record.seed;
        if (kind === '悔棋') {
            m.undo();
            m.redo();
            assert.equal(m.cursor, 2);
            assert.equal(m.record.rewinds, 1);
        }
        rememberFrame(shelf, m.record, m.snapshot);
        saveLibrary('go', shelf, storage);
        const restored = readLibrary('go', storage);
        m = new ArcadeSession('go', restored.current);
        const hint = m.suggest();
        assert.equal(hint.target, 9);
        if (kind === '代打') m.play('assist');
        else m.play('human', hint.index);
        assert.equal(m.snapshot.outcome, 'win');
        const first = rememberFrame(restored, m.record, m.snapshot);
        assert.equal(first.level, 'easy');
        assert.equal(first.award.goalMet, true);
        assert.equal(first.award.stars, kind === '提示' ? 3 : 1);
        assert.equal(rememberFrame(restored, m.record, m.snapshot), first);
        const replay = new ArcadeSession('go', structuredClone(m.record), true);
        replay.seek(3);
        assert.deepEqual(replay.snapshot, m.snapshot);
        assert.equal(restored.progress.scenarios[0].stars, 3);
        saveLibrary('go', restored, storage);
    }
    const shelf = readLibrary('go', storage);
    assert.deepEqual(shelf.progress.scenarios[0], { stars: 3, attempts: 3, steps: 3 });
    assert.equal(shelf.stats.win, 3);
});

test('挑战册 · 按日期与常驻分别累计，最佳同星取最短，和局与失败中断玩法连胜', () => {
    const day = '2026-11-08';
    let progress = readProgress('go');
    for (const [date, stars, cursor, outcome] of [
        [day, 2, 7, 'win'],
        [day, 3, 23, 'win'],
        [day, 3, 16, 'win'],
        [day, 1, 3, 'win'],
        ['', 2, 17, 'win'],
        ['', 0, 56, 'draw'],
        [day, 0, 11, 'loss'],
        [day, 2, 6, 'win']
    ]) {
        const record = {
            id: 'go',
            setup: { variant: 'race' },
            trial: { index: 0, day: date },
            cursor
        };
        progress = updateProgress(progress, { record, outcome, award: { stars } });
    }
    assert.deepEqual(progress.daily[day], { stars: 3, steps: 16, attempts: 6 });
    assert.deepEqual(progress.scenarios[0], { stars: 2, steps: 17, attempts: 2 });
    assert.deepEqual(progress.modes.race, { win: 6, loss: 1, draw: 1, record: 5, streak: 1 });
    assert.deepEqual(readProgress('go', progress), progress);
});

test('历史只保留最近二十局，最佳成绩与玩法统计独立，回看终局不重复结算', () => {
    const storage = localStore();
    const shelf = readLibrary('go', storage);
    const m = cornerStart();
    m.play(
        'human',
        m.options.findIndex((a) => a.target === 9)
    );
    for (let i = 0; i < 24; i++) {
        const record = { ...m.record, startedAt: i, key: i + '-' + m.record.seed };
        rememberFrame(shelf, record, m.snapshot);
        rememberFrame(shelf, record, m.snapshot);
    }
    saveLibrary('go', shelf, storage);
    const loaded = readLibrary('go', storage);
    assert.equal(loaded.recent.length, 20);
    assert.equal(loaded.stats.win, 24);
    assert.deepEqual(loaded.progress.scenarios[0], { steps: 3, stars: 3, attempts: 24 });
    assert.equal(loaded.progress.modes.race.record, 24);
    assert.equal(loaded.current, null);
});

test('损坏的挑战数据逐项丢弃，不覆盖原有本机设置和可用的历史记录', () => {
    const best = { stars: 1, attempts: 1, steps: 11 };
    const progress = readProgress('go', {
        modes: { unknown: {}, race: { win: -1, loss: 0, draw: 0, record: 0, streak: 0 } },
        daily: { '2026-02-30': best, '2026-03-01': best },
        scenarios: { 0: best, 1: { ...best, stars: 4 }, 2: { ...best, steps: '10' }, 3: best }
    });
    assert.deepEqual(progress, {
        modes: {},
        scenarios: { 0: best },
        daily: { '2026-03-01': best }
    });
    const storage = localStore();
    storage.setItem(
        'taotao.arcade.go',
        JSON.stringify({ settings: { sound: false, studio: true }, progress })
    );
    const shelf = readLibrary('go', storage);
    assert.equal(shelf.settings.studio, true);
    assert.equal(shelf.settings.sound, false);
    assert.deepEqual(shelf.progress, progress);
});

test('日历棋图 · 三将局从未将军状态开始，夹珠和吃子图经过全套旋转与镜像仍有合法首着', () => {
    for (const id of ['chess', 'gomoku', 'go']) {
        const diagrams = new Set();
        const days = id === 'chess' ? 12 : 96;
        for (let i = 0; i < days; i++) {
            const day = localDay(new Date(2026, 11, i + 1));
            const trial = dailyTrial(id, day);
            const record = newRecord(id, { trial });
            const game = new ArcadeSession(id, record);
            const { board, turn, tally } = game.snapshot;
            assert.ok(game.options.length > 0);
            assert.equal(turn, 0);
            assert.deepEqual(tally.scores, [0, 0]);
            if (id === 'go') {
                const pieces = board.map((p) => p?.side ?? null);
                for (const [at, side] of pieces.entries()) {
                    if (side != null)
                        assert.ok(group(pieces, at).air.size, '初始棋块须有气 · ' + day);
                }
            }
            diagrams.add(JSON.stringify(board));
        }
        assert.equal(diagrams.size, days, id);
    }
});

test('狼村私记 · 只保存本局其他有效席位，回放数据、下一局和结算不携带标记', () => {
    const storage = localStore();
    const id = 'werewolf';
    const m = new ArcadeSession(id, newRecord(id, { setup: { variant: 'dusk' } }));
    const shelf = readLibrary(id, storage);
    rememberFrame(shelf, m.record, m.snapshot);
    shelf.marks = { 0: '信任', 1: '可疑', 2: '不支持的状态', 5: '信任', 6: '留意' };
    saveLibrary(id, shelf, storage);
    const loaded = readLibrary(id, storage);
    assert.deepEqual(loaded.marks, { 1: '可疑', 5: '信任' });
    assert.ok(!Object.hasOwn(loaded.current, 'marks'));
    const replay = new ArcadeSession(id, structuredClone(loaded.current), true);
    assert.equal(replay.snapshot.marks, undefined);
    const next = newRecord(id, { trial: { index: 1 } });
    rememberFrame(loaded, next, new ArcadeSession(id, next).snapshot);
    assert.deepEqual(loaded.marks, {});
    loaded.marks = { 2: '可疑' };
    rememberFrame(loaded, m.record, { ...m.snapshot, result: '好人阵营胜利', outcome: 'win' });
    assert.deepEqual(loaded.marks, {});
    assert.equal(loaded.recent[0].marks, undefined);
});
