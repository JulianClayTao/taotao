import { gradeUnits } from './gradePlan.js';
import { routeYears } from './curriculum.js';
import { paths, years, lessonLink } from '../../config/curriculum/paths.js';

function normalize(value) {
    return value.normalize('NFKC').toLowerCase().trim();
}

function entry(id, subject, year, title, texts, key = title) {
    const label = years[year];
    const lines = texts.filter((text) => typeof text === 'string' && text);
    const heading = label + subject + title;
    const lookup = [heading, year + '年级', subject + label, ...lines];
    return {
        id,
        subject,
        year,
        title,
        label,
        lines,
        link: lessonLink(id, year, key),
        heading: normalize(heading),
        text: normalize(lookup.join(' '))
    };
}

// 按需建立一次教材索引。只搜课文和引导材料，不索引答案、作品或个人进度。
function buildIndex() {
    const list = [];
    for (const path of paths) {
        for (const chapter of routeYears(path.id)) {
            for (const unit of chapter.units) {
                const texts = [
                    unit.guide,
                    ...(unit.cards || []).map((card) => card.join('  ')),
                    ...(unit.lines || []),
                    unit.question,
                    unit.writing,
                    unit.project,
                    unit.domain,
                    ...(unit.steps || [])
                ];
                list.push(entry(path.id, path.name, Number(chapter.id), unit.title, texts));
            }
        }
    }
    for (const units of gradeUnits) {
        for (const tasks of units) {
            const first = tasks[0];
            const texts = [first.tip, ...tasks.map((task) => task.question)];
            list.push(entry('numbers', '数学', first.grade, first.title, texts, first.key));
        }
    }
    return list;
}

const topics = buildIndex();

export function findTopics(keyword, year) {
    const terms = normalize(keyword).split(/\s+/).filter(Boolean);
    if (!terms.length) return [];
    const matches = [];
    for (const topic of topics) {
        if (year !== undefined && topic.year !== year) continue;
        if (!terms.every((term) => topic.text.includes(term))) continue;
        const inTitle = terms.filter((term) => topic.heading.includes(term));
        const body = terms.filter((term) => !topic.heading.includes(term));
        const excerpt = topic.lines.find((line) =>
            body.some((term) => normalize(line).includes(term))
        );
        matches.push({
            ...topic,
            rank: inTitle.length,
            excerpt: excerpt || topic.lines[0]
        });
    }
    return matches.sort((a, b) => b.rank - a.rank || a.year - b.year);
}
