import test from 'node:test';
import assert from 'node:assert/strict';

import { rounds, islands } from '../src/config/adventure.js';
import { calendarDay } from '../src/utils/learning/coach.js';
import { stageKey } from '../src/services/learning/trip.js';
import { makePlan, validPlan, advancePlan } from '../src/utils/learning/studyPlan.js';
import {
    savePlan,
    todayPlan,
    lastCourse,
    recentStudy,
    recordStudy,
    resumeLesson,
    rememberCourse
} from '../src/services/learning/studyLog.js';

test('每日五题五个不同主题，错题优先，已过关的主题按各自进度升级', () => {
    const scores = {};
    for (const island of islands) scores[stageKey(0, island.id, island.stops.length - 1)] = rounds;
    const reviews = ['space', 'fruit', 'zoo', 'zoo'].map((id, round) => ({
        id,
        level: 0,
        stop: 0,
        round: round % rounds
    }));
    for (let day = 20000; day < 20100; day++) {
        const plan = makePlan({ scores, reviews }, day);
        assert.ok(validPlan(plan, day));
        assert.equal(new Set(plan.tasks.map((task) => task.id)).size, 5);
        assert.deepEqual(
            plan.tasks.slice(0, 2).map((task) => task.id),
            ['zoo', 'fruit']
        );
        assert.ok(plan.tasks.slice(2).every((task) => task.level === 1));
        assert.equal(advancePlan(plan, plan.tasks[2]), false);
        for (const item of plan.tasks) {
            assert.ok(advancePlan(plan, item));
            assert.equal(advancePlan(plan, item), false);
        }
        assert.equal(plan.done, 5);
        assert.equal(validPlan(plan, day + 1), false);
        assert.equal(validPlan({ ...plan, tasks: [null, ...plan.tasks.slice(1)] }, day), false);
    }
});

test('只保留七个本机日期，同一天同一题的重试和最终结果各计一次', () => {
    const memory = new Map();
    globalThis.localStorage = {
        getItem: (key) => memory.get(key) ?? null,
        setItem: (key, val) => memory.set(key, val)
    };
    for (let i = 0; i < 12; i++) recordStudy('coding', 1, 'independent', i);
    assert.equal(memory.size, 7);
    recordStudy('coding', 1, 'retry', 11);
    recordStudy('coding', 2, 'retry', 11);
    recordStudy('adventure', 3, 'guided', 11);
    recordStudy('adventure', 3, 'guided', 11);
    const week = recentStudy(11);
    assert.equal(week.helped, 3);
    assert.equal(week.pending, 1);
    assert.equal(week.done, 8);
    assert.equal(week.independent, 7);
    assert.equal(week.days.at(-1).count, 2);
    const plan = todayPlan();
    advancePlan(plan, plan.tasks[0]);
    assert.ok(savePlan(plan));
    assert.deepEqual(todayPlan(), plan);
    assert.equal(savePlan({ ...plan, done: 0 }), false);
    assert.equal(todayPlan(calendarDay() + 1).done, 0);
    assert.equal(savePlan({ ...plan, day: calendarDay() - 1 }), false);
    delete globalThis.localStorage;
    assert.equal(recordStudy('coding', 1, 'retry'), false);
    assert.equal(recentStudy().done, 0);
});

test('续学定位当前课题、站点与挑战，只使用已知路由，兼容旧科目和损坏的存档', () => {
    const memory = new Map();
    globalThis.localStorage = {
        getItem: (key) => memory.get(key) ?? null,
        setItem: (key, val) => memory.set(key, val)
    };
    const lesson = { id: 'reading', path: '/learn/reading' };
    try {
        assert.ok(
            rememberCourse('reading', {
                year: '4',
                topic: '两个版本',
                title: '两个版本',
                trip: '3',
                mode: 'challenge'
            })
        );
        assert.equal(lastCourse(), 'reading');
        assert.equal(resumeLesson(lesson).detail, '四年级 · 两个版本');
        assert.deepEqual(resumeLesson(lesson).path, {
            name: 'reading',
            query: { year: '4', topic: '两个版本', trip: '3', mode: 'challenge' }
        });
        const another = { id: 'english' };
        assert.equal(resumeLesson(another), another);
        rememberCourse('reading', { year: '12', title: '未知', topic: '未知' });
        assert.equal(resumeLesson(lesson), lesson);
        rememberCourse('reading');
        assert.equal(resumeLesson(lesson), lesson);
    } finally {
        delete globalThis.localStorage;
    }
    assert.equal(resumeLesson(lesson), lesson);
    assert.equal(rememberCourse('reading'), false);
});
