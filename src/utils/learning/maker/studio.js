export const inkNames = ['青', '品红', '黄'];
export const petalShapes = ['圆瓣', '尖瓣', '心瓣'];
const petalCounts = [4, 6, 8, 12];
const stationNames = ['甲', '乙', '丙'];

export function startStudio(kind, data) {
    if (kind === 'blocks') return Array(data.front.length ** 2).fill(0);
    if (kind === 'fax') return Array(data.rows.join('').length).fill(0);
    return data.start.slice();
}

function direction(value) {
    if (!value) return '中线';
    return (value > 0 ? '右' : '左') + Math.abs(value) + ' 格';
}

function turns(value) {
    return (
        (value > 0 ? '同向' : '反向') + (Math.abs(value) === 0.5 ? '半' : Math.abs(value)) + ' 圈'
    );
}

function rabbit([offset, phase]) {
    if (!offset) return '静止';
    return (phase ? '轮流跳' : '一起跳') + ' ' + offset * 2 + ' 格';
}

export function studioGoal(kind, data, state) {
    const task = data.goals?.[state.index];
    switch (kind) {
        case 'cam':
            return rabbit(task);
        case 'belt':
            return '右轮' + turns(task);
        case 'slider':
            return '停在' + direction(task);
        case 'marble':
            return data.stars.length ? '集星进旗杯' : '滚进旗杯';
        case 'crane':
            return '照图搬箱 · ' + (state.moves || 0) + ' 步';
        case 'rosette':
            return '还原左边的花窗';
        case 'tiles':
            return '转出样本花纹';
        case 'blocks':
            return data.limit ? '两面吻合 ≤ ' + data.limit + ' 块' : '搭出两面剪影';
        case 'press':
            return '印出目标色带';
        case 'fax':
            return '解开黑白密码';
    }
}

function transfer(next, at) {
    const stacks = next.values;
    if (!next.hand) {
        if (!stacks[at]) return '这里没有箱子，先找有箱子的站台。';
        next.hand = stacks[at].at(-1);
        next.from = at;
        stacks[at] = stacks[at].slice(0, -1);
        return;
    }
    if (stacks[at].length >= 3) return '这里已经三层，换个站台或放回原处。';
    stacks[at] += next.hand;
    if (next.from !== at) next.moves = (next.moves || 0) + 1;
    next.hand = null;
    next.from = null;
}

// 交换谜题只保留制作者的底稿和线索。答题时按线索核对，不要求摆法相同。
function handOver(kind, data, next) {
    if (!next.values.some(Boolean))
        return kind === 'blocks' ? '先搭一座小楼。' : '至少涂深一格再出题。';
    const original = next.values;
    let clues;
    if (kind === 'blocks') clues = elevations(original, data.front.length);
    else {
        const width = data.rows[0].length;
        const rows = [];
        for (let i = 0; i < original.length; i += width)
            rows.push(original.slice(i, i + width).join(''));
        clues = { rows };
    }
    next.blueprint = { original, clues };
    next.values = startStudio(kind, data);
}

