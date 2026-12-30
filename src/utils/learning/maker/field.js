// 动物观察用到的图例，图示和反馈始终用同一套称呼。
export const marks = ['圆点', '条纹', '月牙'];
export const foods = ['硬籽', '深花蜜', '浅水浮食'];
export const bills = ['粗短喙', '细长喙', '宽扁喙'];
export const treasures = ['星', '月', '云', '花', '叶'];

export function startField(kind, d) {
    switch (kind) {
        case 'meadow':
            return d.plot.split('').map(() => 0);
        case 'prints':
            return d.holes.map(() => -1);
        case 'beak':
            return Array(d.food.length).fill(-1);
        case 'leap':
            return [0];
        case 'flock':
            return d.food.map(() => 0);
        case 'weigh':
            return [...Array(d.size).fill(0), d.heavy];
        case 'ink':
            return [-1, 0];
        case 'stencil':
            return [0, 0];
        case 'locate':
            return [-1];
        case 'shelf':
            return Array.from({ length: d.size }, (_, i) => i);
    }
}

export function fieldGoal(kind, d) {
    switch (kind) {
        case 'meadow':
            return d.mark === '*' ? '找到所有蝴蝶' : '找齐' + marks[d.mark] + '蝴蝶';
        case 'prints':
            return '补全重复的脚印';
        case 'beak':
            return '为每份食物配鸟喙';
        case 'leap':
            return d.limit + ' 跳内采齐花到终点';
        case 'flock':
            return '最多停 ' + d.limit + ' 站飞到家';
        case 'weigh':
            return '称出偏重的果子';
        case 'ink':
            return '找出和样本相同的笔';
        case 'stencil':
            return '让亮格照出目标图';
        case 'locate':
            return '找到宝箱的位置';
        case 'shelf':
            return '按线索排好藏品';
    }
}

export function meadowPlot(d, shift = 0) {
    return d.plot.slice(shift) + d.plot.slice(0, shift);
}

export function stepsAway(width, a, b) {
    return (
        Math.abs((a % width) - (b % width)) +
        Math.abs(Math.floor(a / width) - Math.floor(b / width))
    );
}

export function adjustField(kind, d, next, at) {
    const v = next.values;
    switch (kind) {
        case 'meadow':
            if (at === 'shuffle') {
                if (!next.free) return '到自由实验里换片花丛吧。';
                next.shift = ((next.shift || 0) + 3) % d.plot.length;
                v.fill(0);
            } else v[at] = 1 - v[at];
            break;
        case 'beak':
        case 'prints':
            v[at] = (v[at] + 1) % 3;
            break;
        case 'leap': {
            if (!Number.isInteger(at) || at < 1 || at > 3) return '一次可以跳一到三格。';
            const landing = v.at(-1) + at;
            if (v.length > d.limit && !next.free)
                return '跳数用完啦。撤回一跳，看看哪一步能跳远一点。';
            if (landing >= d.pond.length) return '超过终点啦，缩短一点。';
            if (d.pond[landing] === '~') return '这一格是水，数数离下一片叶子还有几格。';
            v.push(landing);
            break;
        }
        case 'flock':
            if (!next.free && !v[at] && v.filter(Boolean).length >= d.limit)
                return '再点亮着的站点取消停留，就能换一站。';
            v[at] = 1 - v[at];
            break;
        case 'weigh':
            if (at === 'clear') v.fill(0, 0, d.size);
            else if (at === 'deal') {
                if (!next.free) return '自由实验可以换一颗秘密果子。';
                // 自由实验换题只改变本局，撤回可以找回上一轮的推理记录。
                const hidden = (v[d.size] + 1 + Math.floor(Math.random() * (d.size - 1))) % d.size;
                next.values = [...Array(d.size).fill(0), hidden];
                next.last = null;
                next.before = null;
                next.runs = 0;
            } else v[at] = (v[at] + 1) % 3;
            break;
        case 'ink':
            v[0] = at;
            v[1] |= 1 << at;
            break;
        case 'stencil':
            v[at] = (v[at] + 1) % 4;
            break;
        case 'locate':
            v[0] = at;
            break;
        case 'shelf': {
            const first = next.selected;
            if (first != null) {
                [v[first], v[at]] = [v[at], v[first]];
                next.selected = null;
            } else next.selected = at;
            break;
        }
    }
}

