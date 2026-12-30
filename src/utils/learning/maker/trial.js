import { labGoal, actExperiment, startExperiment } from './experiment.js';
import { phases, trials, flowers } from '../../../config/maker/tasks.js';
import { labTasks } from '../../../config/maker/labTasks.js';

const moves = [
    [0, -1],
    [1, 0],
    [0, 1],
    [-1, 0]
];

function side(a, b, width) {
    if (a === b - width) return 0;
    if (a === b + 1) return 1;
    if (a === b + width) return 2;
    return 3;
}

function layout(kind, data, level) {
    const [width, height, spec] = data;
    if (kind === 'route') return { position: (height - 1) * width, path: [] };
    if (kind === 'pack') return { blocks: Array(width * height).fill(-1), vertical: false };
    if (kind === 'leaf') return { marks: Array(data[0].length * data.length).fill(false) };
    // 以左上角左口为水源、右下角右口为出口，直管和弯头只旋转不换件。
    const pipes = Array.from({ length: width * height }, (_, i) => {
        const at = spec.indexOf(i);
        if (at < 0) return { angle: i % 4, straight: i % 2 === 1 };
        const a = at === 0 ? 3 : side(spec[at - 1], i, width);
        const b = at === spec.length - 1 ? 1 : side(spec[at + 1], i, width);
        const straight = Math.abs(a - b) === 2;
        const from = (a + 1) % 4 === b ? a : b;
        return { straight, angle: (from + (at % 3 === 0 ? 1 : (at + level) % 4)) % 4 };
    });
    return { pipes };
}

export function startTrial(kind, level) {
    const data = trials[kind][level];
    if (labTasks[kind]) return startExperiment(kind, data);
    switch (kind) {
        case 'bee':
            return { index: 0, from: -1, place: -1 };
        case 'wind':
            return { index: 0 };
        case 'rain':
        case 'jug':
            return { value: data[0], pours: 0 };
        case 'moon':
            return { value: data[0] };
        case 'gear':
            return { teeth: 8, reverse: false, spins: 0 };
        default:
            return layout(kind, data, level);
    }
}

export function flowPath(pipes, width) {
    const wet = [];
    let cell = 0;
    let incoming = 3;
    while (cell >= 0 && cell < pipes.length && !wet.includes(cell)) {
        const pipe = pipes[cell];
        const a = pipe.angle % 4;
        const b = (a + (pipe.straight ? 2 : 1)) % 4;
        if (a !== incoming && b !== incoming) break;
        wet.push(cell);
        const out = a === incoming ? b : a;
        if (cell === pipes.length - 1 && out === 1) return { wet, connected: true };
        const [dx, dy] = moves[out];
        const column = (cell % width) + dx;
        if (column < 0 || column >= width) break;
        cell += dx + dy * width;
        incoming = (out + 2) % 4;
    }
    return { wet, connected: false };
}

function nextBlock(lengths, blocks) {
    return lengths.findIndex((_, i) => !blocks.includes(i));
}

// 放置预览与落子使用同一组边界和遮挡规则。
export function blockFit([width, , lengths], state, at) {
    const cells = state.blocks;
    const id = nextBlock(lengths, cells);
    const line = Array.from(
        { length: lengths[id] },
        (_, i) => at + i * (state.vertical ? width : 1)
    );
    const wrapsRow = !state.vertical && (at % width) + line.length > width;
    if (wrapsRow || line.at(-1) >= cells.length)
        return { message: '超出格子了。换个起点或旋转纸块。' };
    if (line.some((i) => cells[i] !== -1)) return { message: '这里放不下，可以点旧纸块把它拿走。' };
    return { id, line };
}

function place(data, state, at) {
    const cells = state.blocks;
    if (at === -1) {
        state.vertical = !state.vertical;
        return;
    }
    const current = cells[at];
    if (current >= 0) {
        state.blocks = cells.map((v) => (v === current ? -1 : v));
        return;
    }
    const { id, line, message } = blockFit(data, state, at);
    if (message) return message;
    for (const i of line) cells[i] = id;
    state.won = !cells.includes(-1);
}

function travel(data, state, at) {
    const [width, , parcels, trees, limit] = data;
    const diff = Math.abs(state.position - at);
    const sameRow = Math.floor(state.position / width) === Math.floor(at / width);
    if (diff !== width && !(sameRow && diff === 1)) return '每次只能上下左右走一格。';
    if (trees.includes(at)) return '前方有树，绕一绕吧。';
    if (state.path.length >= limit) return '步数用完了，撤回几步换条路。';
    state.position = at;
    state.path.push(at);
    const left = parcels.filter((p) => !state.path.includes(p)).length;
    state.won = at === width - 1 && !left;
    if (state.won) return;
    if (state.path.length === limit) return '最后一步用完了，撤回试试捷径。';
    if (at === width - 1) return '还差 ' + left + ' 个包裹，取到再回家。';
}

export function gearTurns(data, state) {
    return ((data[0] * data[1]) / state.teeth) * (state.reverse ? 1 : -1);
}

function turnLabel(n) {
    return (n > 0 ? '顺' : '逆') + '时针 ' + Math.abs(n) + ' 圈';
}

function visit(data, state, at) {
    const type = at % 3;
    if (type !== data[state.index])
        return '先找' + flowers[data[state.index]] + '，留意花瓣的形状和颜色。';
    if (state.from === at) return '花粉拿到啦，飞到另一朵同种花上。';
    state.place = at;
    if (state.from === -1) {
        state.from = at;
        return;
    }
    state.from = -1;
    state.index++;
    state.won = state.index === data.length;
}

