// 直径以格为单位，每半圈走半个圆周。轮缘上的点从接地点出发。
export function wheelPoint([diameter, half], fraction = 1) {
    const angle = half * Math.PI * fraction;
    const r = diameter / 2;
    return {
        distance: r * angle,
        x: r * (angle - Math.sin(angle)),
        y: r * (1 - Math.cos(angle)),
        angle
    };
}

function rollWheel(d, v) {
    const range = wheelPoint(v).distance;
    const hit = v[0] * v[1] === d.diameter * d.half;
    const label = '走了 ' + range.toFixed(1) + ' 格';
    const frames = Array.from({ length: v[1] * 4 + 1 }, (_, i) => {
        const step = i / (v[1] * 4);
        const position = wheelPoint(v, step);
        return {
            step,
            ...position,
            text: '转 ' + i / 8 + ' 圈 · 走 ' + position.distance.toFixed(1) + ' 格'
        };
    });
    return {
        frames,
        hit,
        label,
        setup: '直径 ' + v[0] + ' 格，转 ' + v[1] / 2 + ' 圈',
        advice:
            range < wheelPoint([d.diameter, d.half]).distance
                ? '还没到，试着多转半圈。'
                : '过站了。少转半圈，或换小轮试试。',
        discovery: '暂停在红点碰地的地方。两次碰地之间走了多长？'
    };
}

// 轨道和地铁共用 480 × 260 的坐标，纸面线路与操作台共用端点。
export function mapPosition([x, y]) {
    return { left: x / 4.8 + '%', top: y / 2.6 + '%' };
}

export const forks = [
    [107, 130],
    [252, 66],
    [252, 194],
    [448, 31],
    [448, 99],
    [448, 161],
    [448, 229]
];
export const tracks = [
    'M5 130H107',
    ...forks.slice(1).map((p, i) => 'M' + forks[Math.floor(i / 2)] + 'L' + p)
];

export function metroMap(d) {
    const points =
        endStation(d) === 3
            ? [
                  [42, 130],
                  [240, 34],
                  [240, 226],
                  [438, 130]
              ]
            : [
                  [42, 130],
                  [163, 34],
                  [163, 226],
                  [317, 34],
                  [317, 226],
                  [438, 130]
              ];
    const links = d.edges.map(([a, b, cost]) => {
        const p = points[a];
        const q = points[b];
        return { a, b, cost, line: 'M' + p + 'L' + q, middle: p.map((x, i) => (x + q[i]) / 2) };
    });
    return { points, links };
}

// 玩具道岔在车尾经过后才换向。回放每辆车的入口、分叉、抵达。
export function dispatch(d, v, free = false) {
    const switches = v.slice();
    const frames = [];
    let count = 0;
    for (const [i, target] of d.order.entries()) {
        const branch = 1 + switches[0];
        const stop = 1 + switches[0] * 2 + switches[branch];
        const row = { i, branch, stop, switches: switches.slice() };
        const text = '第 ' + (i + 1) + ' 辆';
        frames.push(
            { ...row, step: 0, text: free ? text + ' 出发' : text + ' 去 ' + target + ' 站' },
            { ...row, step: 1, text: '沿亮轨走到 ' + (branch === 1 ? '上岔' : '下岔') },
            { ...row, step: 2, text: text + ' 到 ' + stop + ' 站', error: !free && stop !== target }
        );
        if (stop === target) count++;
        if (d.auto) {
            switches[0] = 1 - switches[0];
            switches[branch] = 1 - switches[branch];
        }
    }
    const miss = frames.find((f) => f.error);
    return {
        frames,
        hit: !miss,
        label: free
            ? frames
                  .filter((f) => f.step === 2)
                  .map((f) => f.stop)
                  .join(' → ')
            : count + ' / ' + d.order.length + ' 到站',
        setup: d.auto ? '经过后翻转' : '固定轨道',
        advice: miss
            ? '第 ' +
              (miss.i + 1) +
              ' 辆要到 ' +
              d.order[miss.i] +
              ' 站。先看总岔，再看经过的那一岔。'
            : '换条支线试试。',
        discovery: d.auto
            ? '开过的两处道岔换向，没经过的那一处会怎样？'
            : '固定道岔时，多辆车会到同一站。改翻转再试呢？'
    };
}

