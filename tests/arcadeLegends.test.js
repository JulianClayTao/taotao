import test from 'node:test';
import assert from 'node:assert/strict';

import { gameRegistry } from '../src/config/gameRegistry.js';
import { legends } from '../src/config/arcadeLegends.js';
import { matchGuide } from '../src/utils/games/matchGuide.js';
import {
    newRecord,
    readLibrary,
    saveLibrary,
    validRecord,
    rememberFrame
} from '../src/utils/games/arcadeRecords.js';
import { dailyTrial, trialTarget, readProgress } from '../src/utils/games/arcadeProgress.js';
import { ArcadeSession } from '../src/services/games/ArcadeSession.js';

// 固定合法行动的索引作为兼容性样本。以后即使搜索深度、随机数或硬件耗时改变，仍能核对原局。
const solutions = {
    kingdoms: [
        [
            1, 0, 0, 1, 1, 0, 0, 0, 0, 0, 1, 1, 0, 1, 0, 0, 0, 1, 2, 0, 1, 1, 0, 1, 0, 0, 1, 2, 0,
            1, 0, 1, 0
        ],
        [
            1, 0, 1, 0, 0, 0, 0, 1, 0, 0, 3, 0, 1, 1, 3, 2, 1, 0, 1, 0, 0, 0, 0, 2, 1, 0, 0, 1, 0,
            0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 1, 1, 0, 0, 0, 1
        ],
        [
            1, 1, 0, 3, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1, 1, 3, 1, 0, 0, 0, 1, 0, 0, 1, 0, 0, 0, 0, 0,
            1, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 1, 1, 1, 0, 0, 1, 0, 1, 0, 0, 0, 0, 1, 1, 0,
            1, 0, 3, 1, 0, 1, 0, 0
        ]
    ],
    werewolf: [
        [
            0, 6, 2, 0, 16, 8, 4, 0, 13, 4, 0, 0, 0, 5, 2, 7, 0, 5, 0, 0, 0, 0, 3, 3, 3, 18, 0, 0,
            0, 0, 1, 0, 0, 0, 0
        ],
        [
            3, 5, 4, 8, 0, 1, 1, 1, 1, 1, 0, 1, 17, 14, 0, 1, 1, 0, 0, 7, 0, 7, 0, 5, 6, 5, 0, 0, 2,
            0, 5, 0, 0, 2, 4, 0, 0, 5
        ],
        [
            0, 2, 1, 0, 0, 1, 1, 1, 0, 1, 1, 1, 1, 16, 5, 0, 0, 0, 2, 2, 1, 2, 2, 1, 1, 0, 0, 7, 4,
            23, 7, 7, 7, 12, 7, 7, 7, 7, 7, 1, 7, 7, 0, 0, 2, 2, 4, 0, 3, 3, 4, 2, 2, 4, 2, 2, 2, 0,
            3, 3
        ]
    ],
    xiangqi: [
        [6, 0, 4],
        [3, 18, 0, 3, 3],
        [12, 0, 10, 8, 11]
    ],
    chess: [[2], [8, 2, 8], [17, 5, 10, 6, 2, 0, 1]],
    junqi: [
        [0, 1, 29, 0, 30, 19, 27, 0, 28, 0, 33, 25, 39, 27, 18, 8],
        [0, 8, 24, 1, 30, 0, 21, 27, 12, 34, 27, 17, 5, 0, 5, 0, 7, 33, 9, 18, 21, 1],
        [
            0, 5, 32, 1, 28, 14, 22, 28, 11, 22, 27, 11, 5, 9, 18, 0, 2, 1, 16, 28, 9, 15, 16, 13,
            1, 35, 7, 29, 5, 31, 7, 9, 0, 1, 21, 9, 15, 25, 11, 35, 8, 38, 18, 9, 3, 18, 27, 19, 28,
            0, 2, 32, 0, 37, 2, 0, 1, 1
        ]
    ],
    gomoku: [
        [106, 106],
        [108, 82],
        [104, 79, 136, 66, 100, 100]
    ],
    go: [[0], [3, 0, 0], [2, 0, 3, 0, 1]]
};

function localShelf() {
    const files = new Map();
    return { getItem: (key) => files.get(key), setItem: (key, data) => files.set(key, data) };
}

function complete(id, index) {
    const record = newRecord(id, { trial: { legend: true, index } });
    const session = new ArcadeSession(id, record);
    const checkpoints = [structuredClone(session.snapshot)];
    assert.equal(record.setup.variant, gameRegistry[id].legend);
    for (const step of solutions[id][index]) {
        assert.ok(
            session.options[step],
            id + ' 第 ' + (index + 1) + ' 关，第 ' + (record.cursor + 1) + ' 步'
        );
        assert.ok(trialTarget(record, session.snapshot).value);
        const move = { index: step, by: session.snapshot.turn ? 'bot' : 'human' };
        const moment = session.apply(session.options[step], move);
        if (moment) move.moment = moment;
        record.steps.push(move);
        record.cursor = session.cursor;
        checkpoints.push(structuredClone(session.snapshot));
    }
    assert.equal(session.snapshot.outcome, 'win');
    assert.equal(trialTarget(record, session.snapshot).met, true);
    assert.equal(validRecord(record, id), true);
    return { record, checkpoints };
}

