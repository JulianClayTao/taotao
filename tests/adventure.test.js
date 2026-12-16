import test from 'node:test';
import assert from 'node:assert/strict';

import { lightNames } from '../src/config/lightLab.js';
import { levels, rounds, islands } from '../src/config/adventure.js';
import { saveTrip, stageKey, reviewKey, restoreTrip } from '../src/services/learning/trip.js';
import { mission, clockText } from '../src/utils/learning/mission.js';

test('三个难度里的每个任务均有可完成的操作、提示和讲解', () => {
    const keys = new Set();
    for (const level of levels.keys()) {
        for (const { id, stops } of islands) {
            for (const stop of stops.keys()) {
                for (let round = 0; round < rounds; round++) {
                    const info = { level, id, stop, round };
                    const key = reviewKey(info);
                    const t = mission(info);
                    keys.add(key);
                    assert.ok(t.prompt && t.hint && t.fact, key);
                    if (t.choices) {
                        assert.equal(t.choices.length, new Set(t.choices).size, key);
                        for (const part of [t.answer].flat()) {
                            assert.ok(part && t.choices.includes(part), key);
                        }
                    }
                    if (t.type === 'clock') {
                        assert.ok(t.answer >= 0 && t.answer < 720, key);
                        assert.equal((t.answer + 720 - t.time) % 5, 0, key);
                    }
                    if (t.type === 'count') assert.equal(t.answer, t.total, key);
                    if (t.type === 'basket') assert.ok(t.answer > 0 && t.answer < t.total, key);
                    if (t.type === 'lamp') {
                        assert.notEqual(t.start, t.answer, key);
                        assert.ok(lightNames[t.answer], key);
                    }
                    if (t.type === 'shadow') assert.equal(t.answer, lightNames[7 ^ t.blocked], key);
                    if (t.type === 'memory')
                        assert.deepEqual(
                            t.answer,
                            level === 2 ? [...t.shown].reverse() : t.shown,
                            key
                        );
                }
            }
        }
    }
    assert.equal(keys.size, 360);
});

test('时钟跨过十二点，小时和分钟一起变化', () => {
    assert.equal(clockText(0), '12点整');
    assert.equal(clockText(65), '1点5分');
    assert.equal(clockText(720), '12点整');
    const task = mission({ id: 'time', level: 2, stop: 1, round: 2 });
    assert.equal(clockText(task.time), '11点30分');
    assert.equal(clockText(task.answer), '12点30分');
});

test('跳过未解锁的存档，恢复正常进度并按任务去重错题', (t) => {
    const original = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
    t.after(() => {
        if (original) Object.defineProperty(globalThis, 'localStorage', original);
        else delete globalThis.localStorage;
    });
    const storage = new Map();
    Object.defineProperty(globalThis, 'localStorage', {
        configurable: true,
        value: {
            getItem: (key) => storage.get(key) ?? null,
            setItem: (key, value) => storage.set(key, value)
        }
    });
    const first = stageKey(0, 'zoo', 0);
    const second = stageKey(0, 'zoo', 1);
    const third = stageKey(0, 'zoo', 2);
    const review = { id: 'space', level: 1, stop: 3, round: 1 };
    const scores = { [first]: rounds, [second]: 1, [third]: rounds };
    assert.equal(
        saveTrip({
            world: 1,
            level: 0,
            scores,
            reviews: [review, review, null, { ...review, round: 10 }]
        }),
        true
    );
    const data = restoreTrip();
    assert.deepEqual(data.scores, { [first]: rounds, [second]: 1 });
    assert.deepEqual(data.reviews, [review]);
    assert.equal(data.world, 1);
    Object.defineProperty(globalThis, 'localStorage', {
        configurable: true,
        get() {
            throw new Error('存储已禁用');
        }
    });
    assert.equal(restoreTrip().saved, false);
    assert.equal(saveTrip(data), false);
});
