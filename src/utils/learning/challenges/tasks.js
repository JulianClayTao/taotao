// 一次选择对应一个动作。每步可有自己的选项，同一动作可以重复使用。
export function action(answer, choices) {
    return { answer, choices: [...new Set(choices)] };
}

export function alternatives(answer, pool, index, count = 3) {
    const others = [...new Set(pool)].filter((item) => item !== answer);
    const start = index % others.length;
    return action(
        answer,
        [answer, ...others.slice(start), ...others.slice(0, start)].slice(0, count)
    );
}

export function interleave(groups) {
    const result = [];
    for (let i = 0; i < Math.max(...groups.map((group) => group.length)); i++) {
        for (const group of groups) if (group[i]) result.push(group[i]);
    }
    return result;
}
