import { levels, rounds, islands } from '../../config/adventure.js';
import { stageKey, reviewKey } from '../../services/learning/trip.js';

export const dailySize = 5;

// 每天固定五个不同主题，先补最近的错题。各岛按已完成的整档进度调高难度。
export function makePlan(trip, day) {
    const tasks = [];
    const covered = new Set();
    for (const item of [...trip.reviews].reverse()) {
        if (covered.has(item.id)) continue;
        tasks.push({ ...item, review: true });
        covered.add(item.id);
        if (tasks.length === 2) break;
    }
    for (let i = 0; i < islands.length && tasks.length < dailySize; i++) {
        const island = islands[(day + i * 3) % islands.length];
        if (covered.has(island.id)) continue;
        let level = 0;
        while (level < levels.length - 1) {
            const last = stageKey(level, island.id, island.stops.length - 1);
            if (trip.scores[last] !== rounds) break;
            level++;
        }
        const size = island.stops.length * rounds;
        const index = (day * 5 + i) % size;
        tasks.push({
            id: island.id,
            level,
            stop: Math.floor(index / rounds),
            round: index % rounds
        });
        covered.add(island.id);
    }
    return { day, tasks, done: 0 };
}

export function validPlan(plan, day) {
    if (plan?.day !== day || !Array.isArray(plan.tasks)) return false;
    if (plan.tasks.length !== dailySize || !Number.isInteger(plan.done)) return false;
    if (plan.done < 0 || plan.done > dailySize) return false;
    const ids = new Set();
    for (const task of plan.tasks) {
        if (!task || typeof task !== 'object') return false;
        const entry = islands.find((item) => item.id === task.id);
        if (!entry || ids.has(task.id)) return false;
        if (!Number.isInteger(task.level) || !levels[task.level]) return false;
        if (!Number.isInteger(task.stop) || !entry.stops[task.stop]) return false;
        if (!Number.isInteger(task.round) || task.round < 0 || task.round >= rounds) return false;
        ids.add(task.id);
    }
    return true;
}

export function advancePlan(plan, item) {
    const next = plan.tasks[plan.done];
    if (!next || reviewKey(next) !== reviewKey(item)) return false;
    plan.done++;
    return true;
}

// 同一题同一天只统计一次，单独保留曾经答错或用过提示的标记。
export function summarizeWeek(records, day) {
    const days = Array.from({ length: 7 }, (_, i) => ({ day: day - 6 + i, count: 0 }));
    const subjects = new Map();
    let independent = 0;
    let helped = 0;
    let done = 0;
    let pending = 0;
    for (const item of records) {
        const date = days[item.day - day + 6];
        if (!date) continue;
        const subject = subjects.get(item.course) || {
            course: item.course,
            count: 0,
            helped: 0,
            pending: 0
        };
        subjects.set(item.course, subject);
        if (item.done) {
            date.count++;
            subject.count++;
            done++;
            if (item.independent) independent++;
        } else {
            subject.pending++;
            pending++;
        }
        if (item.helped) {
            subject.helped++;
            helped++;
        }
    }
    return {
        days,
        subjects: [...subjects.values()].sort((a, b) => b.helped - a.helped || b.count - a.count),
        independent,
        helped,
        done,
        pending
    };
}