export function adjustStudio(kind, data, next, at) {
    if (next.free && (kind === 'blocks' || kind === 'fax')) {
        if (at === 'set' && !next.blueprint) {
            const error = handOver(kind, data, next);
            if (error) return error;
        } else if (at === 'edit' && next.blueprint) {
            next.values = next.blueprint.original.slice();
            next.blueprint = null;
        }
        if (at === 'set' || at === 'edit') {
            next.last = null;
            next.before = null;
            next.runs = 0;
            return;
        }
    }
    const v = next.values;
    if (at === 'clear' && next.free && ['tiles', 'blocks', 'fax'].includes(kind)) {
        v.fill(0);
        return;
    }
    switch (kind) {
        case 'cam':
            v[at] = (v[at] + 1) % (at ? 2 : 4);
            break;
        case 'belt':
            v[at] = at === 2 ? 1 - v[at] : 3 - v[at];
            break;
        case 'slider':
            if (at === 0) v[0] = (v[0] % 3) + 1;
            else v[1] = (v[1] + at + 4) % 4;
            break;
        case 'marble':
            v[at] *= -1;
            break;
        case 'crane':
            return transfer(next, at);
        case 'rosette':
            if (at === 0) v[0] = petalCounts[(petalCounts.indexOf(v[0]) + 1) % petalCounts.length];
            if (at === 1) v[1] = (v[1] + 1) % petalShapes.length;
            if (at === 2) v[2] = 1 - v[2];
            break;
        case 'tiles':
        case 'blocks':
            v[at] = (v[at] + 1) % 4;
            break;
        case 'fax':
            v[at] = 1 - v[at];
            break;
        case 'press': {
            if (at === 'left' || at === 'right') {
                if (next.active === undefined) return '点一张印版，选好再移动。';
                const layer = next.active;
                if (v[layer] < 0) return '先点亮一张印版，再移动它。';
                v[layer] = (v[layer] + (at === 'left' ? 4 : 1)) % 5;
            } else if (at === next.active && v[at] >= 0) {
                v[at] = -1;
            } else {
                next.active = at;
                if (v[at] < 0) v[at] = 0;
            }
            break;
        }
    }
}

// 用列、行最大值生成两张正投影。第 0 行在远处，右面图从前往后读。
export function elevations(values, n) {
    const front = Array(n).fill(0);
    const side = Array(n).fill(0);
    values.forEach((height, i) => {
        const col = i % n;
        const row = n - 1 - Math.floor(i / n);
        front[col] = Math.max(front[col], height);
        side[row] = Math.max(side[row], height);
    });
    return { front, side };
}

// 分版回放每次只多印一种颜色。空白是第一帧，最后一帧与核对时使用的成品完全相同。
function printSteps(plates, values) {
    const offsets = [-1, -1, -1];
    const frames = [
        { text: '先铺白纸，按青、品红、黄的顺序印。', strip: impressions(plates, offsets) }
    ];
    for (const [i, offset] of values.entries()) {
        if (offset < 0) continue;
        offsets[i] = offset;
        frames.push({
            text: '印上' + inkNames[i] + '版，看看重叠处。',
            strip: impressions(plates, offsets),
            layer: i
        });
    }
    return frames;
}

export function impressions(plates, values) {
    return Array.from({ length: 5 }, (_, col) => {
        let ink = 0;
        for (const [i, offset] of values.entries()) {
            if (offset >= 0 && plates[i][(col - offset + 5) % 5] === '1') ink += 2 ** i;
        }
        return ink;
    });
}

export function runLengths(row) {
    const counts = [0];
    for (const color of row) {
        if (Number(color) !== (counts.length - 1) % 2) counts.push(0);
        counts[counts.length - 1]++;
    }
    return counts;
}

function route(data, values) {
    let col = 2;
    let stars = 0;
    const frames = [{ col, text: '松手前，先看第一层的箭头。' }];
    for (const [i, delta] of values.entries()) {
        const layer = i + 1;
        const to = col + delta;
        if (to < 0 || to > 4) {
            frames.push({ col, error: true, text: '第 ' + layer + ' 层要滚出去了，掉转箭头。' });
            break;
        }
        col = to;
        const target = data.stars.find(([row]) => row === layer);
        const missed = target && target[1] !== col;
        if (target && !missed) stars++;
        let text = '第 ' + layer + ' 层，向' + (delta > 0 ? '右' : '左') + '滚一格。';
        if (target)
            text = missed
                ? '错过第 ' + layer + ' 层的星星，检查前面的岔道。'
                : '拿到第 ' + stars + ' 颗星！';
        frames.push({ col, error: !!missed, text });
        if (missed) break;
    }
    const last = frames.at(-1);
    const hit = !last.error && col === data.end;
    let advice =
        col < data.end ? '终点偏左，把一处左转改成右转。' : '终点偏右，把一处右转改成左转。';
    if (last.error) advice = last.text;
    else if (!hit) last.text = advice;
    return {
        frames,
        hit,
        advice,
        setup: values.map((n) => (n > 0 ? '右' : '左')).join(''),
        label: hit ? '进杯啦' : '第 ' + (col + 1) + ' 列',
        discovery: '从旗杯往上倒推，找找另一条路。'
    };
}

