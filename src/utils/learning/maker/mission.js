import { testTown, townGoal, adjustTown } from './town.js';
import { runField, fieldGoal, startField, adjustField } from './field.js';
import { runStudio, studioGoal, describeArt, startStudio, adjustStudio } from './studio.js';
import { runSite, siteGoal, startSite, adjustSite } from './worksite.js';
import { siteTasks } from '../../../config/maker/siteTasks.js';
import { townTasks } from '../../../config/maker/townTasks.js';
import { fieldTasks } from '../../../config/maker/fieldTasks.js';
import { studioTasks } from '../../../config/maker/studioTasks.js';

export const directions = ['↑', '→', '↓', '←'];
export const gateKeys = ['过门', '升水', '降水'];
export const rudders = ['↑', '直', '↓'];
// 每关从原测点开始，沿同一条海底剖面绕行，六次后回到出发点。
const survey = [2, 5, 3, 6, 4, 1];
const offsets = [
    [0, -1],
    [1, 0],
    [0, 1],
    [-1, 0]
];

export function probeDepth(data, state) {
    if (!state.free) return data.goals[state.show ? state.last.index : state.index];
    const start = survey.indexOf(data.goals[0]);
    return survey[(start + (state.site || 0)) % survey.length];
}

export function startMission(kind, data) {
    if (siteTasks[kind]) return startSite(kind, data);
    if (fieldTasks[kind]) return startField(kind, data);
    if (studioTasks[kind]) return startStudio(kind, data);
    if (kind === 'cargo') return data.fixed.slice();
    if (kind === 'solar') return data.panels.map(() => 0);
    if (kind === 'drift') return data.flow.map(() => 0);
    if (kind === 'beacon') return signalPattern(data).map(() => 0);
    if (kind === 'echo') return [0];
    return data.start?.slice() || [];
}

export function missionGoal(kind, data, state) {
    if (townTasks[kind]) return townGoal(kind, data);
    if (siteTasks[kind]) return siteGoal(kind, data);
    if (fieldTasks[kind]) return fieldGoal(kind, data);
    if (studioTasks[kind]) return studioGoal(kind, data, state);
    const target = data.goals?.[state.index];
    switch (kind) {
        case 'rover':
            return '取全星星再到旗子';
        case 'eclipse':
            return target === '分开' ? '让两个圆分开' : '摆出' + target;
        case 'chute':
            return ['橙伞先到', '同时落地', '蓝伞先到'][target];
        case 'stars':
            return data.turn ? '旋转后照图连星' : '照图连星';
        case 'solar':
            return '过夜剩 ' + target + ' 格电';
        case 'canal':
            return data.trips > 1 ? '往返过闸' : '送船到对岸';
        case 'echo':
            return '测出海底深度';
        case 'beacon':
            return data.reverse ? '倒着排灯号' : '复原灯号';
        case 'cargo':
            return (
                '装 ' + data.count + ' 箱摆平' + (data.score ? ' · 各 ' + data.score + ' 分' : '')
            );
        case 'drift':
            return data.rocks.length ? '绕开浅滩到港' : '把船开到旗子';
    }
}

