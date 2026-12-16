import test from 'node:test';
import assert from 'node:assert/strict';

import { mixedCourse, remainderCourse } from '../src/config/operations.js';
import { mixedSteps, quizOptions, remainderPlan } from '../src/utils/learning/operationPlan.js';

test('每道有余数除法满足验算规则，应用题按场景处理不满的一组', () => {
    assert.equal(new Set(remainderCourse.items.map((item) => item.key)).size, 64);
    for (const item of remainderCourse.items) {
        const { total, divisor, context } = item;
        const { quotient, rest, steps } = remainderPlan(item);
        assert.equal(quotient * divisor + rest, total);
        assert.ok(rest >= 0 && rest < divisor);
        if (context === 'boat') assert.equal(steps.at(-1).answer, Math.ceil(total / divisor));
        if (context === 'box') assert.equal(steps.at(-1).answer, Math.floor(total / divisor));
    }
});

test('四则混合题先做括号和乘除，同级按从左到右，每步保留前后状态', () => {
    const expected = [
        9, 7, 3, 8, 14, 13, 11, 62, 12, 12, 2, 10, 24, 2, 14, 81, 8, 14, 4, 14, 26, 2, 58, 8, 10, 7,
        11, 1, 18, 22, 54, 91, 10, 3, 9, 4, 9, 6, 63, 56, 10, 22, 16, 26, 51, 6, 49, 75, 10, 4, 6,
        36, 13, 20, 6, 72, 19, 33, 26, 29, 70, 24, 100, 250
    ];
    assert.equal(mixedCourse.items.length, expected.length);
    for (const [i, item] of mixedCourse.items.entries()) {
        const steps = mixedSteps(item.key);
        assert.equal(steps.at(-1).answer, expected[i], item.key);
        let expression = item.key;
        for (const step of steps) {
            assert.equal(step.before.join(''), expression);
            assert.ok(Number.isInteger(step.answer) && step.answer >= 0);
            assert.equal(new Set(quizOptions(step.answer)).size, 3);
            expression = step.after.replaceAll(' ', '');
        }
    }
    assert.equal(mixedSteps('(8+4)×(9−6)')[0].line, '8 + 4');
    assert.equal(mixedSteps('8÷2×3')[0].line, '8 ÷ 2');
});
