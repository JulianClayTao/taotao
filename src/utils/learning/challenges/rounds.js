import { logicTasks, paintTasks, routeTasks, memoryTasks } from './games.js';
import { mailTasks, soundTasks, verseTasks } from './language.js';
import { fieldTasks, scienceTasks } from './discoveryTasks.js';
import { shuffled } from '../../games/session.js';
import { challengePaths } from '../../../config/challengePaths.js';

export const stageSize = 5;
const makers = {
    pinyin: soundTasks,
    poetry: verseTasks,
    nature: fieldTasks,
    science: scienceTasks,
    adventure: memoryTasks,
    playground: logicTasks,
    painting: paintTasks,
    coding: routeTasks,
    typing: mailTasks
};

function restore(keys, saved) {
    const valid = new Set(keys);
    const keep = (list) =>
        Array.isArray(list) ? [...new Set(list.filter((key) => valid.has(key)))] : [];
    return { review: keep(saved?.review), seen: keep(saved?.seen) };
}

export function createCourse(course) {
    const tasks = new Map();
    const chapters = challengePaths[course].map((name, level) => {
        const items = makers[course](level);
        const keys = items.map((item) => {
            const key = level + '-' + item.id;
            tasks.set(key, { ...item, key, level });
            return key;
        });
        return { id: String(level), name, keys, restore };
    });
    return { tasks, chapters };
}

export function chooseRound(mode, chapter, entry, stage) {
    const { keys } = chapter;
    if (mode === 'stage') return keys.slice(stage * stageSize, (stage + 1) * stageSize);
    if (mode === 'review') return shuffled(entry.review).slice(0, stageSize);
    const unseen = keys.filter((key) => !entry.seen.includes(key));
    // 先抽没做过的题。跨轮时用最早出现的题补足，避免上一轮的题马上重现。
    const old = entry.seen.slice(0, Math.max(10 - unseen.length, entry.seen.length - 10));
    return [...shuffled(unseen), ...shuffled(old)].slice(0, 10);
}

export function rememberTask(entry, key) {
    entry.seen = [...entry.seen.filter((value) => value !== key), key];
}

export function recordResult(entry, key, independent) {
    if (independent) entry.review = entry.review.filter((item) => item !== key);
    else if (!entry.review.includes(key)) entry.review.push(key);
}

// 两种原色调配时先后均可；其他任务按顺序一步步回答。
export function targetsFor(task, answers) {
    if (task.unordered) return task.parts.filter((part) => !answers.includes(part));
    return [task.steps[answers.length].answer];
}