function observe(d, state) {
    const plot = meadowPlot(d, state.shift);
    const v = state.values;
    let found = 0,
        missed = 0,
        extra = 0;
    const frames = [];
    for (let i = 0; i < plot.length; i++) {
        const match = plot[i] !== '.' && (d.mark === '*' || plot[i] === d.mark);
        if (match && v[i]) found++;
        else if (match) missed++;
        else if (v[i]) extra++;
        if (v[i])
            frames.push({
                at: i,
                error: !match,
                text:
                    plot[i] === '.'
                        ? '这是叶片，留意触角。'
                        : marks[plot[i]] + '蝴蝶' + (match ? ' ✓' : ' · 花纹不同')
            });
    }
    const hit = !(missed + extra);
    const label = '找到 ' + found + ' / ' + (found + missed) + ' 只';
    frames.push({ text: label + (extra ? ' · 多圈了 ' + extra + ' 处' : ''), error: !hit });
    return {
        hit,
        frames,
        setup: '圈了 ' + (found + extra) + ' 处',
        label,
        advice: extra
            ? '看一看翅膀上的花纹，再点一下能取消圆圈。'
            : '找两边对称的翅膀和头上的小触角。',
        discovery: '同样的颜色藏在叶子里，触角和轮廓还在！'
    };
}

function matchRows(kind, d, v) {
    const prints = kind === 'prints';
    const hints = [
        '硬籽要靠粗短有力的喙压开。',
        '细长的喙容易伸进深花筒。',
        '宽扁带梳齿的喙能滤出浮食。'
    ];
    let correct = 0;
    const frames = v.map((item, i) => {
        const goal = Number(prints ? d.trail[d.holes[i]] : d.food[i]);
        const error = item !== goal;
        if (!error) correct++;
        const number = prints ? d.holes[i] + 1 : i + 1;
        let text = number + ' 号 · ';
        if (item < 0) text += '还没选';
        else if (prints) text += error ? '再对照前后的一组' : '脚印吻合 ✓';
        else text += bills[item] + ' 和 ' + foods[goal] + (error ? ' 不合适' : ' ✓');
        return { at: i, error, text };
    });
    const miss = frames.findIndex((f) => f.error);
    let advice = '看前后重复的一小组，把它平移到空格。';
    if (!prints && miss >= 0) advice = hints[d.food[miss]];
    return {
        hit: correct === v.length,
        frames,
        label: '配对 ' + correct + ' / ' + v.length,
        setup: '已选 ' + v.filter((item) => item >= 0).length + ' 处',
        advice,
        discovery: prints ? '试着用拍手声读出脚印的重复节奏。' : '换种食物，合用的工具也会跟着变。'
    };
}

function hop(d, v) {
    const flowers = d.pond.split('o').length - 1;
    let count = 0;
    const frames = v.map((pos, i) => {
        if (d.pond[pos] === 'o') count++;
        return {
            pos,
            text: i
                ? '跳 ' + (pos - v[i - 1]) + ' 格 · 采到 ' + count + ' 朵'
                : '先认起点，数清水面上的空格。'
        };
    });
    const arrived = v.at(-1) === d.pond.length - 1;
    const hit = arrived && count === flowers;
    return {
        frames,
        hit,
        label: v.length - 1 + ' 跳 · ' + count + ' 朵',
        setup: '落点 ' + v.join('、'),
        advice: arrived
            ? '越过的花没有采到，试着落在花上。'
            : '荷叶和水都算一格。先踩到花，再跳向旗子。',
        discovery: '跳得远有时会越过花。能少跳一次吗？'
    };
}

