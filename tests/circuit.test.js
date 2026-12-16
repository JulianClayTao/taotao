import test from 'node:test';
import assert from 'node:assert/strict';

import { circuits } from '../src/config/circuits.js';
import { litBulbs } from '../src/utils/learning/circuit.js';

test('电路实验按串联、并联和总开关判断灯泡通断', () => {
    const states = [0, 1, 2, 3, 4, 5, 6, 7];
    assert.deepEqual(
        states.map((value) => litBulbs('master', value)),
        [0, 0, 0, 1, 0, 2, 0, 3]
    );
    assert.deepEqual(
        states.map((value) => litBulbs('parallel', value)),
        [0, 0, 1, 1, 2, 2, 3, 3]
    );
    assert.deepEqual(
        states.slice(0, 4).map((value) => litBulbs('series', value)),
        [0, 0, 0, 1]
    );
    for (const { kind, start, goal, states: solutions } of circuits) {
        assert.notEqual(litBulbs(kind, start), goal);
        const valid = states.filter((value) => litBulbs(kind, value) === goal);
        assert.ok(valid.length);
        if (solutions) assert.ok(solutions.every((value) => valid.includes(value)));
    }
});
