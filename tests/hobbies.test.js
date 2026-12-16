import test from 'node:test';
import assert from 'node:assert/strict';

import {
    period,
    gearTurns,
    weaveRows,
    trialLabel,
    validDraft,
    gearOutline,
    trialResult
} from '../src/utils/learning/hobbies.js';
import { paths, years, outcomes } from '../src/config/curriculum/paths.js';
import { hobbies } from '../src/config/curriculum/hobbies.js';
import { routeYears } from '../src/utils/learning/curriculum.js';

test('摆长扩大四倍周期加倍，同样摆长只换轻重不改变周期', () => {
    assert.equal(period(64), 2 * period(16));
    assert.ok(Math.abs(period(36) - 1.5 * period(16)) < 1e-12);
    assert.equal(period(25).toFixed(2), '1.00');
    assert.equal(period(64).toFixed(2), '1.60');
    assert.equal(trialResult('swing', [25, 1]), trialResult('swing', [25, 2]));
});

test('外啮合转向相反，速度和齿数成反比，示意图为每个齿生成四个顶点', () => {
    assert.equal(gearTurns([12, 12, -1]), 1);
    assert.equal(gearTurns([12, 24, 1]), -0.5);
    assert.equal(gearTurns([18, 12, 2]), -3);
    assert.equal(gearTurns([12, 18, 3]), gearTurns([24, 36, 3]));
    for (const count of [12, 18, 24, 36]) {
        const path = gearOutline(count);
        assert.equal(path.split(' ').length, count * 4);
        assert.ok(path.split(/[ ,]/).map(Number).every(Number.isFinite));
    }
});

test('每个学段都有四个可完成的任务，每次实验只用界面能选择的条件', () => {
    assert.equal(hobbies.length, years.length);
    const chapters = routeYears('hobbies');
    for (const [grade, units] of hobbies.entries()) {
        assert.equal(outcomes[grade].length, paths.length);
        assert.deepEqual(
            units.map((unit) => unit.kind),
            ['swing', 'gear', 'loom', 'flight']
        );
        assert.deepEqual(
            chapters[grade].keys,
            units.map((unit) => unit.title)
        );
        for (const unit of units) {
            if (unit.pattern) {
                assert.ok(validDraft(unit, { code: unit.pattern }));
                assert.ok(unit.pattern.length >= 4 && unit.pattern.length <= 8);
                continue;
            }
            const [first, second] = unit.trials;
            assert.notDeepEqual(first, second);
            for (const settings of unit.trials) {
                const [a, b, n] = settings;
                if (unit.kind === 'swing') {
                    assert.ok([16, 25, 36, 64].includes(a));
                    assert.ok([1, 2].includes(b));
                } else {
                    assert.ok([12, 18, 24, 36].includes(a));
                    assert.ok([12, 18, 24, 36].includes(b));
                    assert.ok([-1, 1, 2, 3].includes(n));
                }
                assert.doesNotMatch(trialLabel(unit.kind, settings), /NaN|undefined/);
                assert.doesNotMatch(trialResult(unit.kind, settings), /NaN|undefined/);
            }
        }
    }
});

test('编织第一行和卡片一致，交替、错位与折返分别生效', () => {
    const simple = weaveRows('1010', 0);
    assert.deepEqual(simple[0], [1, 0, 1, 0]);
    assert.deepEqual(simple[1], [0, 1, 0, 1]);
    const twill = weaveRows('11001100', 4);
    assert.equal(twill[1].join(''), '01100110');
    const diamond = weaveRows('10011001', 5);
    assert.deepEqual(diamond[1], diamond.at(-2));
    assert.deepEqual(diamond[0], diamond.at(-1));
});

test('恢复创作时按课题检查长度和取值，忽略错误类型与年级，保留文字笔记', () => {
    const chapter = routeYears('hobbies')[0];
    const [a, b, c, d] = chapter.keys;
    const stored = chapter.restore(chapter.keys, {
        records: {
            [a]: { draft: { code: '0101' }, scratch: '0010' },
            [b]: { evidence: ['第一组', 1] },
            [c]: { draft: { code: '0122' }, scratch: '0009', note: '留住我的笔记' },
            [d]: { draft: { code: '1240', kind: 'loom', grade: 6 }, scratch: '0124' }
        }
    });
    assert.deepEqual(stored.records[a], {});
    assert.deepEqual(stored.records[b].evidence, ['第一组']);
    assert.deepEqual(stored.records[c], { note: '留住我的笔记' });
    assert.equal(stored.records[d].scratch, '0124');
    assert.deepEqual(stored.records[d].draft, { code: '1240', grade: 0, kind: 'flight' });
    assert.equal(validDraft(chapter.units[3], { code: '1555' }), false);
    assert.equal(validDraft(chapter.units[3], { code: '12345' }), false);
});
