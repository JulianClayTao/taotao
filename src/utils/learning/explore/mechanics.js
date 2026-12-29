// 简支梁模型用跨度和车重的乘积表示需求，不对应真实工程的材料强度。
export const beamTypes = [
    { name: '空位', strength: 0, price: 0, color: '#90b8ba' },
    { name: '木板', strength: 3, price: 1, color: '#d88a45' },
    { name: '石梁', strength: 6, price: 2, color: '#7286a2' },
    { name: '钢梁', strength: 10, price: 3, color: '#298bad' },
    { name: '桁架', strength: 15, price: 5, color: '#dc5632' }
];

export function bridgeSections(task, deck) {
    let x = 122;
    const unit = 556 / task.spans.reduce((sum, v) => sum + v, 0);
    return task.spans.map((span, i) => {
        const beam = beamTypes[deck[i]];
        const width = span * unit;
        const demand = task.load * span;
        const section = { x, width, beam, demand, ready: beam.strength >= demand };
        x += width;
        return section;
    });
}

export function bridgeCost(sections) {
    return sections.reduce((sum, item) => sum + item.beam.price, 0);
}

export function bridgeTest(task, sections) {
    const cost = bridgeCost(sections);
    const weak = sections.findIndex((item) => !item.ready);
    if (cost > task.budget)
        return {
            ok: false,
            travel: 0,
            message: '超出预算 ' + (cost - task.budget) + ' 枚星币，找一找哪一跨可以换便宜的材料。'
        };
    if (weak !== -1) {
        const item = sections[weak];
        return {
            ok: false,
            travel: (item.x - 110) / 690,
            message:
                '第 ' +
                (weak + 1) +
                ' 跨需要 ' +
                item.demand +
                ' 分，现在只有 ' +
                item.beam.strength +
                ' 分。换个材料试试！'
        };
    }
    const hasCheaper = sections.some(({ beam, demand }) =>
        beamTypes.some((item) => item.price < beam.price && item.strength >= demand)
    );
    const result = hasCheaper ? '还能省下星币，看看哪一跨能换材料。' : '你用最少的星币搭好了桥！';
    return { ok: true, travel: 1, message: result + '同样的车，跨度越大，要求的承重分越高。' };
}

// 理想滑轮忽略摩擦及绳、轮重量，牛是力的单位。
export function liftTest(task, lines, rope) {
    const force = task.load / lines;
    const distance = rope / lines;
    const result = { force, height: force > task.force ? 0 : distance, ok: false };
    if (force > task.force) return { ...result, message: '拉力不够，试试让更多绳段一起承担重量。' };
    if (rope > task.limit || task.limit < task.height * lines)
        return { ...result, message: '绳长不够。减少承重绳段，再看看拉力够不够。' };
    if (distance !== task.height)
        return {
            ...result,
            message:
                distance < task.height ? '还差一点高度，再拉一些绳。' : '箱子太高了，放回一点绳。'
        };
    const rule =
        lines === 1 ? '定滑轮改变用力方向，拉力和货重一样大。' : '绳段越多越省力，但要多拉绳。';
    return {
        ...result,
        ok: true,
        message: '刚好到站！拉了 ' + rope + ' 米绳，上升 ' + distance + ' 米。' + rule
    };
}

// 沿无摩擦斜面缓慢推上去。用整数乘积判定，显示值取两位小数。
export function slopeTest(task, length, push) {
    const work = task.load * task.height;
    const result = { ok: false, needed: work / length, travel: 0 };
    if (length > task.limit || length <= task.height || !Number.isInteger(length))
        return { ...result, message: '请选择允许范围内的整米坡道。' };
    if (push > task.force) return { ...result, message: '超过可用推力，换长一点的坡道试试。' };
    if (push * length < work)
        return { ...result, message: '推力不够，试试增加推力，或者把坡道加长。' };
    if (length > Math.ceil(work / task.force))
        return { ...result, travel: 1, message: '成功上坡！现在试着缩短坡道，省下材料。' };
    return {
        ...result,
        ok: true,
        travel: 1,
        message: '最短坡道找到了！斜坡越长越省力，但箱子要走更远。'
    };
}
