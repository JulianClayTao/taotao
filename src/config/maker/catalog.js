import { crafts } from './crafts.js';
import { homeLab } from './homeLab.js';
import { engineering } from './engineering.js';

export const workshops = [
    { title: '家庭实验室', label: '家庭实验', ink: '#106b74', tint: '#ccf2ef', groups: homeLab },
    { title: '创意手工坊', label: '创意手工', ink: '#913e65', tint: '#ffe0e9', groups: crafts },
    { title: '工程实践', label: '工程实践', ink: '#89501d', tint: '#ffe9bf', groups: engineering }
];
export const levels = ['启蒙', '进阶', '挑战'];
export const themes = workshops.flatMap((w) => w.groups);

// 同一主题的六项活动共用器材提示和原理模型，题名用于搜索，保存标识独立于排序。
export const activities = workshops.flatMap((workshop, section) =>
    workshop.groups.flatMap((group) =>
        group.entries.map((entry, i) => {
            const id = group.id + '-' + entry.title;
            const year = [0, 1, 2, group.middleYear, 5, 6][i];
            const level = starterLevel(year);
            const supply = [group.materials, entry.extra].filter(Boolean).join('、');
            return {
                id,
                group,
                section,
                year,
                level,
                supply,
                seconds: group.seconds,
                minutes: 5 + level * 5 + (i % 2) * 5,
                ...entry,
                lookup: [
                    entry.title,
                    group.name,
                    workshop.title,
                    supply,
                    entry.prompt,
                    ...entry.steps
                ].join(' ')
            };
        })
    )
);

export const questions = activities.flatMap((project) =>
    project.questions.map(([prompt, answer], index) => ({
        id: project.id + '-' + index,
        title: prompt + '？',
        answer,
        project,
        group: project.group,
        level: project.level,
        section: project.section,
        year: project.year,
        lookup: [prompt, project.title, project.group.name].join(' ')
    }))
);

export function starterLevel(year) {
    if (year >= 5) return 2;
    return year >= 2 ? 1 : 0;
}

export function matchesTopic(item, query) {
    const terms = query.trim().normalize('NFKC').toLowerCase().replace(/\?$/, '').split(/\s+/);
    const text = item.lookup.toLowerCase();
    return terms.every((term) => text.includes(term));
}

export function projectQuestions(project) {
    return questions.filter((q) => q.project.id === project.id);
}