export function adjustMission(kind, data, next, at) {
    if (townTasks[kind]) return adjustTown(kind, data, next, at);
    if (siteTasks[kind]) return adjustSite(kind, data, next, at);
    if (fieldTasks[kind]) return adjustField(kind, data, next, at);
    if (studioTasks[kind]) return adjustStudio(kind, data, next, at);
    const v = next.values;
    if (next.free && (kind === 'stars' || kind === 'beacon')) {
        if (at === 'set') {
            if (kind === 'stars' && v.length < 2) return '先连两颗或更多星星。';
            if (kind === 'beacon' && !v.includes(1)) return '先点亮至少一个格子。';
            next.puzzle = v;
            next.peek = true;
            next.values = startMission(kind, data);
        } else if (at === 'peek' && next.puzzle) {
            next.peek = !next.peek;
            return;
        } else if (at === 'edit' && next.puzzle) {
            next.values = next.puzzle.slice();
            next.puzzle = null;
            next.peek = false;
        } else if (next.peek) return '先盖住图案，再凭记忆复原。';
        if (at === 'set' || at === 'edit') {
            next.runs = 0;
            next.last = null;
            next.before = null;
            return;
        }
    }
    switch (kind) {
        case 'canal':
        case 'rover':
            if (at < 0) v.splice(-at - 1, 1);
            else if (v.length >= (data.limit || 12)) return '指令排满了，点一张卡就能删掉它。';
            else v.push(at);
            break;
        case 'stars':
            if (at === v.at(-1)) v.pop();
            else if (v.includes(at)) return '已经连过这颗星，试着点最后一颗退一步。';
            else if (next.puzzle && v.length >= next.puzzle.length)
                return '星点数量够了，点核对或退一步。';
            else if (v.length >= data.path.length && !next.free)
                return '路线已满，先检查一下，或点最后一颗退一步。';
            else v.push(at);
            break;
        case 'eclipse':
            if (!at) v[1] = 1 - v[1];
            else if (Math.abs(v[0] + at) > 4) return '到边了，往另一边移移。';
            else v[0] += at;
            break;
        case 'chute':
            v[at] = (v[at] % 3) + 1;
            break;
        case 'solar':
        case 'beacon':
            v[at] = 1 - v[at];
            break;
        case 'cargo':
            if (data.fixed.includes(at)) return '金箱已经固定，换个空位吧。';
            if (v.includes(at)) v.splice(v.indexOf(at), 1);
            else if (v.length >= data.count && !next.free) return '箱子用完了，先点一个蓝箱卸下。';
            else v.push(at);
            break;
        case 'drift':
            v[at] = v[at] === 1 ? -1 : v[at] + 1;
            break;
        case 'echo':
            if (next.free && at === 'site') {
                next.site = ((next.site || 0) + 1) % survey.length;
                next.scanned = false;
                v[0] = 0;
            } else if (at === 'ping') {
                next.scanned = true;
                next.pulse = (next.pulse || 0) + 1;
                v[0] = 0;
            } else if (!next.scanned) return '先点探测，看看回声用了几拍。';
            else v[0] = at;
            break;
    }
}

// 每一帧同时带着画面状态和一句讲解，失败时停在第一处冲突，便于逐步复盘。
function drive(data, values) {
    const width = data.map[0].length;
    const grid = data.map.join('');
    const count = grid.split('*').length - 1;
    let pos = grid.indexOf('S');
    const found = [];
    const frames = [{ pos, stars: [], text: '从小车这里出发，找 ' + count + ' 颗星。' }];
    let error = '';
    for (const [step, key] of values.entries()) {
        const [dx, dy] = offsets[key];
        const x = (pos % width) + dx;
        const y = Math.floor(pos / width) + dy;
        const cell = data.map[y]?.[x];
        if (!cell) error = '出了地图。换个方向吧。';
        else if (cell === '#') error = '前面有石头，提前转弯。';
        if (!error) pos = y * width + x;
        if (cell === '*' && !found.includes(pos)) found.push(pos);
        if (cell === 'F' && found.length !== count) error = '先拿齐星星，再到旗子。';
        if (cell === 'F' && step < values.length - 1 && !error)
            error = '已到旗子，去掉后面的指令。';
        let text = '拿到 ' + found.length + ' / ' + count + ' 颗星';
        if (error) text = error;
        else if (cell === 'F') text = '送达！沿途样本收齐了。';
        frames.push({ pos, stars: [...found], error: !!error, text: directions[key] + ' ' + text });
        if (error) break;
    }
    const hit = !error && grid[pos] === 'F';
    return {
        hit,
        frames,
        setup: values.length + ' 步',
        label: hit ? '已送达' : found.length + ' 颗星',
        advice: error
            ? '第 ' + (frames.length - 1) + ' 步' + error
            : '还没到旗子，补上后面的路线。',
        discovery:
            '走了 ' + (frames.length - 1) + ' 步，收集 ' + found.length + ' 颗星。试试更短路线。'
    };
}

export function eclipseType([x, large]) {
    const distance = Math.abs(x) * 30;
    const radius = large ? 64 : 38;
    if (distance >= 52 + radius) return '分开';
    if (distance > Math.abs(52 - radius)) return '偏食';
    return large ? '全食' : '环食';
}