export function arrivals(car) {
    return [Number(car === '蓝' || car === '双'), Number(car === '橙' || car === '双')];
}

export function queues(d, v) {
    const frames = [];
    const waiting = [0, 0];
    let peak = 0;
    for (const [i, car] of [...d.flow].entries()) {
        const [blue, orange] = arrivals(car);
        waiting[0] += blue;
        waiting[1] += orange;
        const lane = v[i] === 1 ? 0 : 1;
        const moved = waiting[lane] > 0;
        if (moved) waiting[lane]--;
        peak = Math.max(peak, ...waiting);
        const error = waiting.some((n) => n > d.cap);
        const action = moved ? '走一辆' : '空放';
        frames.push({
            i,
            lane,
            moved,
            waiting: waiting.slice(),
            error,
            text:
                '第 ' +
                (i + 1) +
                ' 拍 · ' +
                (lane ? '橙' : '蓝') +
                action +
                (error ? '，排太长了' : '')
        });
    }
    const excess = frames.find((f) => f.error);
    const rest = waiting[0] + waiting[1];
    return {
        frames,
        hit: !excess && !rest,
        label: '剩 ' + rest + ' · 最长 ' + peak,
        setup: v.length + ' 拍',
        advice: excess
            ? '第 ' + (excess.i + 1) + ' 拍队伍太长，早点给长队放行。'
            : '找找有没有一队在等，另一队却空放的时刻。',
        discovery: '调换相邻两拍的灯，留下的车和最长队伍都一样吗？'
    };
}

export function rideBus(d, v) {
    let riders = [];
    let total = 0;
    const frames = [];
    for (let i = 0; i <= v.length; i++) {
        const before = riders.length;
        riders = riders.filter((stop) => stop !== i);
        const off = before - riders.length;
        const on = v[i] || 0;
        const error = riders.length + on > d.cap;
        if (!error) {
            for (let n = 0; n < on; n++) riders.push(d.to[i]);
            total += on;
        }
        const text = '第 ' + (i + 1) + ' 站 · 下 ' + off + ' 人，';
        frames.push({
            i,
            riders: riders.slice(),
            total,
            error,
            text: text + (error ? '座位不够' : '上 ' + on + ' 人')
        });
        if (error) break;
    }
    const last = frames.at(-1);
    return {
        frames,
        hit: !last.error && total >= d.goal,
        label: last.error ? '座位不够' : '送达 ' + total + ' 人',
        setup: d.cap + ' 个座位',
        advice: last.error
            ? '第 ' + (last.i + 1) + ' 站坐不下。看看前面哪些乘客要坐很久。'
            : '还有空位吗？试试先让坐一站的乘客上车。',
        discovery: '车上一共只有 ' + d.cap + ' 个座位，怎么能送到更多人？'
    };
}

export function endStation(d) {
    return Math.max(...d.edges.flatMap(([a, b]) => [a, b]));
}

export function connection(d, from, to) {
    return d.edges.find(([a, b]) => (a === from && b === to) || (a === to && b === from));
}

export function travelTime(d, v) {
    let cost = 0;
    const frames = v.map((station, i) => {
        if (i) cost += connection(d, v[i - 1], station)[2];
        return {
            i,
            station,
            cost,
            text: i ? '第 ' + (station + 1) + ' 站 · 共 ' + cost + ' 分钟' : '从 1 站出发'
        };
    });
    let advice = '';
    if (v.at(-1) !== endStation(d)) advice = '先点圆站牌，沿线连到终点。';
    else if (d.via && !v.includes(d.via)) advice = '漏掉了星星站。点旧站能退回那里。';
    else if (cost > d.limit)
        advice = '超过了 ' + (cost - d.limit) + ' 分钟。多坐一站可能更快，试着避开大数。';
    return {
        frames,
        hit: !advice,
        label: '耗时 ' + cost + ' 分钟',
        setup: v.length - 1 + ' 段',
        advice,
        discovery: '只数站数和把每段时间加起来，选出的路线一样吗？'
    };
}

export function depart(kind, d, v, free) {
    switch (kind) {
        case 'spokes':
            return rollWheel(d, v);
        case 'rail':
            return dispatch(d, v, free);
        case 'cross':
            return queues(d, v);
        case 'bus':
            return rideBus(d, v);
        case 'metro':
            return travelTime(d, v);
    }
}
