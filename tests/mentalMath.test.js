import test from 'node:test';
import assert from 'node:assert/strict';

import { strategies, mentalCourse } from '../src/config/mentalMath.js';
import { mentalPlan, mentalChoices } from '../src/utils/learning/mentalPlan.js';

test('每种心算方法都有八个独立练习，算式、分步、摆珠和最后答案一致', () => {
    const ids = new Set();
    for (const topic of strategies) {
        const cards = mentalCourse.items.filter((item) => item.kind === topic.kind);
        assert.equal(cards.length, 8);
        for (const item of cards) {
            assert.ok(!ids.has(item.key));
            ids.add(item.key);
            const { expression, answer, steps } = mentalPlan(item);
            const [a, b, c = 0] = item.values;
            const minus = ['back', 'level', 'missing', 'break'].includes(item.kind);
            assert.equal(answer, minus ? a - b : a + b + c, expression);
            for (const step of steps) {
                assert.ok(step.explanation && !step.explanation.includes('undefined'));
                assert.ok(step.before.length <= 20 && step.after.length <= 20);
                const choices = mentalChoices(step.answer);
                assert.equal(new Set(choices).size, 3);
                assert.ok(choices.includes(step.answer));
                assert.ok(choices.every((n) => Number.isInteger(n) && n >= 0 && n <= 20));
                const line = step.line.includes('□')
                    ? step.line.replace('□', step.answer)
                    : step.line + ' = ' + step.answer;
                const [left, right] = line.split(' = ');
                const value = (part) =>
                    part.split(' ').reduce((v, t, i, list) => {
                        if (i % 2) return v;
                        return v + (list[i - 1] === '−' ? -Number(t) : Number(t));
                    }, 0);
                assert.equal(value(left), value(right), line);
            }
            const visible = steps
                .at(-1)
                .after.filter((color) => ['blue', 'gold', 'mint'].includes(color));
            assert.equal(visible.length, answer);
        }
    }
    assert.equal(ids.size, 64);
});

test('同一道退位减法可选择平十和破十两条路径', () => {
    const ways = ['level', 'break'].map((kind) => mentalPlan({ kind, values: [13, 5] }));
    assert.deepEqual(
        ways.map((plan) => plan.steps.map((step) => step.answer)),
        [
            [3, 2, 8],
            [3, 5, 8]
        ]
    );
});
