import test from 'node:test';
import assert from 'node:assert/strict';

import { gradeBooks, gradeCourse, difficulties } from '../src/config/primaryMath.js';
import { gradeRound, gradeTasks, gradeVoice } from '../src/utils/learning/gradePlan.js';
import { readLesson, saveLesson } from '../src/services/learning/lessonLog.js';
import { restorePractice } from '../src/utils/learning/practice/bank.js';

test('启蒙和六个年级的课程都有三个层次、解题过程和唯一标识', () => {
    assert.equal(gradeBooks.length, 7);
    assert.equal(new Set(gradeTasks.map((item) => item.key)).size, gradeTasks.length);
    for (const book of gradeBooks) {
        assert.ok(book.lessons.length >= 16);
        for (const { title, tip, tasks } of book.lessons) {
            assert.ok(title && tip);
            assert.equal(tasks.length, difficulties.length);
            assert.equal(new Set(tasks.map(([q, , , v]) => q + v)).size, tasks.length);
        }
    }
    for (const item of gradeTasks) {
        const { question, options, reason, visual } = item;
        assert.ok(question && reason && visual);
        assert.equal(options.length, 3);
        assert.equal(new Set(options).size, 3);
        assert.ok(options.every((value) => value.length));
        assert.ok(gradeVoice(item, options).includes('。'));
    }
});

test('五题闯关按年级与难度选课，未得星的主题优先且不重复', () => {
    for (const [grade] of gradeBooks.entries()) {
        for (const [level] of difficulties.entries()) {
            const all = gradeTasks.filter((item) => item.grade === grade && item.level === level);
            const stars = all.slice(0, -3).map((item) => item.key);
            const round = gradeRound(grade, level, stars);
            assert.equal(round.length, 5);
            assert.equal(new Set(round).size, 5);
            assert.ok(round.every((item) => all.includes(item)));
            assert.ok(round.slice(0, 3).every((item) => !stars.includes(item.key)));
        }
    }
});

test('新目录不覆盖原有池塘位置，错题和星星可以共存并自动清理失效记录', () => {
    const chapters = [
        { id: gradeCourse, keys: gradeTasks.map((task) => task.key), restore: restorePractice },
        { id: '小鸭池塘', keys: ['游来', '游走'] }
    ];
    let data = JSON.stringify({
        active: '小鸭池塘',
        sections: { 小鸭池塘: { at: '游走', stars: ['游来'] } }
    });
    globalThis.localStorage = {
        getItem: () => data,
        setItem: (_, value) => {
            data = value;
        }
    };
    const { progress } = readLesson('numbers', chapters);
    assert.equal(progress.active, '小鸭池塘');
    assert.equal(progress.sections.小鸭池塘.at, '游走');
    assert.deepEqual(progress.sections.小鸭池塘.stars, ['游来']);
    const entry = progress.sections[gradeCourse];
    assert.deepEqual(entry.review, []);
    entry.review.push(entry.at, entry.at, '旧题');
    entry.stars.push(entry.at);
    assert.ok(saveLesson('numbers', progress));
    const restored = readLesson('numbers', chapters).progress.sections[gradeCourse];
    assert.deepEqual(restored.review, restored.stars);
    assert.equal(restored.review.length, 1);
});

test('图示与算式一致，通分不改变原来每条纸带的涂色占比', () => {
    for (const task of gradeTasks) {
        if (!Array.isArray(task.visual)) continue;
        const [kind, a, b, c, d, whole] = task.visual;
        if (kind === 'compare') {
            assert.equal(whole % b, 0);
            assert.equal(whole % d, 0);
            assert.ok(a <= b && c <= d);
            assert.ok(gradeVoice(task, []).includes(b + '分之' + a));
        }
        if (kind === 'balance') {
            assert.equal(a * Number(task.options[0]) + b, c);
            assert.ok(gradeVoice(task, []).includes('等于' + c));
        }
        if (kind === 'parts') assert.ok(a >= 0 && a <= b);
        if (kind === 'clock') assert.ok(a >= 1 && a <= 12 && b >= 0 && b < 60);
        if (kind === 'grid') assert.ok(a > 0 && b > 0);
    }
});
