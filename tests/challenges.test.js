import test from 'node:test';
import assert from 'node:assert/strict';

import { moves } from '../src/config/coding.js';
import { challengePaths } from '../src/config/challengePaths.js';
import { evaluateRun, traceProgram } from '../src/utils/learning/program.js';
import { pinyinKeys } from '../src/utils/learning/keyboard.js';
import {
    stageSize,
    targetsFor,
    chooseRound,
    createCourse,
    recordResult,
    rememberTask
} from '../src/utils/learning/challenges/rounds.js';

test('逐关验证九门课的题号、选项、拼合结果和全部行走轨迹', () => {
    let total = 0;
    let rounds = 0;
    for (const course of Object.keys(challengePaths)) {
        const { tasks, chapters } = createCourse(course);
        assert.equal(chapters.length, 3);
        const keys = chapters.flatMap((c) => c.keys);
        assert.equal(keys.length, tasks.size);
        for (const chapter of chapters) {
            const count = Math.ceil(chapter.keys.length / stageSize);
            rounds += count;
            const series = Array.from({ length: count }, (_, index) =>
                chooseRound('stage', chapter, {}, index)
            );
            assert.deepEqual(series.flat(), chapter.keys);
            assert.ok(chapter.keys.length >= 10);
        }
        for (const item of tasks.values()) {
            total++;
            const { kind, steps } = item;
            assert.ok(item.fact && item.tip && item.prompt && steps.length, item.key);
            assert.doesNotMatch(JSON.stringify(item), /undefined|NaN/);
            const answers = [];
            for (const step of steps) {
                assert.equal(new Set(step.choices).size, step.choices.length);
                assert.ok(step.choices.includes(step.answer), item.key);
                if (kind === 'verse') assert.ok(step.choices.length >= 3, item.key);
                assert.ok(targetsFor(item, answers).includes(step.answer));
                answers.push(step.answer);
            }
            if (kind === 'sound') assert.ok(item.tone >= 0 && item.tone < 4);
            if (kind === 'sound' && item.symbol === '狮' && item.level === 1)
                assert.deepEqual(answers, ['shī', '一声']);
            if (kind === 'type')
                assert.equal(answers.join(''), pinyinKeys(item.spelling.replace(' ', '')));
            if (kind === 'verse')
                assert.equal(answers.join(''), item.blanks.map((i) => item.chars[i]).join(''));
            if (kind === 'route') {
                const frames = traceProgram(
                    item.map,
                    answers.map((a) => moves.findIndex((m) => m.arrow === a))
                );
                assert.equal(evaluateRun(item.map, frames, 0), '', item.key);
                assert.deepEqual(
                    item.trail.slice(1),
                    frames.map((f) => f.at)
                );
            }
            if (item.unordered) assert.deepEqual(targetsFor(item, [answers[1]]), [answers[0]]);
            if (kind === 'shadow') assert.equal(item.height, item.size * item.ratio);
            if (kind === 'pattern')
                assert.deepEqual(answers, item.visible.slice(0, answers.length));
            if (kind === 'memory') assert.equal(new Set(answers).size, answers.length);
        }
    }
    assert.equal(total, 1950);
    assert.equal(rounds, 402);
});

test('新内容优先、只记录已展示题和原题重练，过滤损坏的存档', () => {
    for (const course of Object.keys(challengePaths)) {
        for (const chapter of createCourse(course).chapters) {
            const { keys, restore } = chapter;
            const entry = restore(keys, { seen: 1, review: ['old', null] });
            for (let i = 0; i < Math.ceil(keys.length / 10); i++) {
                const batch = chooseRound('random', chapter, entry);
                assert.equal(new Set(batch).size, 10);
                for (const key of batch) {
                    if (entry.seen.length < keys.length) assert.ok(!entry.seen.includes(key));
                    rememberTask(entry, key);
                }
            }
            assert.equal(entry.seen.length, keys.length);
            recordResult(entry, keys[0], false);
            recordResult(entry, keys[0], false);
            assert.deepEqual(chooseRound('review', chapter, restore(keys, entry)), [keys[0]]);
            recordResult(entry, keys[0], true);
            assert.deepEqual(entry.review, []);
        }
    }
});