for (const id of Object.keys(legends)) {
    test(
        '专属挑战 · ' + gameRegistry[id].name + ' 三关可得三星，回放、试走与常驻记录相互独立',
        () => {
            const storage = localShelf();
            const shelf = readLibrary(id, storage);
            assert.equal(legends[id].length, 3);
            for (const index of legends[id].keys()) {
                const { record, checkpoints } = complete(id, index);
                const guide = matchGuide(gameRegistry[id], record.setup);
                assert.ok(guide.intro && guide.rows.length >= 2);
                const final = checkpoints.at(-1);
                const summary = rememberFrame(shelf, record, final);
                assert.equal(summary.award.stars, 3);
                assert.equal(summary.award.name, legends[id][index].name);
                assert.deepEqual(rememberFrame(shelf, record, final), summary);
                const copy = structuredClone(record);
                const replay = new ArcadeSession(id, record, true);
                const middle = Math.floor(record.cursor / 2);
                for (const to of [record.cursor, middle, 0, record.cursor]) {
                    replay.seek(to);
                    assert.deepEqual(replay.snapshot, checkpoints[to]);
                    assert.equal(replay.frame().record, null);
                }
                const origin = record.steps.findIndex((step) => step.by === 'human');
                const practice = new ArcadeSession(id, record, false, { practice: true, origin });
                assert.deepEqual(practice.snapshot, checkpoints[origin]);
                assert.equal(
                    practice.frame().practice.original,
                    practice.options[record.steps[origin].index].label
                );
                assert.equal(practice.canRedo, false);
                assert.equal(practice.canUndo, false);
                assert.equal(practice.record.steps.length, origin);
                practice.play('human', (record.steps[origin].index + 1) % practice.options.length);
                assert.deepEqual(record, copy);
                assert.throws(
                    () =>
                        new ArcadeSession(id, record, false, {
                            practice: true,
                            origin: record.cursor
                        }),
                    /终局/
                );
                const reloaded = new ArcadeSession(id, record, true, { origin: middle });
                assert.deepEqual(reloaded.snapshot, checkpoints[middle]);
                assert.equal(reloaded.frame().practice, null);
            }
            saveLibrary(id, shelf, storage);
            const saved = readLibrary(id, storage);
            assert.deepEqual(saved.progress.scenarios, {});
            assert.deepEqual(saved.progress.daily, {});
            assert.equal(saved.stats.win, 3);
            assert.equal(saved.recent.length, 3);
            for (const index of legends[id].keys()) {
                const best = saved.progress.legends[index];
                assert.equal(best.stars, 3);
                assert.equal(best.attempts, 1);
                assert.equal(best.steps, solutions[id][index].length);
            }
        }
    );
}

test('专属挑战 · 关卡、每日日期与自由对局的预置棋图不能混用', () => {
    for (const id of Object.keys(legends)) {
        const option = dailyTrial(id, '2026-12-27');
        const record = newRecord(id, { trial: { index: option.index, legend: true } });
        assert.ok(validRecord(record, id));
        const tampered = structuredClone(record);
        tampered.trial.day = option.day;
        assert.equal(validRecord(tampered, id), false);
        delete record.trial.legend;
        assert.equal(validRecord(record, id), false);
        const normal = newRecord(id, { setup: { variant: gameRegistry[id].legend, opening: 0 } });
        assert.equal(validRecord(normal, id), false);
        const malformed = {
            legends: {
                0: { stars: 18, steps: 1, attempts: 1 },
                3: { stars: 2, steps: 3, attempts: 2 }
            }
        };
        assert.deepEqual(readProgress(id, malformed), readProgress(id));
    }
});

test('试走 · 限时对局继承落子用时，撤销不越过起点，重做不读原谱未来', () => {
    const record = newRecord('chess', { setup: { variant: 'timed', clock: 'quick' } });
    const live = new ArcadeSession('chess', record);
    live.play('human', 0, 'easy', null, 1340);
    live.play('bot', 0, 'easy', null, 990);
    const remaining = live.frame().clocks;
    live.play('human', 0, 'easy', null, 1220);
    record.elapsed = 750;
    const copy = structuredClone(record);
    const fork = new ArcadeSession('chess', record, false, { practice: true, origin: 2 });
    assert.deepEqual(fork.clocks, remaining);
    assert.equal(fork.record.elapsed, 0);
    assert.equal(fork.canUndo, false);
    fork.play('human', 1, 'easy', null, 333);
    const alternative = structuredClone(fork.snapshot);
    fork.undo();
    assert.equal(fork.cursor, 2);
    assert.deepEqual(fork.clocks, remaining);
    assert.equal(fork.canUndo, false);
    fork.redo();
    assert.equal(fork.cursor, 3);
    assert.deepEqual(fork.snapshot, alternative);
    assert.deepEqual(record, copy);
    const bot = new ArcadeSession('chess', record, false, { practice: true, origin: 1 });
    assert.equal(bot.frame().practice.original, '');
    assert.throws(
        () => new ArcadeSession('chess', record, false, { practice: true, origin: 4 }),
        /起点/
    );
});

test('回放试走 · 全部赛制均可试走，暗选和夜间行动不透露电脑下一步', () => {
    let count = 0;
    for (const [id, { modes }] of Object.entries(gameRegistry))
        for (const { id: variant } of modes) {
            const record = newRecord(id, { setup: { variant } });
            const live = new ArcadeSession(id, record);
            for (let i = 0; i < 4 && !live.snapshot.result; i++) {
                const step = { by: live.snapshot.turn ? 'bot' : 'human', index: 0 };
                live.apply(live.options[0], step);
                record.steps.push(step);
                record.cursor = live.cursor;
            }
            const before = structuredClone(record);
            for (let origin = 0; origin < record.cursor; origin++) {
                const copy = new ArcadeSession(id, record, false, { practice: true, origin });
                const replay = new ArcadeSession(id, record, true, { origin });
                assert.deepEqual(copy.snapshot, replay.snapshot);
                assert.equal(copy.canRedo, false);
                if (copy.snapshot.turn) assert.equal(copy.frame().practice.original, '');
                else copy.play('human', copy.options.length - 1);
                assert.deepEqual(record, before);
            }
            count++;
        }
    assert.equal(count, 38);
});
