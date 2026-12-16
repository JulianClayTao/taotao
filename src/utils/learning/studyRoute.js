export const interests = [
    { id: 'mix', name: '都想试试', courses: [] },
    { id: 'words', name: '听说表达', courses: ['english', 'reading', 'music'] },
    { id: 'discover', name: '动手探究', courses: ['laboratory', 'hobbies', 'numbers'] },
    { id: 'invent', name: '艺术创作', courses: ['art', 'music', 'projects'] }
];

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