function fly(d, v) {
    let fuel = d.fuel;
    const frames = [{ pos: 0, fuel, text: '出发 · 满格 ' + fuel }];
    for (const [i, cost] of d.cost.entries()) {
        if (cost > fuel) {
            frames.push({
                pos: i,
                fuel,
                text: '还差 ' + (cost - fuel) + ' 格，飞不过去',
                error: true
            });
            break;
        }
        fuel -= cost;
        frames.push({ pos: i + 1, fuel, text: '飞行 −' + cost + ' · 剩 ' + fuel + ' 格' });
        if (v[i]) {
            const gain = Math.min(d.fuel - fuel, d.food[i]);
            fuel += gain;
            frames.push({ pos: i + 1, fuel, text: '停靠 +' + gain + ' · 现有 ' + fuel + ' 格' });
        }
    }
    const pos = frames.at(-1).pos;
    const hit = pos === d.cost.length;
    return {
        frames,
        hit,
        label: hit ? '到家 · 剩 ' + fuel + ' 格' : '飞完 ' + pos + ' 段',
        setup: '停 ' + v.filter(Boolean).length + ' 站',
        advice: '在飞不动之前停一站。补给超过容量的部分带不走。',
        discovery: '把一次停留往后移，看看能带走多少补给。'
    };
}

function compareFruit(d, state) {
    const v = state.values;
    let left = 0;
    let right = 0;
    for (let i = 0; i < d.size; i++) {
        if (v[i] === 1) left++;
        if (v[i] === 2) right++;
    }
    if (!left || left !== right) return '先往左、右盘各放同样多的果子，再称一称。';
    // 最后一位存本局的重果编号，前面每一位存对应果子所在的盘。
    const heavy = v[d.size];
    const result = v[heavy];
    const before = state.last?.remaining || Array.from({ length: d.size }, (_, i) => i);
    const remaining = before.filter((i) => v[i] === result);
    const reading = ['平衡', '左盘重', '右盘重'][result];
    const hit = remaining.length === 1;
    const label = hit
        ? '找到 ' + (remaining[0] + 1) + ' 号'
        : reading + ' · 剩 ' + remaining.length + ' 颗';
    const frames = [
        { result: 0, remaining: before, text: '每边 ' + left + ' 颗，松开天平' },
        {
            result,
            remaining: before,
            text: reading + ' · ' + (result ? '只看重的一边' : '只看盘外')
        },
        { result, remaining, text: label }
    ];
    const advice =
        remaining.length === before.length
            ? '这次没有缩小范围。把待查的果子分到不同位置。'
            : '点清盘，把剩下的果子分开再称。';
    return {
        remaining,
        hit,
        frames,
        label,
        setup: reading,
        advice,
        discovery: hit ? '查到了！点换一题，再试试能用几次称出来。' : advice
    };
}

function developInk(d, v) {
    const chosen = v[0];
    if (chosen < 0) return '点一支笔试色，看看水把颜色带到了哪里。';
    const bands = d.bands[chosen],
        sample = d.bands[d.sample];
    const hit = bands === sample;
    const frames = Array.from({ length: 6 }, (_, i) => ({
        water: i,
        text: i === 0 ? '水碰到起点，色带开始分开' : '水走 ' + i + ' 格 · 比一比色带的高度'
    }));
    frames.push({
        water: 5,
        error: !hit,
        text: hit ? '色带的位置都吻合啦！' : '有色带的高度对不上'
    });
    return {
        hit,
        frames,
        label: chosen + 1 + ' 号 · ' + bands.length + ' 条',
        setup: '水走 5 格',
        advice: '从最下面的色带开始，逐格比位置。点另一支笔试色。',
        discovery: '水走的距离相同，沿纸移动的色带能走不同距离。'
    };
}

