import test from 'node:test';
import assert from 'node:assert/strict';

import {
    gardenGoal,
    gardenStats,
    restoreGarden,
    gardenFeedback
} from '../src/utils/learning/garden.js';
import { routeYears } from '../src/utils/learning/curriculum.js';

test('七个学段的两版花园各有可行解，错误布局有反馈，年级目标互不混淆', () => {
    for (const [grade, chapter] of routeYears('projects').entries()) {
        const { park } = chapter.units.at(-1);
        const size = park.width * park.height;
        const plans = park.goals.map(
            ([a, b, c]) =>
                '1'.repeat(a) + '2'.repeat(b) + '3'.repeat(c) + '0'.repeat(size - a - b - c)
        );
        for (const [i, goal] of park.goals.entries()) {
            assert.ok(gardenGoal(grade, goal));
            assert.equal(gardenFeedback(grade, goal, gardenStats(plans[i])), '');
            assert.ok(gardenFeedback(grade, goal, gardenStats(plans[1 - i])));
            assert.ok(gardenFeedback(grade, goal, gardenStats('0'.repeat(size))));
        }
        const saved = restoreGarden(park, { plans: [plans[0], '9'.repeat(size)] });
        assert.deepEqual(saved.plans, [plans[0], '0'.repeat(size)]);
        assert.equal(restoreGarden(park, { plans: [null, '11'] }), undefined);
        if (grade === 4)
            assert.deepEqual(
                plans.map((p) => gardenStats(p).cups),
                [14, 14]
            );
        if (grade === 6)
            assert.deepEqual(
                plans.map((p) => gardenStats(p).cups),
                [16, 14]
            );
    }
});