export function charge(data, values) {
    const received = values.reduce((sum, on, i) => sum + on * data.panels[i], 0);
    const full = Math.min(data.cap, data.initial + received);
    const lost = data.initial + received - full;
    return { received, full, lost, balance: full - data.night };
}

export function rotateStar(id, turn) {
    let x = id % 4;
    let y = Math.floor(id / 4);
    for (let i = 0; i < turn; i++) [x, y] = [3 - y, x];
    return y * 4 + x;
}

export function signalPattern(data) {
    const bits = data.signal
        .repeat(data.repeat || 1)
        .split('')
        .map(Number);
    return data.reverse ? bits.reverse() : bits;
}

export function cargoLoad(values) {
    let left = 0,
        right = 0;
    for (const slot of values) {
        if (slot < 0) left -= slot;
        else right += slot;
    }
    return { left, right };
}

function crossLock(data, values) {
    let side = data.from;
    let level = data.level;
    let inside = false;
    let trips = 0;
    let error = '';
    const frames = [];
    let step = 0;

    function addFrame(text, gate = null) {
        let pos = side * 2;
        if (inside) pos = 1;
        frames.push({ level, pos, text, step, gate, error: !!error });
    }

    addFrame(side ? '从高处出发' : '从低处出发');
    for (const at of values) {
        step++;
        let text;
        if (trips === data.trips) error = '已到岸，后面的卡可以拿掉。';
        else if (at === 0) {
            const bank = inside ? 1 - side : side;
            if (level !== bank * data.height)
                error = level < bank * data.height ? '水面还低，先升水。' : '水面还高，先降水。';
            else {
                addFrame(bank ? '水面齐平，开高岸门。' : '水面齐平，开低岸门。', bank);
                if (inside) {
                    side = bank;
                    inside = false;
                    trips++;
                    addFrame('小船驶出闸室。', bank);
                    text = trips === data.trips ? '关门，靠岸完成！' : '关门，准备返航。';
                } else {
                    inside = true;
                    addFrame('小船驶进闸室。', bank);
                    text = '船已进闸，两边关门。';
                }
            }
        } else {
            const height = level + (at === 1 ? 1 : -1);
            if (height < 0 || height > data.height) error = '水位到头了，换个操作。';
            else {
                level = height;
                text = gateKeys[at] + '一格，' + (inside ? '船跟着水面移动。' : '空闸调整水位。');
            }
        }
        addFrame(error || text);
        if (error) break;
    }
    const hit = !error && trips === data.trips;
    let advice = '补一张过门卡试试。';
    if (inside && level !== (1 - side) * data.height)
        advice = side ? '船已进闸，降水到左岸高度。' : '船已进闸，升水到右岸高度。';
    if (error) advice = '第 ' + step + ' 步' + error;
    const last = frames.at(-1);
    return {
        hit,
        frames,
        setup: values.length + ' 步',
        label: hit ? '已靠岸' : ['低岸', '闸内', '高岸'][last.pos],
        advice,
        discovery: '调水 ' + values.filter((v) => v !== 0).length + ' 次。船和水面一起升降。'
    };
}

function sail(data, values) {
    let row = data.row;
    let error = '';
    const frames = [{ row, text: '从第 ' + (row + 1) + ' 行出发。' }];
    for (const [i, rudder] of values.entries()) {
        const drift = data.flow[i];
        const dest = row + drift + rudder;
        if (dest < 0 || dest > 4) error = '要出界了，把舵往中间调。';
        else if (data.rocks.some(([x, y]) => x === i + 1 && y === dest))
            error = '遇到浅滩，换一格走。';
        const delta = dest - row;
        row = Math.min(4, Math.max(0, dest));
        let text = '水 ' + rudders[drift + 1] + ' 和舵 ' + rudders[rudder + 1] + '，';
        if (!delta) text += '保持原行。';
        else text += (delta < 0 ? '上' : '下') + Math.abs(delta) + ' 格。';
        frames.push({ row, text: error || text, error: !!error });
        if (error) break;
    }
    const hit = !error && row === data.end;
    let advice =
        row < data.end ? '停在港口上方，把一段舵往下调。' : '停在港口下方，把一段舵往上调。';
    if (error) advice = '第 ' + (frames.length - 1) + ' 段' + error;
    return {
        hit,
        frames,
        setup: values.map((v) => rudders[v + 1]).join(''),
        label: error ? '遇阻' : '第 ' + (row + 1) + ' 行',
        advice,
        discovery: '每段位移都要算上水流。换个舵序再试。'
    };
}

