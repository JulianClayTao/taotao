import { calendarDay } from './coach.js';
import { restoreGarden } from './garden.js';
import { validDraft } from './hobbies.js';
import { shuffled } from '../games/session.js';
import { art, music } from '../../config/curriculum/arts.js';
import { years } from '../../config/curriculum/paths.js';
import { english } from '../../config/curriculum/english.js';
import { hobbies } from '../../config/curriculum/hobbies.js';
import { reading } from '../../config/curriculum/reading.js';
import { laboratory } from '../../config/curriculum/science.js';
import { projects } from '../../config/curriculum/projects.js';

const library = { english, reading, laboratory, projects, art, music, hobbies };
const intervals = [1, 3, 7, 14, 30];

function restore(keys, saved, units, grade) {
    const records = {};
    for (const [index, key] of keys.entries()) {
        const row = saved?.records?.[key];
        if (!row || typeof row !== 'object') continue;
        const item = {};
        const unit = units[index];
        if (unit.phrases && typeof row.writing === 'string' && row.writing.trim()) {
            item.writing = row.writing.slice(0, 360);
        }
        const garden = restoreGarden(unit.park, row.garden);
        if (garden) item.garden = garden;
        // 未收录的自由创作单独保留，不能覆盖作品展里的版本。
        if (validDraft(unit, { code: row.scratch })) item.scratch = row.scratch;
        if (validDraft(unit, row.draft)) {
            item.draft = { code: row.draft.code, kind: unit.kind, grade };
        }
        if (
            Number.isInteger(row.stage) &&
            row.stage >= 0 &&
            row.stage <= intervals.length &&
            Number.isInteger(row.due)
        ) {
            item.stage = row.stage;
            item.due = row.due;
        }
        if (Array.isArray(row.evidence)) {
            item.evidence = row.evidence
                .filter((line) => typeof line === 'string')
                .slice(0, 6)
                .map((line) => line.slice(0, 120));
        }
        if (typeof row.tune === 'string' && /^[0-7]{4,8}$/.test(row.tune)) item.tune = row.tune;
        if ([72, 96, 120].includes(row.tempo)) item.tempo = row.tempo;
        if (typeof row.note === 'string') item.note = row.note.slice(0, 360);
        if (Number.isInteger(row.height) && row.height >= 240 && row.height <= 1000) {
            item.height = row.height;
        }
        if (Array.isArray(row.lines))
            item.lines = row.lines
                .slice(0, 60)
                .filter(
                    (line) =>
                        Number.isInteger(line?.color) &&
                        line.color >= 0 &&
                        line.color < 6 &&
                        typeof line.d === 'string' &&
                        line.d.length <= 4000 &&
                        /^M[0-9 L,]+$/.test(line.d)
                );
        if (Number.isInteger(row.checks) && row.checks >= 0 && row.checks <= 7)
            item.checks = row.checks;
        records[key] = item;
    }
    return { records };
}

export function routeYears(id) {
    const course = library[id];
    return years.map((name, grade) => {
        const units = course[grade];
        return {
            id: String(grade),
            name,
            units,
            keys: units.map((unit) => unit.title),
            restore: (keys, saved) => restore(keys, saved, units, grade)
        };
    });
}

export function dueTitles(section, day = calendarDay()) {
    return Object.keys(section.records)
        .filter((title) => section.records[title].due <= day)
        .sort((a, b) => section.records[a].due - section.records[b].due);
}

// 同日反复点答对不会跨级，借助提示的内容优先重新尝试。
export function schedule(row, independent, day = calendarDay()) {
    if (!independent) {
        row.stage = 0;
        row.due = day;
        return;
    }
    if (row.due > day && row.stage) return;
    const index = Math.min(row.stage ?? 0, intervals.length - 1);
    row.stage = index + 1;
    row.due = day + intervals[index];
}

// 拼句与排序必须打乱原序。选择题直接使用 shuffled，以免把正确选项推向某个位置。
export function arrange(items) {
    if (items.length < 2) return [...items];
    const mixed = shuffled(items);
    if (mixed.every((item, i) => item === items[i])) mixed.push(mixed.shift());
    return mixed;
}

export function sentencePieces(sentence, grade) {
    const words = sentence.split(' ');
    const size = grade < 2 ? Math.ceil(words.length / 2) : Math.max(1, Math.ceil(words.length / 6));
    const groups = [];
    for (let i = 0; i < words.length; i += size) groups.push(words.slice(i, i + size).join(' '));
    return groups;
}

export function nextLesson(section, chapter) {
    const start = chapter.keys.indexOf(section.at);
    for (let i = 1; i < chapter.keys.length; i++) {
        const key = chapter.keys[(start + i) % chapter.keys.length];
        if (!section.stars.includes(key)) return key;
    }
    return '';
}
