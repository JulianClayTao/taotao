import { missionGoal, checkMission, startMission, adjustMission } from './mission.js';
import { lightNames } from '../../../config/lightLab.js';
import { expeditions } from '../../../config/maker/expeditions.js';

export const roadNames = ['冰面', '木板', '毛毡'];
export const lengths = [9, 16, 25, 36, 64];
export const stones = ['砂层', '泥层', '贝壳层'];
export const windNames = ['无风', '微风', '大风'];
export const areas = ['小', '中', '大'];

export function startExperiment(kind, data) {
    let values = expeditions[kind] ? startMission(kind, data) : data.start?.slice() || [];
    if (kind === 'domino') values = [0, ...data.placed, data.end];
    if (kind === 'albedo' || kind === 'runoff') values = [0, 0, 0, 0];
    if (kind === 'sieve') values = [1];
    return { values, index: 0, last: null, before: null, runs: 0 };
}

export function labGoal(kind, data, state) {
    if (state.won) {
        if (kind === 'layer') return '★ 岩层顺序正确！';
        if (kind === 'mirror') return '★ 星星点亮啦！';
        return '★ ' + state.last.label;
    }
    if (state.blueprint) return '线索接力 · ' + state.runs + ' 次';
    if (state.puzzle) return '自由实验 · 记忆接力 ' + state.runs + ' 次';
    if (state.free) return '自由实验 · 已试 ' + state.runs + ' 次';
    if (expeditions[kind]) {
        const goal = missionGoal(kind, data, state);
        if (data.goals?.length > 1)
            return goal + ' · ' + (state.index + 1) + '/' + data.goals.length;
        return goal;
    }
    const goals = data.goals;
    if (kind === 'domino') return '让最后一块也倒下';
    if (kind === 'layer') return data.flipped ? '还原翻转前的岩层' : '从下往上叠岩层';
    const target = goals[state.index];
    let label;
    switch (kind) {
        case 'mirror':
            label = '把光送到星星';
            break;
        case 'filter':
            label = target ? '让屏幕出现' + lightNames[target] : '让屏幕变黑';
            break;
        case 'glide':
            label = '滑到第 ' + target + ' 格';
            break;
        case 'swing':
            label = { 0.5: '蓝摆一次，橙摆两次', 1: '让两只摆同样快', 2: '蓝摆两次，橙摆一次' }[
                target
            ];
            break;
        case 'runoff':
            label = '让水池收到 ' + target + ' 份水';
            break;
        case 'dry':
            label = '晾完剩 ' + target + ' 份水';
            break;
        case 'sieve':
            label = '筛下 ' + target + ' 颗石子';
            break;
        case 'albedo':
            label = '让屋顶反射 ' + target + ' 份光';
            break;
    }
    return goals.length === 1 ? label : label + ' · ' + (state.index + 1) + '/' + goals.length;
}

function toggle(values, at) {
    const pos = values.indexOf(at);
    if (pos !== -1) values.splice(pos, 1);
    else values.push(at);
}

function adjust(kind, data, state, at) {
    if (expeditions[kind]) return adjustMission(kind, data, state, at);
    const v = state.values;
    switch (kind) {
        case 'mirror':
            if (Math.abs(v[0] + at) > 4) return '镜面到边了，试试另一个方向。';
            v[0] += at;
            break;
        case 'filter':
            toggle(v, at);
            break;
        case 'glide':
            if (at === 0) v[0] = (v[0] % 4) + 1;
            else v[1] = (v[1] + 1) % 3;
            break;
        case 'domino':
            if (at <= 0 || at >= data.end) return '两端固定，试试中间的空位。';
            if (!v.includes(at) && v.length >= data.stock + 2)
                return '积木用完了，先点中间的一块把它拿回来。';
            toggle(v, at);
            v.sort((a, b) => a - b);
            break;
        case 'swing':
            if (v[0] + at < 0 || v[0] + at >= lengths.length) return '到了摆长的边界，试试另一档。';
            v[0] += at;
            break;
        case 'runoff':
        case 'albedo':
            v[at] = 1 - v[at];
            break;
        case 'dry':
            v[at] = (v[at] + 1) % 3;
            break;
        case 'layer':
            if (at === 3) {
                if (!v.length) return '还没叠纸层，先选一张岩石卡。';
                v.pop();
            } else {
                if (v.length === data.column.length) return '已经叠满，点“拿走”就能换顶层。';
                v.push(at);
            }
            break;
        case 'sieve':
            if (v[0] + at < 1 || v[0] + at > 4) return '到了筛孔的边界，试试另一档。';
            v[0] += at;
            break;
    }
}