// 自由创作展示作品本身的特征，隐藏闯关样本后不再按样本判错。
export function describeArt(kind, data, values) {
    if (kind === 'fax') {
        const width = data.rows[0].length;
        let digits = 0;
        for (let i = 0; i < values.length; i += width)
            digits += runLengths(values.slice(i, i + width)).length;
        return {
            setup: values.filter(Boolean).length + ' 深格',
            label: digits + ' 个数',
            discovery: '让伙伴只看左边的数字，还原你的画。'
        };
    }
    if (kind === 'press') {
        const frames = printSteps(data.plates, values);
        const colors = frames.at(-1).strip;
        const mixed = colors.filter((n) => [3, 5, 6, 7].includes(n)).length;
        return {
            frames,
            setup: '开 ' + values.filter((n) => n >= 0).length + ' 版',
            label: mixed + ' 格叠色',
            discovery: '关掉一张印版，看看哪些格子换了颜色。'
        };
    }
    if (kind === 'tiles') {
        const width = values.length === 4 ? 2 : 3;
        let rings = 0;
        values.forEach((v, i) => {
            if (i % width === width - 1) return;
            if (
                v === 2 &&
                values[i + 1] === 3 &&
                values[i + width] === 1 &&
                values[i + width + 1] === 0
            )
                rings++;
        });
        return {
            setup: '花砖',
            label: rings + ' 个圆环',
            discovery: '四个金点转向相接的角，就能拼成一个圆。'
        };
    }
}

function checkLayout(kind, data, values) {
    if (kind === 'blocks') {
        const total = values.reduce((sum, n) => sum + n, 0);
        const { front, side } = elevations(values, data.front.length);
        let advice = '';
        for (const [name, actual, goal] of [
            ['正面', front, data.front],
            ['右面', side, data.side]
        ]) {
            const i = actual.findIndex((h, j) => h !== goal[j]);
            if (i === -1) continue;
            advice =
                name +
                '第 ' +
                (i + 1) +
                ' 列' +
                (actual[i] > goal[i] ? '太高' : '还不够高') +
                '，找找对应的底座。';
            break;
        }
        if (!advice && data.limit && total > data.limit)
            advice = '两面都对了！再省 ' + (total - data.limit) + ' 块，试试拿掉被挡住的。';
        return {
            hit: !advice,
            advice,
            setup: '积木',
            label: total + ' 块',
            discovery: '拿掉哪个方块，两面看起来都不变？'
        };
    }
    if (kind === 'crane') {
        const i = values.findIndex((pile, j) => pile !== data.target[j]);
        return {
            hit: i < 0,
            advice: i < 0 ? '' : stationNames[i] + '站顺序还不同，先对最底一层。',
            setup: '从左到右',
            label: values.map((p) => p.length).join(' · ') + ' 箱',
            discovery: '给临时站留一个空位，再试试别的顺序。'
        };
    }
    if (kind === 'rosette') {
        const i = values.findIndex((n, j) => n !== data.target[j]);
        return {
            hit: i < 0,
            advice: [
                '数一数叶尖，调一调片数。',
                '片数对了，换种花瓣形状。',
                '对比中心的留白，调调花心距离。'
            ][i],
            frames: Array.from({ length: values[0] }, (_, index) => ({
                petals: index + 1,
                text: '第 ' + (index + 1) + ' 片 · 累计转过 ' + index * (360 / values[0]) + '°'
            })),
            setup: petalShapes[values[1]],
            label: values[0] + ' 片 · ' + 360 / values[0] + '°',
            discovery: '相邻花瓣之间转过 ' + 360 / values[0] + ' 度，一圈正好 360 度。'
        };
    }
    const frames = kind === 'press' ? printSteps(data.plates, values) : undefined;
    const actual = frames ? frames.at(-1).strip : values;
    let goal = data.target;
    let width = 5;
    let setup = '套色';
    let discovery = '关掉一张印版，看看哪些格子换了颜色。';
    if (kind === 'fax') {
        width = data.rows[0].length;
        goal = data.rows.join('').split('').map(Number);
        setup = '传真';
        discovery = '长条和交替条纹，哪种要写更多数字？';
    } else if (kind === 'tiles') {
        width = values.length === 4 ? 2 : 3;
        setup = '拼花';
        discovery = '把四个金点转向同一个角，能拼出什么图案？';
    }
    const i = goal.findIndex((n, j) => n !== actual[j]);
    const row = Math.floor(i / width) + 1;
    const col = (i % width) + 1;
    let advice = '';
    if (i >= 0) {
        if (kind === 'press') {
            const change = actual[i] ^ goal[i];
            const layer = inkNames.findIndex((_, j) => change & (1 << j));
            advice =
                '第 ' +
                col +
                ' 格' +
                (actual[i] & (1 << layer) ? '多了' : '缺少') +
                inkNames[layer] +
                '色，看看这张版。';
        } else {
            advice =
                '第 ' +
                row +
                ' 行第 ' +
                col +
                ' 格，' +
                (kind === 'tiles' ? '对一对金点的方向。' : '从行首的白格重新数一数。');
        }
    }
    const count = goal.filter((n, j) => n === actual[j]).length;
    return {
        hit: i < 0,
        frames,
        wrong: i,
        advice,
        setup,
        label: count + ' / ' + goal.length + ' 格对齐',
        discovery
    };
}

