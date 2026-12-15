import test from 'node:test';
import assert from 'node:assert/strict';

import {
    moves,
    notes,
    tunes,
    scales,
    gardens,
    mosaics,
    weights
} from '../src/config/playground.js';
import { walk, mirrorIndex } from '../src/utils/learning/playground.js';

test('每种玩法有三组，每组六个不同的挑战', () => {
    for (const tasks of [gardens, scales, mosaics, tunes]) {
        assert.equal(tasks.length, 18);
        assert.equal(new Set(tasks.map((task) => JSON.stringify(task))).size, 18);
    }
});

test('每张地图都有一条不超过指令上限、采齐胡萝卜并回家的路线', () => {
    // 每个字符串是一条可行路线，依次用左、上、下、右的指令编号。
    const paths = [
        '333',
        '11333',
        '32332',
        '0220011',
        '113323',
        '2200102',
        '33223311',
        '11100220011',
        '113022333113',
        '0220003323',
        '2200110022',
        '23311220010022',
        '33222033331112222',
        '33133111302220011100',
        '11002211332233311',
        '22000001122332200',
        '311332211133',
        '311011333223311'
    ];
    for (const [index, garden] of gardens.entries()) {
        assert.ok(garden.every((row) => row.length === garden[0].length));
        assert.equal(garden.join('').split('S').length, 2);
        assert.equal(garden.join('').split('H').length, 2);
        const steps = [...paths[index]].map((i) => moves[i]);
        assert.ok(steps.length <= 32);
        const result = walk(garden, steps);
        assert.ok(result.home);
        assert.equal(result.collected.size, Math.floor(index / 6) + 1);
        assert.equal(result.collected.size, garden.join('').split('C').length - 1);
    }
});

test('小溪和边界挡住小兔，绕回同一格不重复采摘', () => {
    const board = ['SC~', '..H'];
    const [left, up, down, right] = moves;
    assert.deepEqual(walk(board, [left]).route, [0]);
    assert.ok(walk(board, [up]).error);
    assert.ok(walk(board, [right, right]).error);
    assert.deepEqual(walk(board, [right, right, down]).route, [0, 1]);
    const result = walk(board, [right, left, right, down, right]);
    assert.equal(result.home, true);
    assert.equal(result.collected.size, 1);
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
