import test from 'node:test';
import assert from 'node:assert/strict';

import { pondRound } from '../src/utils/learning/pondRound.js';

test('池塘三档加减都在十格内，猜变化问差值，正确答案唯一', () => {
    for (const adding of [true, false]) {
        for (let level = 0; level < 3; level++) {
            const limit = level === 0 ? 5 : 10;
            for (let n = 0; n < 200; n++) {
                const { start, change, result, answer, choices } = pondRound(
                    adding,
                    level,
                    n === 0
                );
                assert(start > 0 && start <= limit);
                assert(change > 0 && change <= limit);
                assert(result >= 0 && result <= limit);
                assert.equal(result, adding ? start + change : start - change);
                assert.equal(answer, level === 2 ? change : result);
                assert.equal(new Set(choices).size, 3);
                assert(choices.includes(answer));
                assert(choices.every((i) => i >= 0 && i <= limit));
            }
        }
    }
});
