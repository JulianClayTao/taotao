import test from 'node:test';
import assert from 'node:assert/strict';

import { arithmeticCourse } from '../src/config/arithmetic.js';
import { mentalChoices } from '../src/utils/learning/mentalPlan.js';
import { practicePath } from '../src/utils/learning/practicePath.js';
import { arithmeticPlan } from '../src/utils/learning/arithmeticPlan.js';

const { topics, items } = arithmeticCourse;

test('加减法分八关，每关八加八减，操作数与结果都在本关范围内', () => {
    assert.deepEqual(
        topics.map((t) => t.kind),
        [5, 10, 20, 50, 100, 200, 500, 1000]
    );
    assert.equal(new Set(items.map((item) => item.key)).size, 128);
    for (const { kind } of topics) {
        const questions = items.filter((item) => item.kind === kind);
        assert.equal(questions.length, 16);
        assert.equal(questions.filter((q) => q.minus).length, 8);
        assert.ok(questions.some((item) => arithmeticPlan(item).answer === kind));
        for (const item of questions) {
            const { a, b, minus } = item;
            assert.ok(item.hint);
            const { answer, expression, steps, columns } = arithmeticPlan(item);
            assert.equal(answer, minus ? a - b : a + b, expression);
            assert.ok([a, b, answer].every((n) => Number.isInteger(n) && n >= 0 && n <= kind));
            assert.equal(Boolean(columns), kind > 20);
            for (const step of steps) {
                const choices = mentalChoices(step.answer, kind);
                assert.equal(new Set(choices).size, 3);
                assert.ok(choices.includes(step.answer));
                assert.ok(choices.every((n) => n >= 0 && n <= Math.min(kind, 20)));
                assert.doesNotMatch(step.prompt + step.explanation, /undefined|NaN/);
                if (columns) {
                    const sum = step.line
                        .replaceAll('−', '-')
                        .replaceAll(' ', '')
                        .match(/[+-]?\d+/g)
                        .map(Number)
                        .reduce((a, b) => a + b);
                    assert.equal(sum, step.answer, step.line);
                }
            }
            const final = steps.at(-1).after;
            if (columns) assert.equal(final.result.toReversed().join(''), String(answer));
            else
                assert.equal(
                    final.filter((c) => ['blue', 'gold', 'mint'].includes(c)).length,
                    answer
                );
        }
    }
});

test('1000 减 408 先逐级换十，再从个位相减。回看前一步不会带出之后的答案', () => {
    const { steps } = arithmeticPlan({ kind: 1000, a: 1000, b: 408, minus: true });
    assert.deepEqual(
        steps.slice(0, 3).map((s) => s.after.top),
        [
            [0, 0, 10, 0],
            [0, 10, 9, 0],
            [10, 9, 9, 0]
        ]
    );
    assert.deepEqual(
        steps.map((s) => s.after.result),
        [[], [], [], [2], [2, 9], [2, 9, 5]]
    );
    assert.deepEqual(steps[0].before.top, [0, 0, 0, 1]);
    assert.equal(steps.length, 6);
    for (let i = 1; i < steps.length; i++) assert.deepEqual(steps[i].before, steps[i - 1].after);
});

test('连续进位、跨零退位、零和边界的每一步都能得到正确结果', () => {
    const sum = arithmeticPlan({ kind: 1000, a: 999, b: 1, minus: false });
    assert.deepEqual(
        sum.steps.map((s) => s.line),
        ['9 + 1', '9 + 0 + 1', '9 + 0 + 1']
    );
    for (const a of [0, 1, 10, 39, 90, 100, 209, 301, 499, 777, 905, 999, 1000]) {
        for (const minus of [false, true]) {
            const limit = minus ? a : 1000 - a;
            for (let b = 0; b <= limit; b++) {
                const { steps, answer } = arithmeticPlan({ kind: 1000, a, b, minus });
                assert.equal(
                    steps.at(-1).after.result.toReversed().join(''),
                    String(answer),
                    a + (minus ? '-' : '+') + b
                );
                assert.ok(
                    steps.every(
                        (s) => Number.isInteger(s.answer) && s.answer >= 0 && s.answer <= 19
                    )
                );
            }
        }
    }
});

test('自由跳题不会漏题，集星后才升关，最后一关优先回到未完成的关卡', () => {
    const keys = items.map((item) => item.key);
    const next = (at, stars) => practicePath(arithmeticCourse, at, stars).next;
    assert.equal(next(15, [keys[15]]).item, items[0]);
    assert.equal(next(0, [keys[0], keys[1]]).item, items[2]);
    const advance = next(15, keys.slice(0, 16));
    assert.equal(advance.item, items[16]);
    assert.equal(advance.label, '下一关 →');
    assert.ok(advance.notice);
    assert.equal(next(15, keys.slice(0, 17)).item, items[17]);
    assert.deepEqual(next(127, keys.slice(1)), { item: items[0], label: '继续闯关 →' });
    assert.equal(next(0, keys).item, items[1]);
    const restart = next(127, keys);
    assert.equal(restart.item, items[0]);
    assert.equal(restart.label, '从头再练 →');
    assert.ok(restart.notice);
});
