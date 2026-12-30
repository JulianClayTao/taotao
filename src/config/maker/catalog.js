import { canals } from './canals.js';
import { cinema } from './cinema.js';
import { crafts } from './crafts.js';
import { animals } from './animals.js';
import { blueBay } from './blueBay.js';
import { homeLab } from './homeLab.js';
import { physics } from './physics.js';
import { traffic } from './traffic.js';
import { earthLab } from './earthLab.js';
import { machines } from './machines.js';
import { outdoors } from './outdoors.js';
import { patterns } from './patterns.js';
import { starBase } from './starBase.js';
import { buildings } from './buildings.js';
import { detectives } from './detectives.js';
import { inventions } from './inventions.js';
import { engineering } from './engineering.js';

export const workshops = [
    { title: '家庭实验室', label: '家庭实验', ink: '#106b74', tint: '#ccf2ef', groups: homeLab },
    { title: '创意手工坊', label: '创意手工', ink: '#913e65', tint: '#ffe0e9', groups: crafts },
    { title: '工程实践', label: '工程实践', ink: '#89501d', tint: '#ffe9bf', groups: engineering },
    { title: '自然观察', label: '自然观察', ink: '#25654e', tint: '#c9efce', groups: outdoors },
    { title: '生活发明', label: '生活发明', ink: '#245887', tint: '#cfe9ff', groups: inventions },
    { title: '奇妙物理', label: '奇妙物理', ink: '#5c4798', tint: '#e4ddff', groups: physics },
    { title: '地球实验', label: '地球实验', ink: '#146574', tint: '#c5f0ee', groups: earthLab },
    { title: '星际基地', label: '星际基地', ink: '#5141a1', tint: '#e3e2ff', groups: starBase },
    { title: '蓝湾港口', label: '蓝湾港口', ink: '#066c81', tint: '#c8f1ec', groups: blueBay },
    { title: '机械剧场', label: '机械剧场', ink: '#a44322', tint: '#ffdfbf', groups: machines },
    { title: '图形工坊', label: '图形工坊', ink: '#5e4399', tint: '#e7dfff', groups: patterns },
    { title: '动物观察站', label: '动物观察', ink: '#256341', tint: '#d8f3bc', groups: animals },
    { title: '科学侦探社', label: '科学侦探', ink: '#3e5095', tint: '#dee5ff', groups: detectives },
    { title: '水力工坊', label: '水力工坊', ink: '#096986', tint: '#c2eff9', groups: canals },
    { title: '建筑工地', label: '建筑工地', ink: '#91502d', tint: '#ffe3b6', groups: buildings },
    { title: '光影片场', label: '光影片场', ink: '#604496', tint: '#e9e0ff', groups: cinema },
    { title: '交通小镇', label: '交通小镇', ink: '#126453', tint: '#c8f1df', groups: traffic }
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
                trial: group.tip ? i : null,
                counted: group.counted,
                measure: group.measure,
                year,
                level,
                supply,
                seconds: group.seconds,
                minutes: 5 + level * 5 + (i % 2) * 5,
                ...entry,
                lookup: indexText([
                    entry.title,
                    group.name,
                    workshop.title,
                    supply,
                    entry.prompt,
                    ...entry.steps
                ])
            };
        })
    )
);

export const challenges = activities.filter((item) => item.trial !== null);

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
        lookup: indexText([
            prompt,
            project.title,
            project.group.name,
            workshops[project.section].title
        ])
    }))
);

export function starterLevel(year) {
    if (year >= 5) return 2;
    return year >= 2 ? 1 : 0;
}

function indexText(parts) {
    return parts.join(' ').normalize('NFKC').toLowerCase();
}

// 查询词只拆一次，避免每次输入都重新规范化整本题库。
export function topicMatcher(query) {
    const terms = query.trim().normalize('NFKC').toLowerCase().replace(/\?$/, '').split(/\s+/);
    if (!terms[0]) return () => true;
    return (item) => terms.every((term) => item.lookup.includes(term));
}

export function projectQuestions(project) {
    return questions.filter((q) => q.project.id === project.id);
}
