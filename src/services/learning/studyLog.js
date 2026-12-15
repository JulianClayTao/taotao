import { restoreTrip } from './trip.js';
import { calendarDay } from '../../utils/learning/coach.js';
import { makePlan, validPlan, summarizeWeek } from '../../utils/learning/studyPlan.js';

const prefix = 'taotao.learn.study.v1.';

function read(name, fallback) {
    try {
        return JSON.parse(localStorage.getItem(prefix + name)) ?? fallback;
    } catch {
        return fallback;
    }
}

function save(name, value) {
    try {
        localStorage.setItem(prefix + name, JSON.stringify(value));
        return true;
    } catch {
        return false;
    }
}

export function todayPlan(day = calendarDay()) {
    const data = read('daily', null);
    if (validPlan(data, day)) return data;
    return makePlan(restoreTrip(), day);
}

export function savePlan(plan) {
    if (!validPlan(plan, calendarDay())) return false;
    const saved = read('daily', null);
    if (validPlan(saved, plan.day) && saved.done > plan.done) return false;
    return save('daily', plan);
}

function readDay(day) {
    const data = read('day' + (day % 7), null);
    if (data?.day !== day || !Array.isArray(data.items)) return [];
    return data.items.filter((item) => {
        if (!item || typeof item.course !== 'string' || typeof item.key !== 'string') return false;
        return (
            typeof item.done === 'boolean' &&
            typeof item.helped === 'boolean' &&
            typeof item.independent === 'boolean'
        );
    });
}

// 七个日期轮换使用，离线也能记录。只写教材题号和完成状态，不保存用户输入和作品。
export function recordStudy(course, key, result, day = calendarDay()) {
    if (!['completed', 'guided', 'independent', 'retry'].includes(result)) return false;
    const items = readDay(day);
    const id = String(key);
    let item = items.find((row) => row.course === course && row.key === id);
    if (!item) {
        item = { course, key: id, done: false, helped: false, independent: false };
        items.push(item);
    }
    if (result === 'retry' || result === 'guided') item.helped = true;
    if (result !== 'retry') item.done = true;
    if (result === 'independent') item.independent = true;
    return save('day' + (day % 7), { day, items });
}

export function recentStudy(day = calendarDay()) {
    const records = [];
    for (let i = day - 6; i <= day; i++) {
        for (const item of readDay(i)) records.push({ ...item, day: i });
    }
    return summarizeWeek(records, day);
}

export function rememberCourse(id) {
    return save('course', id);
}

export function lastCourse() {
    return read('course', '');
}