// 厘米为单位，小角度近似，重力加速度取每二次方秒 980 厘米。
export function period(length) {
    return 2 * Math.PI * Math.sqrt(length / 980);
}

// 同时放开两只摆，蓝摆完成四次后一起停。只点亮完整往返，不把半次算进去。
export function swingRun(length, blue) {
    const seconds = period(length);
    const cycles = 4 * Math.sqrt(blue / length);
    return { length, seconds, cycles, count: Math.floor(cycles) };
}

export function experimentResult(kind, data, values) {
    const [a, b] = values;
    switch (kind) {
        case 'mirror':
            return { value: a, setup: '镜面偏转 ' + a * 7.5 + '°', label: '光偏 ' + a * 15 + '°' };
        case 'filter': {
            const value = values.reduce((mask, pane) => mask & pane, data.source);
            const setup = values.map((n) => lightNames[n].replace('光', '')).join('＋') || '无滤片';
            return { value, setup, label: value ? lightNames[value] : '无光' };
        }
        case 'glide': {
            // 单位选取为冰面一档初速的停止距离。速度的平方除以相对阻力。
            const value = (a * a) / 2 ** b;
            return { value, setup: roadNames[b] + ' ' + a + '档', label: value + ' 格' };
        }
        case 'swing': {
            const length = lengths[a];
            const seconds = period(length);
            return {
                value: Math.sqrt(length / data.blue),
                setup: '橙摆 ' + length + '厘米',
                label: seconds.toFixed(2) + '秒/次'
            };
        }
        case 'domino': {
            const stop = values.findIndex((v, i) => i > 0 && v - values[i - 1] > 2);
            const value = stop < 0 ? values.length : stop;
            return {
                value,
                setup: '第' + values.map((v) => v + 1).join('·') + '格',
                label: '倒了 ' + value + ' 块'
            };
        }
        case 'runoff': {
            const lawn = values.filter(Boolean).length;
            const value = data.rain * 4 - lawn * Math.min(2, data.rain);
            return {
                value,
                layout: values.join(''),
                setup: lawn + ' 格草地',
                label: '流出 ' + value + ' 份'
            };
        }
        case 'albedo': {
            const white = values.filter(Boolean).length;
            const value = 4 + 2 * white;
            return {
                value,
                layout: values.join(''),
                setup: white + ' 间浅色',
                label: '反射 ' + value + ' 份'
            };
        }
        case 'dry': {
            // 同样时长内的趋势示意，不对应实际蒸发速率。
            const value = 12 - (a + 1) * (b + 1);
            return {
                value,
                setup: windNames[a] + '·' + areas[b] + '水面',
                label: '剩 ' + value + ' 份'
            };
        }
        case 'layer': {
            const value = values.findIndex((v, i) => v !== data.column[i]);
            return {
                value,
                setup: '底层起',
                label: values.map((n) => ['砂', '泥', '贝'][n]).join('·')
            };
        }
        case 'sieve': {
            const value = data.sizes.filter((size) => size <= a).length;
            return { value, setup: '筛孔 ' + (a + 0.5), label: '落下 ' + value + ' 颗' };
        }
    }
}