// 每次顺时针转动四分之一圈，两片同时开孔的位置才透光。
export function windowMask(d, turns) {
    const plates = [d.top, d.bottom].map((s, i) => {
        let plate = s;
        for (let j = 0; j < turns[i]; j++) {
            const last = plate;
            plate = Array.from(last, (_, k) => last[(3 - (k % 4)) * 4 + Math.floor(k / 4)]).join(
                ''
            );
        }
        return plate;
    });
    const lit = Array.from(plates[0], (cell, i) => cell * plates[1][i]).join('');
    return [...plates, lit];
}

function overlay(d, v) {
    const [first, , lit] = windowMask(d, v);
    const target = windowMask(d, d.turns)[2];
    const hit = lit === target;
    const count = lit.split('1').length - 1;
    const frames = [
        { lit: first, text: '第一层 · 只有开孔处亮' },
        { lit, text: '再盖一层 · 两层都有孔才亮' },
        { lit, error: !hit, text: hit ? '亮格的位置完全一样！' : '再看看亮格在哪一列' }
    ];
    return {
        hit,
        label: count + ' 格透光',
        frames,
        setup: v.map((n) => n * 90 + '°').join(' / '),
        advice: '找目标中的一个亮格，看看两片在这里都有孔吗？',
        discovery: '第二片只能挡光，不能让原本暗的地方变亮。'
    };
}

function locate(d, spot) {
    if (spot < 0) return '先点地图上的一格，猜一猜宝箱在哪儿。';
    let matches = 0;
    const frames = d.posts.map((post, i) => {
        const need = stepsAway(d.width, d.spot, post);
        const n = stepsAway(d.width, spot, post);
        if (n === need) matches++;
        return {
            post,
            need,
            error: n !== need,
            text: i + 1 + ' 号塔 · 要 ' + need + ' 步，你走 ' + n + ' 步'
        };
    });
    const hit = matches === d.posts.length;
    frames.push({
        text: hit ? '所有线索都吻合！' : '找一找各条路线圈的交点',
        all: true,
        error: !hit
    });
    return {
        frames,
        hit,
        label: '符合 ' + matches + ' 条线索',
        setup: Math.floor(spot / d.width) + 1 + ' 行 ' + ((spot % d.width) + 1) + ' 列',
        advice: '回放中亮起的是合适的格子。每座塔都能走到的格子在哪里？',
        discovery: '横走几步加竖走几步，就是这里的最短步数。'
    };
}

function shelfMatch(order, [a, b, touch]) {
    const gap = order.indexOf(b) - order.indexOf(a);
    return touch ? gap === 1 : gap > 0;
}

function arrange(d, v) {
    const frames = d.rules.map((rule, i) => {
        const error = !shelfMatch(v, rule);
        return {
            at: i,
            error,
            text: '线索 ' + (i + 1) + (error ? ' · 位置还需换一换' : ' · 符合 ✓')
        };
    });
    const count = frames.filter((f) => !f.error).length;
    return {
        frames,
        hit: count === frames.length,
        setup: '共 ' + d.size + ' 件',
        label: '满足 ' + count + ' 条',
        advice: d.rules.some((rule) => rule[2])
            ? '先把紧挨的两个当成一组。换完再检查一遍。'
            : '从第一条没满足的线索开始，把要靠左的藏品向左换。',
        discovery: '还有别的排法也符合所有线索吗？'
    };
}

export function runField(kind, d, state) {
    const v = state.values;
    switch (kind) {
        case 'meadow':
            return observe(d, state);
        case 'prints':
        case 'beak':
            return matchRows(kind, d, v);
        case 'leap':
            return hop(d, v);
        case 'flock':
            return fly(d, v);
        case 'weigh':
            return compareFruit(d, state);
        case 'ink':
            return developInk(d, v);
        case 'stencil':
            return overlay(d, v);
        case 'locate':
            return locate(d, v[0]);
        case 'shelf':
            return arrange(d, v);
    }
}