// 只在按下执行键时读取这一轮，调整条件和回放不会重复计星。
export function runMission(kind, data, values, index, state = { values }) {
    if (townTasks[kind]) return testTown(kind, data, values, state);
    if (siteTasks[kind]) return runSite(kind, data, values);
    if (fieldTasks[kind]) return runField(kind, data, state);
    if (studioTasks[kind]) return runStudio(kind, data, values, index);
    const target = data.goals?.[index];
    const [a, b] = values;
    switch (kind) {
        case 'rover':
            return drive(data, values);
        case 'canal':
            return crossLock(data, values);
        case 'drift':
            return sail(data, values);
        case 'solar': {
            const { received, full, lost, balance } = charge(data, values);
            const hit = balance === target;
            const advice =
                balance < target ? '供电不够，试着展开更强的板。' : '电量多了，收起一块或换小板。';
            const label = balance < 0 ? '缺 ' + -balance + ' 格' : '剩 ' + balance + ' 格';
            const frames = [
                { energy: data.initial, text: '天亮前已有 ' + data.initial + ' 格。' },
                {
                    energy: full,
                    text:
                        '收 ' +
                        received +
                        ' 格，存到 ' +
                        full +
                        ' 格。' +
                        (lost ? '有 ' + lost + ' 格装不下。' : '')
                },
                {
                    energy: Math.max(0, balance),
                    text: '夜里需要 ' + data.night + ' 格，' + label + '。'
                }
            ];
            return {
                hit,
                frames,
                label,
                setup: '收 ' + received + ' 格',
                advice,
                discovery: lost
                    ? '装不下 ' + lost + ' 格，试试少开一块板。'
                    : '先看容量，再从存量中扣掉夜间用电。'
            };
        }
        case 'eclipse': {
            const label = eclipseType(values);
            let advice = '移到正中，试试另一种大小。';
            if (target === '偏食') advice = '让两个圆只重叠一部分。';
            if (target === '分开') advice = '把月亮再往外挪。';
            return {
                label,
                hit: label === target,
                setup: (b ? '大' : '小') + '月亮 · ' + (a || '中'),
                advice,
                discovery: '中心不动，只换大小，还能看到亮环吗？'
            };
        }
        case 'chute': {
            const [area, mass] = data.blue;
            const diff = a * mass - area * b;
            const value = Math.sign(diff) + 1;
            const label = ['橙先到', '同时到', '蓝先到'][value];
            return {
                hit: value === target,
                setup: '面 ' + a + ' 重 ' + b,
                label,
                advice:
                    value < target
                        ? '橙伞再慢点，增大伞面或减轻载荷。'
                        : '橙伞再快点，缩小伞面或增加载荷。',
                discovery: '不改载荷，换伞面再比一次。'
            };
        }
        case 'cargo': {
            const { left, right } = cargoLoad(values);
            const label = '左 ' + left + ' 右 ' + right;
            let advice = '';
            if (values.length !== data.count)
                advice = '要装 ' + data.count + ' 箱，现在有 ' + values.length + ' 箱。';
            else if (left !== right)
                advice =
                    (left > right ? '左' : '右') +
                    '边多 ' +
                    Math.abs(left - right) +
                    ' 分，把这边的箱往里移。';
            else if (data.score && data.score !== left)
                advice = '两边一样啦，再把每边调到 ' + data.score + ' 分。';
            return {
                hit: !advice,
                label,
                setup: values.length + ' 箱',
                advice,
                discovery: '一边多一分，船就往那边偏。'
            };
        }
        case 'echo': {
            const frames = Array.from({ length: target * 2 + 1 }, (_, i) => ({
                depth: Math.min(i, 2 * target - i),
                text:
                    (i <= target ? '去程' : '回程') +
                    ' · ' +
                    i +
                    ' 拍，离水面 ' +
                    Math.min(i, 2 * target - i) +
                    ' 格'
            }));
            return {
                hit: a === target,
                frames,
                setup: target * 2 + ' 拍',
                label: '标 ' + a + ' 格',
                advice: '去程回程各一半。标得太' + (a > target ? '深' : '浅') + '啦。',
                discovery: '来回 ' + target * 2 + ' 拍，直下走了 ' + target + ' 格。'
            };
        }
        case 'stars':
        case 'beacon': {
            const stars = kind === 'stars';
            const goal = stars
                ? data.path.map((n) => rotateStar(n, data.turn))
                : signalPattern(data);
            const wrong = goal.findIndex((n, i) => values[i] !== n);
            const hit = wrong < 0 && goal.length === values.length;
            const count = values.filter((n, i) => n === goal[i]).length;
            const frames = values.map((v, i) => ({
                text: stars ? '第 ' + (i + 1) + ' 颗星' : i + 1 + ' 拍 · ' + (v ? '亮' : '暗'),
                error: !hit && i === wrong
            }));
            const setup = stars ? values.length + ' 点' : values.filter(Boolean).length + ' 亮';
            let label = hit ? '复原成功' : '对了 ' + count + ' 处';
            if (stars && values.length > goal.length) label = '自由星图';
            const advice =
                '从第 ' +
                ((wrong === -1 ? goal.length : wrong) + 1) +
                (stars ? ' 颗星起对一对位置。' : ' 拍起检查亮暗。');
            return {
                hit,
                frames,
                setup,
                label,
                advice,
                discovery: stars ? '换个起点给自己的星图取个名字。' : '把亮格连起来看，是几次亮起？'
            };
        }
    }
}

