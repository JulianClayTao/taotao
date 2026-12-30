import test from 'node:test';
import assert from 'node:assert/strict';

import { trials } from '../src/config/maker/tasks.js';
import { challenges } from '../src/config/maker/catalog.js';
import {
    actTrial,
    flowPath,
    gearTurns,
    trialGoal,
    startTrial,
    fewestPours
} from '../src/utils/learning/maker/trial.js';

// 每关一条实际操作路线，验证修改关卡后仍然可解。下标对应操作按钮或格子。
const solutions = {
    bee: [
        [0, 3],
        [1, 4],
        [0, 3, 1, 4],
        [1, 4, 2, 5],
        [2, 5, 0, 3, 1, 4],
        [1, 4, 0, 3, 2, 5]
    ],
    wind: [[1], [3], [0, 2], [2, 1], [3, 1, 0], [0, 0, 1, 0, 0]],
    rain: [
        [1, 1, 1],
        [1, 1, 1, 1, 1],
        [2, 2, 2, 1],
        [3, 3, 1, 1],
        [-1, -1, -1, -1, -1],
        [5, 5, 1]
    ],
    moon: [
        [1, 1, 1, 1, 0],
        [1, 0],
        [1, 1, 1, 0],
        [1, 1, 1, 0],
        [1, 1, 1, 0],
        [1, 1, 1, 1, 0]
    ],
    leaf: [
        [0, 2, 3, 4],
        [0, 2, 3, 4, 5, 6],
        [0, 3, 4, 6, 7, 8, 9],
        [0, 3, 4, 5, 6, 7, 9, 10, 11, 12],
        [0, 3, 4, 6, 8, 9, 10, 11, 12, 13],
        [0, 3, 4, 5, 6, 7, 9, 11, 12, 13, 15]
    ],
    pipe: [
        [0, 1],
        [0, 1, 1, 4, 5],
        [0, 0, 0, 4, 1, 1, 1, 2, 2, 6, 7],
        [0, 5, 5, 5, 6, 6, 6, 10],
        [0, 0, 0, 4, 8, 8, 9, 9, 9, 1, 1, 1, 2, 2, 2, 6, 11, 11, 11],
        [0, 1, 1, 6, 5, 5, 5, 10, 10, 10, 12, 12, 12, 2, 2, 2, 3, 4, 14, 14, 14]
    ],
    jug: [[2, 2], [3, 3, 1], [-1], [4, 1, 1], [4, 1, 1, 1], [-1, -1, -1, -1, -1]],
    gear: [[0], [1, 0], [0], [2, 0], [1, 0], [1, 2, 0]],
    pack: [
        [0, 3],
        [-1, 0, 1, 2],
        [0, 4, -1, 3],
        [0, 4, 8, 10],
        [0, -1, 3, 4, 5, 6],
        [0, 5, 10, -1, 4, 8]
    ],
    route: [
        [4, 1, 2],
        [3, 0, 1, 2],
        [9, 10, 11, 7, 3],
        [4, 0, 1, 2, 6, 10, 6, 2, 3],
        [5, 0, 1, 2, 3, 8, 13, 8, 3, 4],
        [10, 5, 0, 1, 2, 3, 8, 13, 18, 13, 8, 3, 4]
    ]
};

test('探索岛 60 关和实践项目一一对应，每关都能从初始状态完成', () => {
    assert.equal(challenges.length, 60);
    assert.deepEqual(Object.keys(trials), Object.keys(solutions));
    for (const [kind, rows] of Object.entries(trials)) {
        const lessons = challenges.filter((v) => v.group.id === kind);
        assert.equal(rows.length, 6);
        assert.deepEqual(
            lessons.map((v) => v.trial),
            [0, 1, 2, 3, 4, 5]
        );
        for (const [level, steps] of solutions[kind].entries()) {
            let current = startTrial(kind, level);
            const title = lessons[level].title;
            assert.ok(!current.won, title);
            if (kind === 'pipe')
                assert.ok(!flowPath(current.pipes, rows[level][0]).connected, title);
            for (const move of steps) {
                const goal = trialGoal(kind, level, current);
                assert.ok(goal && !/undefined|NaN/.test(goal), title);
                const previous = structuredClone(current);
                const { state } = actTrial(kind, level, current, move);
                assert.deepEqual(current, previous, title);
                assert.notEqual(current, state, title);
                current = state;
            }
            assert.ok(current.won, title);
            assert.match(trialGoal(kind, level, current), /^★ /, title);
            assert.equal(actTrial(kind, level, current, steps[0]).state, current, title);
        }
    }
});

test('原地再访、猜错风向、量杯溢出、隔行跳跃和重叠摆放给出反馈且不增加操作', () => {
    for (const [kind, level, steps, bad] of [
        ['bee', 0, [0], 0],
        ['wind', 0, [], 3],
        ['rain', 0, [], -1],
        ['jug', 5, [], 6],
        ['route', 1, [], 5],
        ['route', 1, [3], 4],
        ['pack', 0, [], 1],
        ['pack', 1, [1], 0]
    ]) {
        let current = startTrial(kind, level);
        for (const move of steps) current = actTrial(kind, level, current, move).state;
        const { state, message } = actTrial(kind, level, current, bad);
        assert.equal(state, current, kind);
        assert.ok(message, kind);
    }
});

test('量杯与雨量筒的省步挑战可在量程内完成', () => {
    for (const kind of ['rain', 'jug']) {
        for (const [level, data] of trials[kind].entries()) {
            const count = fewestPours(data);
            let states = [startTrial(kind, level)];
            const visited = new Set([data[0]]);
            for (let step = 0; step < count; step++) {
                assert.ok(!states.some((state) => state.won));
                const next = [];
                for (const current of states) {
                    for (const by of [-1, 1, data[2]]) {
                        const { state } = actTrial(kind, level, current, by);
                        if (visited.has(state.value)) continue;
                        visited.add(state.value);
                        next.push(state);
                    }
                }
                states = next;
            }
            assert.ok(states.some((state) => state.won && state.pours === count));
        }
    }
});

test('直管不能跨行通水，转向与齿数分别改变旋转方向和圈数', () => {
    const row = Array.from({ length: 4 }, () => ({ straight: true, angle: 1 }));
    assert.deepEqual(flowPath(row, 2), { wet: [0, 1], connected: false });
    assert.deepEqual(flowPath(row, 4), { wet: [0, 1, 2, 3], connected: true });
    const data = trials.gear[3];
    const start = startTrial('gear', 3);
    assert.equal(gearTurns(data, start), -1);
    const changed = actTrial('gear', 3, start, 2).state;
    assert.equal(gearTurns(data, changed), -0.5);
    assert.equal(gearTurns(data, actTrial('gear', 3, changed, 1).state), 0.5);
});
