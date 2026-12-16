// 心算按方法依次练习，加减法则在本关内先找未摘星的题。
export function practicePath(course, position, stars) {
    const { items, topics } = course;
    const current = items[position];
    const earned = new Set(stars);
    const groups = topics.map((topic, index) => {
        const cards = items.filter((item) => item.kind === topic.kind);
        const remaining = cards.filter((item) => !earned.has(item.key));
        return { ...topic, number: index + 1, cards, remaining, first: remaining[0] ?? cards[0] };
    });
    const group = groups.find((entry) => entry.kind === current.kind);
    const next = nextPractice(course, position, groups, group);
    return { groups, group, next };
}

function nextPractice(course, position, groups, group) {
    if (!course.progressive)
        return { item: course.items[(position + 1) % course.items.length], label: '下一题 →' };
    if (group.remaining.length) {
        const index = group.cards.indexOf(course.items[position]);
        const following = group.remaining.find((item) => group.cards.indexOf(item) > index);
        return { item: following ?? group.first, label: '下一题 →' };
    }
    // 本关已集齐星星，手动重练时仍可一题题顺着往后做。
    const next = course.items[position + 1];
    if (next?.kind === group.kind) return { item: next, label: '下一题 →' };
    const following = groups[group.number];
    if (following)
        return {
            item: following.first,
            label: '下一关 →',
            notice: '本关星星集齐啦！准备出发去下一关吧。'
        };
    const review = groups.find((entry) => entry.remaining.length);
    if (review) return { item: review.first, label: '继续闯关 →' };
    return {
        item: course.items[0],
        label: '从头再练 →',
        notice: course.finish || '八关全部通过！你已经能算到 1000 啦！'
    };
}
