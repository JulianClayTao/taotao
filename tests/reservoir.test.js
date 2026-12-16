import test from 'node:test';
import assert from 'node:assert/strict';

import { capacity, trialNote, waterLevel } from '../src/utils/learning/reservoir.js';
import { laboratory } from '../src/config/curriculum/science.js';

test('供水、浇花和溢出总量守恒，空桶和满桶都不越界', () => {
    for (let start = 0; start <= capacity; start++) {
        for (let inlet = 0; inlet <= 4; inlet++) {
            for (let outlet = 0; outlet <= 4; outlet++) {
                for (let t = 0; t <= 6; t += 0.25) {
                    const { level, used, overflow } = waterLevel({ start, inlet, outlet }, t);
                    assert.ok(level >= 0 && level <= capacity);
                    assert.ok(used >= 0 && used <= outlet * t);
                    assert.ok(overflow >= 0);
                    assert.equal(used + level + overflow, start + inlet * t);
                }
            }
        }
    }
});

test('七个学段的两组可复现实验与课堂结论一致', () => {
    const levels = [
        [2, 4],
        [4, 6],
        [10, 8],
        [8, 5],
        [12, 12],
        [3, 0],
        [5, 8]
    ];
    for (const [year, units] of laboratory.entries()) {
        const unit = units.find((item) => item.lab === 'reservoir');
        const results = unit.trials.map((item) => waterLevel(item, item.beats));
        assert.deepEqual(
            results.map((row) => row.level),
            levels[year]
        );
        assert.ok(unit.trials.every((item) => !trialNote(item).includes('undefined')));
        if (year === 4) assert.equal(results[1].overflow, 6);
        if (year === 5) assert.equal(results[1].used, 13);
        if (year === 6) assert.equal(results[1].level - 2, 2 * (results[0].level - 2));
    }
});