export function runStudio(kind, data, values, index) {
    const [a, b, c] = values;
    const target = data.goals?.[index];
    if (kind === 'marble') return route(data, values);
    if (kind === 'cam') {
        const frames = Array.from({ length: 9 }, (_, i) => {
            const rise = a * (1 - (b ? -1 : 1) * Math.cos((i * Math.PI) / 4));
            return { angle: i * 45, text: '右兔离最低点约 ' + Number(rise.toFixed(1)) + ' 格' };
        });
        return {
            frames,
            hit: target[0] === a && target[1] === b,
            label: rabbit(values),
            setup: '偏 ' + a + ' 格',
            advice: target[0] !== a ? '升降的格数是偏心距的两倍。' : '高度对啦，换个起点看谁先跳。',
            discovery: '看右兔脚下的轮心，偏得更远，跳得更高。'
        };
    }
    if (kind === 'belt') {
        const value = ((c ? -1 : 1) * a) / b;
        const frames = Array.from({ length: 9 }, (_, i) => ({
            angle: i * 45,
            text:
                '左轮 ' +
                i * 45 +
                '° · 右轮 ' +
                (value < 0 ? '逆' : '顺') +
                Math.abs(i * 45 * value) +
                '°'
        }));
        return {
            frames,
            hit: value === target,
            label: turns(value),
            setup: c ? '交叉带' : '平行带',
            advice:
                Math.sign(value) !== Math.sign(target)
                    ? '换一换绕带方式，看看右轮方向。'
                    : '左轮大，右轮快。右轮大，右轮慢。',
            discovery: '左轮转一圈，右轮' + turns(value) + '。看两轮边缘经过的带长。'
        };
    }
    if (kind === 'slider') {
        const pos = [a, 0, -a, 0][b];
        const frames = Array.from({ length: (b || 4) * 2 + 1 }, (_, i) => ({
            angle: i * 45,
            text:
                '转过 ' +
                i * 45 +
                '° · 推杆到' +
                direction(Number((a * Math.cos((i * Math.PI) / 4)).toFixed(1)))
        }));
        return {
            frames,
            hit: target === pos,
            label: direction(pos),
            setup: '半径 ' + a,
            advice:
                pos === 0 || target === 0 || Math.sign(pos) !== Math.sign(target)
                    ? '转动圆盘，让红点对准目标的方向。'
                    : '方向对了，改改红点离轴的距离。',
            discovery: '红点到轴 ' + a + ' 格，左右两端相距 ' + a * 2 + ' 格。'
        };
    }
    return checkLayout(kind, data, values);
}
