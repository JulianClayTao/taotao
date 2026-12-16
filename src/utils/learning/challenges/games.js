import { action, interleave } from './tasks.js';
import { traceProgram } from '../program.js';
import { moves } from '../../../config/coding.js';
import { motifs, paints, recipes, pictureSets } from '../../../config/challengePaths.js';

// 每个草地由一条带转弯的可行走廊构成。冰面延长一次移动，仍按正式课堂的轨迹执行。
export function routeTasks(level) {
    const groups = [];
    for (const horizontal of [true, false]) {
        for (const dx of [-1, 1]) {
            for (const dy of [-1, 1]) {
                groups.push(
                    Array.from({ length: 6 }, (_, i) =>
                        createRoute(level, horizontal, dx, dy, (i + groups.length) % 6)
                    )
                );
            }
        }
    }
    return interleave(groups);
}

function createRoute(level, horizontal, dx, dy, n) {
    const width = 5;
    const cells = Array(25).fill(level ? '~' : '.');
    const row = dy > 0 ? 0 : 4;
    const col = dx > 0 ? 0 : 4;
    const first = 2 + (n % 3);
    const second = 2 + Math.floor(n / 3);
    const path = [];
    let at = row * width + col;
    const turn = level === 2 ? 3 : 2;
    cells[at] = 'S';
    for (let part = 0; part < turn; part++) {
        const across = horizontal === (part % 2 === 0);
        const dir = across ? dx : dy;
        const distance = [first, second, 1][part];
        for (let step = 1; step <= distance; step++) {
            const direction = part === 2 ? -dir : dir;
            at += direction * (across ? 1 : width);
            const ice = level === 2 && part === 0 && step < distance;
            cells[at] = ice ? 'I' : '.';
            if (!ice)
                path.push(
                    moves.findIndex(
                        (m) =>
                            m.dx === (across ? direction : 0) && m.dy === (across ? 0 : direction)
                    )
                );
        }
        if (part === 0) cells[at] = 'C';
    }
    cells[at] = 'H';
    const map = Array.from({ length: 5 }, (_, y) =>
        cells.slice(y * width, y * width + width).join('')
    );
    const frames = traceProgram(map, path);
    const labels = moves.map((m) => m.arrow);
    const steps = path.map((i) => action(labels[i], labels));
    const id = map.join('/');
    return {
        kind: 'route',
        id,
        map,
        steps,
        trail: [cells.indexOf('S'), ...frames.map((f) => f.at)],
        prompt: [
            '先直走到胡萝卜，再转弯回家',
            '沿草地拿到胡萝卜，别踩小溪',
            '滑过冰桥，吃到胡萝卜再回家'
        ][level],
        tip:
            level === 2 ? '蓝冰上不用多点，一支箭头滑到草地。' : '看小兔和胡萝卜在哪一行、哪一列。',
        fact: '用了 ' + steps.length + ' 条指令。' + steps.map((step) => step.answer).join(' ')
    };
}

export function pictureIndex(set, name) {
    const index = pictureSets[set].indexOf(name);
    if (set === 0) return [0, 1, 4, 5, 6, 7][index];
    return set * 12 + index;
}

function pictureRun(level, set, indices, kind) {
    const memory = kind === 'memory';
    const icons = pictureSets[set];
    const names = indices.map((i) => icons[i]);
    const missing = memory ? names.length : level + 1;
    const visible = memory ? [] : names.slice(0, -missing);
    const targets = names.slice(-missing);
    const options = memory ? icons : [...new Set(names)];
    const steps = targets.map((name) => action(name, options));
    const prompt = memory
        ? '看完图片，按出现的顺序点回来'
        : '找一找重复的小组，接着摆' + missing + '张';
    const fact = memory
        ? '记忆路线是 ' + names.join(' → ')
        : '重复的小组是 ' + names.slice(0, (names.length - missing) / 2).join('、') + '。';
    return {
        kind,
        id: set + '-' + indices.join(''),
        set,
        visible,
        targets,
        steps,
        prompt,
        fact,
        tip: memory
            ? '念出名字，像讲故事一样把它们连起来。'
            : '把前后两组对齐，看看哪些位置的图一样。'
    };
}

// 每关轮换四套插画和起点。组内不同的间隔保证每一串图片各不相同。
function pictureTasks(level, kind) {
    const groups = pictureSets.map((icons, set) =>
        [1, 5, 2, 4].flatMap((jump) =>
            icons.map((_, a) => {
                const b = (a + jump) % 6;
                const c = (b + 3) % 6;
                if (kind === 'memory') {
                    const positions = [a, b, c, (a + 3) % 6];
                    return pictureRun(level, set, positions.slice(0, 2 + level), kind);
                }
                let cycle = [a, b];
                if (level === 1) cycle = (set + a) % 2 ? [a, a, b] : [a, b, b];
                if (level === 2)
                    cycle = [
                        [a, b, c, b],
                        [a, a, b, c],
                        [a, b, a, c]
                    ][(set + a) % 3];
                return pictureRun(
                    level,
                    set,
                    [...cycle, ...cycle, ...cycle.slice(0, level + 1)],
                    kind
                );
            })
        )
    );
    return interleave(groups);
}

export function memoryTasks(level) {
    return pictureTasks(level, 'memory');
}

export function logicTasks(level) {
    return pictureTasks(level, 'pattern');
}

export function paintTasks(level) {
    const palette = paints.map(([name]) => name);
    const colors = level === 2 ? recipes.slice(3) : recipes.slice(0, 3);
    const groups = motifs.map((motif, i) => {
        if (!level)
            return paints.slice(0, 6).map(([color, fill], index) => ({
                kind: 'ink',
                id: i + '-' + index,
                motif: i,
                fill,
                steps: [action(color, palette.slice(0, 6))],
                prompt: '给' + motif + '涂上' + color + '色',
                tip: '看看色盘上的颜色和名字。',
                fact: motif + '穿上了' + color + '色的新衣。'
            }));
        return colors.map(([color, first, last, fill]) => {
            const choices = level === 1 ? palette.slice(0, 3) : [palette[first], '白', '黑'];

            const parts = [palette[first], palette[last]];
            return {
                kind: 'ink',
                id: i + '-' + color,
                motif: i,
                fill,
                parts,
                prompt: '调出' + color + '，给' + motif + '上色',
                steps: [action(parts[0], choices), action(parts[1], choices)],
                unordered: level === 1,
                tip: level === 1 ? '试着混合两种原色。' : '先点底色。加白变浅，加少量黑变深。',
                fact: parts.join(' + ') + '，调出' + color + '。实际颜料的效果会有差别。'
            };
        });
    });
    // 相邻两题换图案，也换目标颜色。
    return interleave(
        groups.map((rows, i) => {
            const offset = i % rows.length;
            return [...rows.slice(offset), ...rows.slice(0, offset)];
        })
    );
}