export function checkMission(kind, data, state) {
    const values = state.values;
    if (kind === 'crane' && state.hand) return '先点站台把箱子放稳。';
    if (!values.length) return '先在画面上试一试，再按黄色按钮。';
    if (kind === 'echo' && (!state.scanned || !values[0])) return '先探测，再点右边的尺子标水深。';
    if (state.peek) return '先盖住图案，再凭记忆复原。';
    const index = state.free ? 0 : state.index;
    let task = data;
    if (state.free && kind === 'echo') task = { goals: [probeDepth(data, state)] };
    if (state.puzzle) {
        task =
            kind === 'stars' ? { path: state.puzzle, turn: 0 } : { signal: state.puzzle.join('') };
    }
    if (state.blueprint) task = state.blueprint.clues;
    const artwork = state.free && !state.blueprint ? describeArt(kind, data, values) : null;
    const last = artwork || runMission(kind, task, values, index, state);
    if (typeof last === 'string') return last;
    last.index = index;
    const next = {
        ...state,
        last,
        before: state.last,
        runs: state.runs + 1,
        show: true,
        hit: !!last.hit
    };
    if (state.blueprint) {
        const success =
            kind === 'blocks' ? '两面都对上啦！还能换个搭法吗？' : '传真还原成功！交换角色再试。';
        return { state: next, message: last.hit ? success : last.advice };
    }
    if (state.puzzle) {
        if (last.hit) next.peek = true;
        return {
            state: next,
            message: last.hit ? '复原成功！点“换人出题”，轮到你考考家人。' : last.advice
        };
    }
    if (state.free) {
        if (kind === 'stars' || kind === 'beacon') {
            last.label =
                kind === 'stars'
                    ? values.length + ' 颗星'
                    : values.filter((v, i) => v && !values[i - 1]).length + ' 次亮起';
            last.frames.forEach((frame) => {
                frame.error = false;
            });
        }
        if (kind === 'echo') last.label = task.goals[0] + ' 格深';
        let message = last.discovery;
        if (state.last && last.label === state.last.label && last.setup === state.last.setup)
            message = '两次结果一样。你改变的是哪个条件？';
        if (last.frames?.at(-1)?.error || (kind === 'echo' && !last.hit)) message = last.advice;
        return { state: next, message };
    }
    if (!last.hit) return { state: next, message: last.advice };
    next.index++;
    next.won = next.index === (data.goals?.length || 1);
    if (kind === 'echo') next.scanned = false;
    return {
        state: next,
        message: next.won
            ? ''
            : '成功！' + (kind === 'echo' ? '换个位置再探测。' : '换个目标再试。')
    };
}
