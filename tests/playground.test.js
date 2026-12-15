import test from 'node:test';
import assert from 'node:assert/strict';

import { notes, tunes, scales, mosaics, weights } from '../src/config/playground.js';
import { mirrorIndex } from '../src/utils/learning/playground.js';

test('每种玩法有三组，每组六个不同的挑战', () => {
    for (const tasks of [scales, mosaics, tunes]) {
        assert.equal(tasks.length, 18);
        assert.equal(new Set(tasks.map((task) => JSON.stringify(task))).size, 18);
    }
});

test('天平每关在可选种类、盘子容量和个数限制下都能配平', () => {
    for (const { goal, exclude, count } of scales) {
        const choices = weights.filter((_, i) => i !== exclude);
        let sums = new Set([0]);
        for (let n = 1; n <= 8; n++) {
            sums = new Set([...sums].flatMap((sum) => choices.map((w) => w + sum)));
            if (count === n || (!count && sums.has(goal))) break;
        }
        assert.ok(sums.has(goal));
    }
});

test('对称拼图左右或上下翻转两次可重合，所有颜色都可选', () => {
    assert.equal(mirrorIndex(['012', '345'], false, 0), 2);
    assert.equal(mirrorIndex(['012', '345'], true, 0), 3);
    for (const [i, { rows }] of mosaics.entries()) {
        const horizontal = i >= 12;
        assert.ok(rows.every((row) => row.length === rows[0].length));
        const colors = new Set(rows.join(''));
        for (let ink = 1; ink <= 3; ink++) {
            assert.equal(colors.has(String(ink)), ink <= Math.floor(i / 6) + 1);
        }
        for (const index of [...rows.join('')].keys()) {
            const other = mirrorIndex(rows, horizontal, index);
            assert.equal(mirrorIndex(rows, horizontal, other), index);
        }
    }
});

test('节拍按难度递增，只有挑战组需要留空拍', () => {
    const playable = notes.map((note) => String(note.number));
    for (const [i, tune] of tunes.entries()) {
        assert.equal(tune.length, 4 + 2 * Math.floor(i / 6));
        assert.equal(tune.includes('0'), i >= 12);
        assert.ok([...tune].every((n) => n === '0' || playable.includes(n)));
    }
});
