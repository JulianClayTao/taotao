import { lessonLink } from '../../config/curriculum/paths.js';

export const interests = [
    { id: 'mix', name: '都想试试', courses: [] },
    { id: 'words', name: '听说表达', courses: ['english', 'reading', 'music'] },
    { id: 'discover', name: '动手探究', courses: ['laboratory', 'hobbies', 'numbers'] },
    { id: 'invent', name: '艺术创作', courses: ['art', 'music', 'projects'] }
];

export function mathReviewLabel(topic) {
    const [key, variant] = topic.split('#');
    const label = variant === undefined ? '例题' : '练习 ' + (Number(variant) + 1);
    return key.split('-').at(-1) + ' · ' + label;
}

// 只读取当前年级的地图，保留原始错题号。不把复习、续作和选新课当作额外的完成记录。
export function studyRoute(map, focus) {
    const interest = interests.find((item) => item.id === focus) || interests[0];
    const chosen = new Map();
    const targets = interest.courses;
    const review = map.reviews.find((item) => targets.includes(item.link.name)) || map.reviews[0];
    if (review) {
        chosen.set(review.link.name, { ...review, reason: '先复习', hint: review.detail });
    }

    const groups = [...map.groups].sort((a, b) => {
        const priority = Number(targets.includes(b.id)) - Number(targets.includes(a.id));
        return priority || a.done / a.lessons.length - b.done / b.lessons.length;
    });
    for (const group of groups) {
        if (chosen.has(group.id)) continue;
        const ongoing = group.lessons.find((item) => item.inProgress);
        const fresh = group.lessons.find((item) => !item.done);
        const next = ongoing || fresh;
        if (!next) continue;
        let reason = '探索新课';
        if (targets.includes(group.id)) reason = '我感兴趣';
        else if (group.done === 0) reason = '初次体验';
        if (ongoing) reason = '接着做';
        chosen.set(group.id, {
            title: next.title,
            name: group.name,
            link: next.link,
            reason,
            hint: next.guide
        });
    }
    return [...chosen.values()].slice(0, 3);
}

// 先取最早到期的一项，尽量穿插不同学科。仅有数学错题时也能连续练三道。
export function reviewRound(map) {
    const chosen = [];
    const subjects = new Set();
    const extra = [];
    for (const item of map.reviews) {
        if (subjects.has(item.link.name)) {
            if (extra.length < 2) extra.push(item);
            continue;
        }
        subjects.add(item.link.name);
        chosen.push(item);
        if (chosen.length === 3) break;
    }
    return chosen.concat(extra.slice(0, 3 - chosen.length));
}

// 保存的只是站点，课程是否完成仍从地图判断。复习必须消掉指定的那一道错题。
export function routeStops(map, entries, focus) {
    if (!Array.isArray(entries) || !entries.length || entries.length > 3) return;
    const result = [];
    const stars = focus === 'stars';
    const visited = new Set();
    for (const entry of entries) {
        if (!entry || typeof entry.id !== 'string' || typeof entry.topic !== 'string') return;
        const { id, topic, mode } = entry;
        if (stars && mode !== 'review') return;
        const identifier = stars ? id + '/' + topic : id;
        if (visited.has(identifier)) return;
        visited.add(identifier);
        const group = map.groups.find((item) => item.id === id);
        if (!group) return;
        if (mode && mode !== 'review' && mode !== 'work') return;
        const math = id === 'numbers';
        const key = math ? topic.split('#')[0] : topic;
        const lesson = group.lessons.find((item) =>
            math ? item.levels.includes(key) : item.title === key
        );
        if (!lesson) return;
        const review = lesson.review.find((item) => item.link.query.topic === topic);
        const practice = mode === 'review';
        const work = mode === 'work';
        if (work && id !== 'hobbies') return;
        if (math && topic !== key) {
            const n = Number(topic.slice(key.length + 1));
            if (!practice || !Number.isInteger(n) || n < 0 || n >= lesson.variantCount) return;
            if (topic !== key + '#' + n) return;
        }

        let done = math ? lesson.earned.includes(key) : lesson.done;
        if (work) done = !lesson.hasSketch && Boolean(lesson.work?.draft);
        if (review) done = false;
        if (stars) {
            if (review) {
                result.push({ ...review, name: group.name, done });
                continue;
            }
            // 已完成的站点不再跳转。只有原题已移出复习，且课堂确有完成记录时才点亮。
            if (!done || (!math && !lesson.nextDue)) return;
            const detail = math ? mathReviewLabel(topic) : '独立完成';
            result.push({ name: group.name, title: lesson.title, detail, done });
            continue;
        }

        const link = review?.link || lessonLink(id, map.year, key, work ? 'work' : undefined);
        let reason = lesson.inProgress ? '接着做' : '探索新课';
        if (done) reason = '已完成';
        if (review) reason = practice ? '先复习' : '再练一次';
        result.push({
            name: group.name,
            title: lesson.title,
            link,
            done,
            reason,
            review: !!review,
            hint: review?.detail || lesson.guide
        });
    }
    return result;
}

export function routeHome(query, year, topic) {
    if (query.year !== String(year) || query.topic !== topic) return;
    if (query.mode === 'review' && (query.plan === 'stars' || query.plan === 'practice')) {
        return { path: '/learn', query: { year: query.year, map: 'review' } };
    }
    if (!interests.some((item) => item.id === query.plan)) return;
    return { path: '/learn', query: { year: query.year, map: 'plan', focus: query.plan } };
}
