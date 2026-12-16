import test from 'node:test';
import assert from 'node:assert/strict';

import { gradeTasks } from '../src/utils/learning/gradePlan.js';
import { mixedSteps } from '../src/utils/learning/operationPlan.js';
import {
    practiceSet,
    practiceItem,
    rememberDraw,
    variantCount,
    resolveReview,
    restorePractice
} from '../src/utils/learning/practice/bank.js';
import { arithmeticPlan } from '../src/utils/learning/arithmeticPlan.js';

const byKey = new Map(gradeTasks.map((item) => [item.key, item]));
const signature = ({ visual, question }) => JSON.stringify([visual, question]);
const equals = (text) => Number(text.replace('−', '-'));

test('112个主题逐课检查例题和随机题，三档都可连续抽出20道不同练习', () => {
    assert.equal(gradeTasks.length, 336);
    const all = new Set();
    const seen = new Map();
    for (const task of gradeTasks) {
        const key = task.grade + '-' + task.title;
        if (!seen.has(key)) seen.set(key, new Set());
        const variants = seen.get(key);
        for (const item of [
            task,
            ...Array.from({ length: variantCount }, (_, i) => practiceItem(task, i))
        ]) {
            const tag = JSON.stringify([key, item.level, item.index, item.question, item.visual]);
            assert.ok(!variants.has(signature(item)), tag);
            variants.add(signature(item));
            assert.ok(!all.has(signature(item)), tag);
            all.add(signature(item));
            assert.equal(item.options.length, 3, tag);
            assert.equal(new Set(item.options).size, 3, tag);
            assert.ok(item.reason && item.tip && item.question && item.visual, tag);
            assert.doesNotMatch(JSON.stringify(item), /NaN|undefined|Infinity|\d+\.\d{6,}/, tag);
            assert.deepEqual(resolveReview(item.reviewId ?? item.key, byKey), item, tag);
            if (item.title === '质数与合数' && item.level < 2 && item.reviewId) {
                const isPrime = item.options.map(Number).map((value) => {
                    for (let k = 2; k < value; k++) if (value % k === 0) return false;
                    return value > 1;
                });
                assert.deepEqual(isPrime, [!item.level, !!item.level, !!item.level], tag);
            }
            if (!Array.isArray(item.visual)) continue;
            const [kind, a, b, c, d, whole] = item.visual;
            const answer = equals(item.options[0]);
            if (kind === 'compare') {
                assert.equal(whole % b, 0, tag);
                assert.equal(whole % d, 0, tag);
                assert.ok(a <= b && c <= d, tag);
            }
            if (kind === 'column') {
                const plan = arithmeticPlan({ kind: 1000, a, b, minus: c === '−' });
                const written = plan.steps.at(-1).after.result;
                assert.equal(Number(written.slice().reverse().join('')), answer, tag);
            }
            if (kind === 'order') {
                const steps = mixedSteps(a);
                if (Number.isFinite(answer)) assert.equal(Number(steps.at(-1).after), answer, tag);
                else assert.equal(steps[0].line.replaceAll(' ', ''), item.options[0], tag);
            }
            if (kind === 'balance') {
                assert.ok(a <= 4, tag);
                assert.equal(answer * a + b, c, tag);
            }
            if (kind === 'parts') assert.ok(a >= 0 && a <= b, tag);
            if (kind === 'angle') assert.ok(a >= 0 && a + (b ?? 0) <= 180, tag);
            if (kind === 'groups') {
                assert.ok(a >= 1 && b >= 1 && (c ?? 0) < a, tag);
                if (item.title === '有余数') {
                    assert.ok(c > 0, tag);
                    const full = item.reviewId ? String(b) : b + '余' + c;
                    assert.equal(
                        item.options[0],
                        [String(c), full, String(b + 1)][item.level],
                        tag
                    );
                }
            }
            if (kind === 'point')
                assert.ok(
                    item.visual.slice(1).every((x) => x >= 1 && x <= 5),
                    tag
                );
            if (kind === 'bridge' && item.reviewId)
                assert.equal(answer, a + b - (item.level === 2 ? 3 : 0), tag);
            if (kind === 'break' && item.reviewId)
                assert.equal(answer, a - b + (item.level === 2 ? 4 : 0), tag);
            if (kind === 'ruler') assert.ok(a >= 0 && b > a && b <= 10, tag);
            if (kind === 'balls') assert.ok(a + b <= 8, tag);
            if (kind === 'bars') assert.ok(Math.max(a, b, c) <= 8, tag);
            if (kind === 'axis') assert.ok(Math.abs(a + (b ?? 0)) <= 5, tag);
        }
    }
    assert.equal(all.size, 7056);
    assert.equal(seen.size, 112);
    for (const entries of seen.values()) assert.equal(entries.size, 63);
});

test('本课练习两轮题号不重复，出过的题与待复习题分别保留，清除失效数据', () => {
    const task = gradeTasks[0];
    const draws = {};
    const round = practiceSet(task, draws);
    for (const item of round) rememberDraw(draws, item.key, item.index);
    const review = [task.key, round[2].reviewId];
    const old = {
        draws,
        review: [...review, review[0], null, '错课', task.key + '#20', task.key + '#01']
    };
    const restored = restorePractice([...byKey.keys()], JSON.parse(JSON.stringify(old)));
    assert.deepEqual(restored.review, review);
    assert.deepEqual(resolveReview(restored.review[1], byKey), round[2]);
    assert.deepEqual(restored.draws, draws);
    const next = practiceSet(task, restored.draws);
    assert.equal(new Set([...round, ...next].map((item) => item.index)).size, 20);
    for (const item of next) rememberDraw(draws, task.key, item.index);
    const again = practiceSet(task, draws);
    assert.equal(new Set([...next, ...again].map((item) => item.index)).size, 20);
    assert.equal(practiceSet(task, draws, 1).length, 1);
    assert.equal(resolveReview(task.key + '#100', byKey), undefined);
});
