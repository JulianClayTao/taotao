import { selectedYear } from './years.js';
import { readLesson } from './lessonLog.js';
import { buildModes } from '../../config/explore/site.js';
import { places, worldModes } from '../../config/explore/atlas.js';
import { oceanModes } from '../../config/explore/ocean.js';
import { phases, planets, spaceModes } from '../../config/explore/solar.js';
import { bodyModes } from '../../config/explore/anatomy.js';
import { eras, fossilModes } from '../../config/explore/fossils.js';
import { exploreChapters } from '../../utils/learning/explore/chapters.js';

const categories = {
    fossil: fossilModes,
    body: bodyModes,
    ocean: oceanModes,
    world: worldModes,
    space: spaceModes,
    engineer: buildModes
};
const projects = {
    bridge: ['溪流木桥', '山谷栈桥', '重载桁架', '在本馆中，跨度和车重共同决定一跨需要的承重分。'],
    lift: ['定滑轮', '动滑轮', '滑轮组', '多段绳子分担重量，省力的代价是要拉更长的绳。'],
    slope: ['小坡道', '码头坡道', '盘山坡道', '升高相同的距离时，较长的光滑坡道通常更省力。']
};
const storage = 'taotao.learn.showcase.v1';

function exhibit(course, chapter, task) {
    const { mode, level } = chapter;
    if (course === 'fossil') {
        const item = task.specimen;
        return {
            kind: 'dino',
            item,
            name: item.name,
            note: item.fact,
            tag: eras[item.era] + ' · ' + item.region
        };
    }
    if (course === 'body') {
        const item = task.organ;
        if (task.unit?.discovery) {
            return {
                kind: 'experiment',
                item: task.lab,
                name: item.name,
                note: item.fact,
                tag: '身体实验 · ' + task.unit.title
            };
        }
        return {
            kind: 'organ',
            item,
            name: item.name,
            note: item.fact,
            tag: '身体地图 · ' + ['器官', '骨骼', '感官'][item.layer]
        };
    }
    if (course === 'ocean') {
        const item = task.animal;
        return {
            kind: 'sea',
            item,
            name: item.name,
            note: item.fact,
            tag: '模拟观察点 · ' + item.depth + ' 米'
        };
    }
    if (course === 'world') {
        const item = places[task.order.at(-1)];
        if (mode === 'wild')
            return {
                kind: 'animal',
                item,
                name: item.animal,
                note: item.habitat,
                tag: item.region
            };
        return { kind: 'place', item, name: item.name, note: item.note, tag: item.region };
    }
    if (course === 'space') {
        if (mode === 'moon')
            return {
                kind: 'moon',
                name: phases[task.target],
                item: task.target,
                note: '从新月出发，沿示意轨道转过 ' + task.target + ' 格。一个月相周期约 29.5 天。',
                tag: '月相 · 北半球示意'
            };
        const item = planets[task.target];
        return {
            kind: 'planet',
            item,
            name: item.name,
            note: item.fact,
            tag: '公转约 ' + item.days + ' 地球日'
        };
    }
    const art = projects[mode];
    return {
        kind: mode,
        item: level,
        name: art[level],
        note: art[3],
        tag: '工程模型 · ' + chapter.title
    };
}

// 以课程的真实星章为准。多个玩法可以发现同一标本，重玩不会多记一张。
export function readPassport(activeCourse, live) {
    const year = Number(selectedYear());
    return Object.entries(categories).map(([course, modes]) => {
        const chapters = exploreChapters(modes, year);
        const book = course === activeCourse && live ? live : readLesson(course, chapters).progress;
        const catalog = new Map();
        let count = 0;
        let total = 0;
        let next;
        let recent;
        for (const chapter of chapters) {
            const entry = book.sections[chapter.id];
            for (const task of chapter.tasks) {
                const won = entry.stars.includes(task.title);
                const card = exhibit(course, chapter, task);
                const id = course + '-' + card.name;
                const link = {
                    course,
                    chapter: chapter.id,
                    key: task.title,
                    label: chapter.title + ' · ' + task.title,
                    level: chapter.level
                };
                if (!catalog.has(id)) catalog.set(id, { id, course, ...card, link, earned: false });
                const record = catalog.get(id);
                if (won) {
                    count++;
                    if (!record.earned) record.link = link;
                    record.earned = true;
                    if (chapter.id === book.active && entry.at === task.title) recent = id;
                } else if (!next || (chapter.id === book.active && next.chapter !== book.active)) {
                    next = link;
                }
                total++;
            }
        }
        const cards = Array.from(catalog.values());
        const found = cards.filter((c) => c.earned).length;
        return { course, cards, count, total, found, next, recent };
    });
}

export function readShowcase(cards) {
    try {
        const list = JSON.parse(localStorage.getItem(storage));
        if (!Array.isArray(list)) return [];
        const allowed = new Set(cards.filter((card) => card.earned).map((card) => card.id));
        return [...new Set(list.filter((id) => allowed.has(id)))].slice(0, 6);
    } catch {
        return [];
    }
}

export function saveShowcase(ids) {
    try {
        localStorage.setItem(storage, JSON.stringify(ids));
        return true;
    } catch {
        return false;
    }
}