function change(kind, data, s, at) {
    switch (kind) {
        case 'bee':
            return visit(data, s, at);
        case 'wind': {
            if (at !== data[s.index]) return '纸带飘去的方向和风吹来的方向相反。再看一看！';
            s.index++;
            s.won = s.index === data.length;
            break;
        }
        case 'moon':
            if (at !== 0) s.value = (s.value + at + 8) % 8;
            else {
                s.won = s.value === data[1];
                if (!s.won) return '现在是' + phases[s.value] + '，试着再往前或往后翻。';
            }
            break;
        case 'jug':
        case 'rain':
            if (s.value + at > 12) return '快满了，换小一点的量试试。';
            if (s.value + at < 0) return '水量不够舀出这么多。';
            s.value += at;
            s.pours++;
            s.won = s.value === data[1];
            break;
        case 'gear':
            if (at !== 0) s.spins = 0;
            if (at === 1) s.reverse = !s.reverse;
            if (at === 2) s.teeth = s.teeth === 8 ? 16 : 8;
            if (at === 0) {
                s.spins++;
                const result = gearTurns(data, s);
                s.won = result === data[2];
                if (!s.won)
                    return (
                        '蓝轮' +
                        turnLabel(result) +
                        '。' +
                        (result * data[2] < 0 ? '换个方向！' : '试试换蓝轮齿数。')
                    );
            }
            break;
        case 'pipe': {
            const pipe = s.pipes[at];
            pipe.angle++;
            const path = flowPath(s.pipes, data[0]);
            s.won = path.connected;
            if (!s.won)
                return path.wet.length
                    ? '水已流过 ' + path.wet.length + ' 格，检查蓝色末端和下一格。'
                    : '先让左上角的管口朝左接水。';
            break;
        }
        case 'leaf': {
            s.marks[at] = !s.marks[at];
            const target = data.join('');
            s.won = s.marks.every((m, i) => m === (target[i] === '1'));
            if (s.marks[at] && target[at] === '0')
                return '这格离中线的距离不对，再点一次就能擦掉。';
            break;
        }
        case 'pack':
            return place(data, s, at);
        case 'route':
            return travel(data, s, at);
    }
}

// 用户操作才产生下一帧状态，保留前一份小棋盘供撤回。提示不计入步数。
export function actTrial(kind, level, state, at) {
    if (state.won) return { state };
    if (labTasks[kind]) return actExperiment(kind, trials[kind][level], state, at);
    const next = structuredClone(state);
    const message = change(kind, trials[kind][level], next, at);
    // 操作只替换小数组或原始值，保留没有移动的棋盘。
    const hasFeedback = ['leaf', 'pipe', 'route', 'gear'].includes(kind);
    if (message && !hasFeedback) return { state, message };
    if (message && kind === 'route' && next.path.length === state.path.length)
        return { state, message };
    return { state: next, message };
}

export function trialGoal(kind, level, state) {
    const data = trials[kind][level];
    if (labTasks[kind]) return labGoal(kind, data, state);
    const [, b, c] = data;
    if (state.won) return '★ ' + discovery(kind, data, state);
    switch (kind) {
        case 'bee':
            return (
                (state.from === -1 ? '去采' : '送到另一朵') +
                flowers[data[state.index]] +
                (state.from === -1 ? '花粉' : '') +
                ' · ' +
                (state.index + 1) +
                ' / ' +
                data.length
            );
        case 'wind':
            return '风从哪边来？ · ' + (state.index + 1) + ' / ' + data.length;
        case 'rain':
            return '收集 ' + b + ' 毫米雨水 · 已有 ' + state.value;
        case 'jug':
            return '调到 ' + b * 10 + ' 毫升 · 现在 ' + state.value * 10;
        case 'moon':
            return '找到' + phases[b] + ' · 现在是' + phases[state.value];
        case 'gear':
            return '让蓝轮' + turnLabel(c);
        case 'pipe':
            return '接通水管，给小花浇水';
        case 'leaf':
            return '点右半边，拼出对称叶片';
        case 'pack':
            return '铺满收纳盒 · ' + lengthAndDirection(c, state);
        case 'route':
            return '取齐包裹再回家 · 还剩 ' + (data[4] - state.path.length) + ' 步';
    }
}

// 过关后保留孩子刚才测得的量或找到的规律，方便对照图示复述。
function discovery(kind, data, state) {
    switch (kind) {
        case 'bee':
            return '送到了！成功传粉 ' + state.index + ' 次';
        case 'wind':
            return '认出了 ' + state.index + ' 次来风方向';
        case 'rain':
            return '雨量筒里有 ' + state.value + ' 毫米水';
        case 'jug':
            return '配好了 ' + state.value * 10 + ' 毫升';
        case 'moon':
            return '找到' + phases[state.value] + '啦！';
        case 'gear':
            return '蓝轮' + turnLabel(gearTurns(data, state));
        case 'pipe':
            return '通水啦，小花开了！';
        case 'leaf':
            return '叶脉两边对称了！';
        case 'pack':
            return data[2].length + ' 块纸片刚好铺满';
        case 'route':
            return '收齐 ' + data[2].length + ' 个包裹，走了 ' + state.path.length + ' 步';
    }
}

// 大勺一次加 scoop 格，小勺可加减一格。比较少加一勺和多加后舀出的步数。
// 可以先用小勺舀出再加大勺，所以接近上限时也能尝试第二种方案。
export function fewestPours([start, target, scoop]) {
    const gap = target - start;
    if (gap <= 0) return -gap;
    const big = Math.floor(gap / scoop);
    const rest = gap % scoop;
    return big + Math.min(rest, 1 + scoop - rest);
}

function lengthAndDirection(lengths, state) {
    const len = lengths[nextBlock(lengths, state.blocks)];
    return (state.vertical ? '竖' : '横') + '放 ' + len + ' 格';
}
