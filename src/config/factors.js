// 从摆两盘开始，随后交换因数。除法用同一幅图反过来提问。
const introductions = [
    [2, 2],
    [2, 3],
    [3, 2],
    [3, 3],
    [1, 1],
    [1, 2],
    [2, 1],
    [1, 3],
    [3, 1],
    [1, 4],
    [1, 5],
    [1, 6],
    [1, 7],
    [1, 8],
    [1, 9],
    [0, 3]
];
const tens = [
    [2, 2],
    [3, 2],
    [2, 4],
    [5, 2],
    [3, 4],
    [4, 5],
    [5, 6],
    [6, 7],
    [7, 8],
    [4, 6],
    [5, 7],
    [6, 8],
    [7, 9],
    [8, 8],
    [8, 9],
    [9, 9]
];
const hundreds = [
    [1, 2],
    [1, 3],
    [1, 4],
    [1, 5],
    [1, 6],
    [1, 7],
    [1, 8],
    [1, 9],
    [2, 2],
    [2, 3],
    [2, 4],
    [3, 3],
    [2, 1],
    [3, 1],
    [2, 5],
    [5, 2]
];

function pairs(number) {
    // 每盘一个已经在入门关学过，这里补上只摆一盘的情形。
    const result = [[number, 1]];
    for (let size = 2; size <= number; size++) {
        result.push([size, number]);
        if (size !== number) result.push([number, size]);
    }
    return result;
}

const stages = [
    { name: '分组入门', pairs: introductions },
    { name: '四和五', pairs: [...pairs(4), ...pairs(5)] },
    ...[6, 7, 8, 9].map((number) => ({ name: number + ' 的口诀', pairs: pairs(number) })),
    { name: '整十数', unit: 10, pairs: tens },
    { name: '整百数', unit: 100, pairs: hundreds }
];

function makeCourse(divide) {
    const name = divide ? '除法' : '乘法';
    return {
        name,
        progressive: true,
        finish: '八关全部通过，' + name + '练到一千啦！',
        topics: stages.map(({ name }) => ({ name, kind: name, title: name })),
        items: stages.flatMap(({ name, unit = 1, pairs }) =>
            pairs.map(([size, groups]) => {
                const each = size * unit;
                const total = each * groups;
                const key = divide ? total + '÷' + groups : each + '×' + groups;
                let hint = divide
                    ? '一轮给每盘各放一个。分完后，看看每盘一样多吗？'
                    : '每一盘都放同样多。把每盘的数量加起来，就是总数。';
                if (unit > 1) hint = '每包有 ' + unit + ' 个。先算有几包，再算有多少个。';
                else if (size === 0)
                    hint = divide
                        ? '没有水果可以分，每盘里都是空的。'
                        : '每盘都是空的。想一想，多摆几盘会有水果吗？';
                else if (size > 5 && divide) hint = '先分五轮。数数还剩几个，再继续平均分。';
                else if (groups > 5 && !divide) hint = '先数前五盘，记住这个数，再加上后面几盘。';
                return { kind: name, key, divide, size, groups, unit, hint };
            })
        )
    };
}

export const timesCourse = makeCourse(false);
export const divisionCourse = makeCourse(true);

// 一张表可以横读或竖读，一句口诀只收集一颗星。
export const tableCourse = {
    name: '九九乘法表',
    items: Array.from({ length: 81 }, (_, index) => {
        const size = Math.floor(index / 9) + 1;
        const groups = (index % 9) + 1;
        const key = size + '×' + groups;
        const star = Math.min(size, groups) + '×' + Math.max(size, groups);
        return { size, groups, key, star };
    })
};
