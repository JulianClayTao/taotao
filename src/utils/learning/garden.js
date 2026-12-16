export const plots = ['草地', '花', '树', '池塘'];

export function gardenStats(code) {
    const counts = plots.map(() => 0);
    for (const value of code) counts[Number(value)]++;
    const [grass, flowers, trees, pond] = counts;
    return { grass, flowers, trees, pond, cups: flowers * 2 + trees };
}

export function gardenGoal(grade, goal) {
    const [flowers, trees, pond] = goal;
    const water = '池塘 ' + pond + ' 格';
    if (grade === 2) return '花占一半，树 ' + trees + ' 格，' + water;
    if (grade === 3) return '花 ' + flowers + ' ㎡，树 ' + trees + ' ㎡，池塘 ' + pond + ' ㎡';
    if (grade === 4) return '花和树共 ' + (flowers + trees) + ' 格，每天用 14 杯，' + water;
    if (grade === 5) {
        const fractions = { 5: '四分之一', 8: '五分之二' };
        return '花占' + fractions[flowers] + '，树占' + fractions[trees] + '，' + water;
    }
    if (grade === 6)
        return (
            '花和树共 10 格，花与树 ' +
            flowers / 2 +
            ' 比 ' +
            trees / 2 +
            '，' +
            water +
            '，每天最多 16 杯'
        );
    return '花 ' + flowers + ' 格，树 ' + trees + ' 格，' + water;
}

export function gardenFeedback(grade, goal, stats) {
    const [flowers, trees, pond] = goal;
    if (stats.pond !== pond) return stats.pond < pond ? '还要增加池塘。' : '池塘占地太多了。';
    const plants = stats.flowers + stats.trees;
    if (grade === 4 || grade === 6) {
        if (plants !== flowers + trees) return '先数花和树，共要 ' + (flowers + trees) + ' 格。';
        if (stats.cups > 16 || (grade === 4 && stats.cups > 14))
            return '水不够了。把一格花改成树试试。';
        if (grade === 4 && stats.cups < 14) return '还没用到 14 杯。把一格树换成花试试。';
        if (grade === 6 && stats.flowers !== flowers)
            return '把 10 格分成 5 份，再核对花和树各占几份。';
    }
    if (stats.flowers !== flowers)
        return stats.flowers < flowers ? '再种些花吧。' : '花种多了，换几格试试。';
    if (stats.trees !== trees)
        return stats.trees < trees ? '树还不够多。' : '树太多了，换几格试试。';
    return '';
}

// 两套设计按教材给出的格数独立校验，旧草稿损坏时保留另一套。
export function restoreGarden(park, saved) {
    if (!park || !Array.isArray(saved?.plans)) return;
    const { width, height } = park;
    const size = width * height;
    const plans = park.goals.map((_, i) => {
        const code = saved.plans[i];
        if (typeof code === 'string' && code.length === size && /^[0-3]+$/.test(code)) return code;
        return '0'.repeat(size);
    });
    if (plans.every((code) => !/[123]/.test(code))) return;
    return { width, height, plans };
}
