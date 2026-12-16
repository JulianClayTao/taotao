import { restoreTrip } from './trip.js';
import { calendarDay } from '../../utils/learning/coach.js';
import { years, validYear, lessonLink } from '../../config/curriculum/paths.js';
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

// 沿用原来的科目键。只记教材标识，不保存整条地址、答题内容和作品。
export function rememberCourse(id, place) {
    if (!save('course', id)) return false;
    return save('place', place ? { ...place, id } : null);
}

export function lastCourse() {
    return read('course', '');
}

export function resumeLesson(lesson) {
    const place = read('place', null);
    if (!lesson || place?.id !== lesson.id || !validYear(place.year)) return lesson;
    const { year, topic, trip, mode, title } = place;
    if (typeof title !== 'string' || !title || title.length > 60) return lesson;
    if (typeof topic !== 'string' || !topic || topic.length > 120) return lesson;

    const link = lessonLink(lesson.id, year, topic);
    if (typeof trip === 'string' && /^[0-4]$/.test(trip)) link.query.trip = trip;
    if (['challenge', 'review', 'work', 'create'].includes(mode)) link.query.mode = mode;
    return { ...lesson, path: link, detail: years[year] + ' · ' + title };
}