function hint(kind, state, target) {
    const { value } = state.last;
    const low = value < target;
    switch (kind) {
        case 'mirror':
            return low ? '光在星星左边，镜子向右转。' : '光在星星右边，镜子向左转。';
        case 'filter':
            return (value & target) !== target
                ? '需要的色光被挡住了，试着取下一片。'
                : '还有多余的光，找一片能挡住它的。';
        case 'glide':
            return low ? '还没到黄旗，调快起步或换更滑的路。' : '冲过黄旗了，放慢起步或换个路面。';
        case 'swing':
            return low ? '橙摆太快了，加长试试看。' : '橙摆太慢了，缩短试试看。';
        case 'domino':
            return (
                '第 ' + (state.values[value - 1] + 1) + ' 格之后太远了。相邻积木最多隔一个空位。'
            );
        case 'runoff':
            return low ? '水池收到的水少了。减少一块草地看看。' : '流出的水多了。再铺一块草地吧。';
        case 'albedo':
            return low ? '返回的光少了，增加浅色屋顶。' : '返回的光多了，试试深色屋顶。';
        case 'dry':
            return low ? '蒸发太多了，减小风或水面。' : '还剩得太多，增大风或水面。';
        case 'layer':
            return '从下往上第 ' + (value + 1) + ' 层对不上，拿走上层再换一换。';
        case 'sieve':
            return low ? '落下的太少，换大一点的孔。' : '落下的太多，换小一点的孔。';
    }
}

// 开放实验不给对错，先引导只改一个条件，再比较两次读数。
function compareRuns(kind, previous, current) {
    if (!previous) return '记住读数，换一个条件再试。';
    if (previous.layout !== current.layout && previous.value === current.value) {
        if (kind === 'runoff') return '草地换了位置，水量相同。在托盘里换海绵位置也一样吗？';
        if (kind === 'albedo') return '浅屋顶换了位置，总数没变。如果有树荫呢？';
    }
    if (previous.setup === current.setup && current.label === previous.label)
        return '两次读数一样。试试换个条件！';
    if (kind === 'layer') return '从最下面一层开始比，第一处变化在哪一层？';
    if (kind === 'filter')
        return previous.value === current.value
            ? '换了滤片，颜色却没变。哪些光两次都能通过？'
            : '顺着光线找一找，哪一片拦住了它？';
    if (kind === 'mirror')
        return (
            '镜面转了 ' +
            Math.abs(current.value - previous.value) * 7.5 +
            '°，光的方向变了 ' +
            Math.abs(current.value - previous.value) * 15 +
            '°。'
        );
    const difference = current.value - previous.value;
    if (!difference) return '结果相同，换另一种条件试试。';
    const change = difference > 0 ? '多' : '少';
    const number = Math.abs(difference);
    if (kind === 'swing')
        return '橙摆这次更' + (difference > 0 ? '慢' : '快') + '。再看看摆长变了吗？';
    if (kind === 'glide') return '这次' + change + '滑了 ' + number + ' 格。紫点是上次的终点。';
    if (kind === 'dry') return '这次剩水' + change + '了 ' + number + ' 份。再单独改变风力试试。';
    if (kind === 'domino')
        return '这次倒下的积木' + change + '了 ' + number + ' 块。比一比空位在哪儿。';
    if (kind === 'sieve') return '这次' + change + '筛下 ' + number + ' 颗。找找是哪几颗。';
    return (
        '这次' + (kind === 'runoff' ? '流出的水' : '返回的光') + change + '了 ' + number + ' 份。'
    );
}

// 只有按下实验按钮才记录结果。两组快照共用不可变旧值，换条件和撤回都不会污染它们。
export function actExperiment(kind, data, state, at) {
    if (at !== 'run') {
        const next = { ...state, values: state.values.slice(), show: false };
        const message = adjust(kind, data, next, at);
        return message ? { state, message } : { state: next };
    }
    if (expeditions[kind]) {
        const result = checkMission(kind, data, state);
        if (typeof result === 'string') return { state, message: result };
        return result;
    }
    if (kind === 'layer' && state.values.length < data.column.length)
        return {
            state,
            message: '再叠 ' + (data.column.length - state.values.length) + ' 层就可以检查了。'
        };
    const last = experimentResult(kind, data, state.values);
    const next = { ...state, last, before: state.last, runs: state.runs + 1, show: true };
    if (state.free) return { state: next, message: compareRuns(kind, state.last, last) };
    let target = data.goals?.[state.index];
    if (kind === 'layer') target = -1;
    if (kind === 'domino') target = state.values.length;
    next.hit = last.value === target;
    if (!next.hit) return { state: next, message: hint(kind, next, target) };
    next.index++;
    next.won = next.index === (data.goals?.length || 1);
    return { state: next, message: next.won ? '' : '做到了！再看看新的目标。' };
}
