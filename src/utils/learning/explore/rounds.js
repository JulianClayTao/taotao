// 同一个标本在不同玩法中有不同任务，排序后再按难度切分。
export function makeRounds(items, create) {
    const width = items.length / 3;
    return [0, 1, 2].map((level) =>
        items.slice(level * width, (level + 1) * width).map((item, i) => ({
            level,
            ...create(item, i + level * width, level)
        }))
    );
}
