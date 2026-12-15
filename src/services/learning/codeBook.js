import { gardens, missions, legacyKey, blankGarden } from '../../config/coding.js';
import { validGarden, validProgram } from '../../utils/learning/program.js';

const bookKey = 'taotao.learn.coding.v1';
export const projectLimit = 12;

export function newProject(number) {
    return { name: '我的花园 ' + number, rows: [...blankGarden], blocks: [] };
}

export function readProject(item) {
    if (!item || typeof item.name !== 'string') return null;
    if (!validGarden(item.rows, false, { draft: true }) || !validProgram(item.blocks)) return null;
    const name = item.name.trim().slice(0, 18) || '我的花园';
    const blocks = item.blocks.map((block) => {
        if (typeof block === 'number') return block;
        return { repeat: block.repeat, body: [...block.body] };
    });
    return { name, rows: [...item.rows], blocks };
}

export function loadBook() {
    const book = {
        level: 0,
        stars: [],
        drafts: {},
        best: {},
        projects: [],
        attempts: {},
        practice: {},
        days: [],
        daily: null,
        saved: true
    };
    try {
        const data = JSON.parse(localStorage.getItem(bookKey));
        if (!data || typeof data !== 'object') {
            // 保留游乐园的原始记录，两个入口首次升级的顺序互不影响。
            const old = JSON.parse(localStorage.getItem(legacyKey));
            if (Array.isArray(old?.stars)) {
                book.stars = gardens.flatMap((_, i) =>
                    old.stars.includes('path-' + i) ? [i] : []
                );
            }
            const level = old?.positions?.[0];
            if (Number.isInteger(level) && gardens[level]) book.level = level;
            return book;
        }
        if (Number.isInteger(data.level) && missions[data.level]) book.level = data.level;
        if (Array.isArray(data.days))
            book.days = [...new Set(data.days.filter(Number.isSafeInteger))].slice(-31);
        if (Number.isSafeInteger(data.daily)) book.daily = data.daily;
        for (const i of missions.keys()) {
            for (const field of ['attempts', 'practice']) {
                const value = data[field]?.[i];
                if (Number.isSafeInteger(value) && value > 0) book[field][i] = value;
            }
            if (Array.isArray(data.stars) && data.stars.includes(i)) book.stars.push(i);
            const blocks = data.drafts?.[i];
            if (validProgram(blocks)) book.drafts[i] = blocks;
            const steps = data.best?.[i];
            if (Number.isInteger(steps) && steps > 0) book.best[i] = steps;
        }
        if (Array.isArray(data.projects)) {
            book.projects = data.projects.slice(0, projectLimit).map(readProject).filter(Boolean);
        }
    } catch {
        book.saved = false;
    }
    return book;
}

export function saveBook(book) {
    try {
        const { level, stars, drafts, best, projects, attempts, practice, days, daily } = book;
        localStorage.setItem(
            bookKey,
            JSON.stringify({
                level,
                stars,
                drafts,
                best,
                projects,
                attempts,
                practice,
                days,
                daily
            })
        );
        return true;
    } catch {
        return false;
    }
}
