import test from 'node:test';
import assert from 'node:assert/strict';

import { circuits } from '../src/config/circuits.js';
import { samples, experiments } from '../src/config/materialLabs.js';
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

test('材料实验按样品记星，同一材料在不同实验中有独立结果', () => {
    assert.equal(experiments.length, 4);
    const results = {};
    for (const { kind, items, options } of experiments) {
        assert.equal(items.length, 8);
        assert.equal(new Set(options).size, 2);
        const table = new Map();
        for (const { icon, yes, fact } of items) {
            assert.ok(samples[icon] && fact);
            assert.equal(typeof yes, 'boolean');
            table.set(samples[icon], yes);
        }
        assert.equal(table.size, items.length);
        assert.equal(new Set(table.values()).size, 2);
        results[kind] = table;
    }
    assert.equal(results.magnet.get('裸铜线'), false);
    assert.equal(results.wire.get('裸铜线'), true);
    assert.equal(results.float.get('软木塞'), true);
    assert.equal(results.mix.get('软木塞'), false);
});
