import { shuffled } from '../games/session.js';
import { blends } from '../../config/pinyin.js';
import { collections } from '../../config/poetry.js';
import { orchard } from '../../config/orchard.js';
import { lamps, lightNames } from '../../config/lightLab.js';
import { rounds } from '../../config/adventure.js';
import { sky, animals } from '../../config/discovery.js';
import { natureStories } from '../../config/natureStories.js';

function choices(pool, answer, size) {
    const others = shuffled([...new Set(pool)].filter((item) => item !== answer));
    return shuffled([answer, ...others.slice(0, size - 1)]);
}

export function discovery(id, level, index) {
    const zoo = id === 'zoo';
    const deck = zoo ? animals : sky;
    const [answer, clue, question, detail, extra] = deck[index];
    let prompt;
    if (zoo) prompt = ['谁的影子？', clue, question][level];
    else prompt = ['图里是谁？', question, detail][level];
    const visible = zoo ? level === 0 : level !== 2;
    const pool = zoo && level === 2 ? extra.map((i) => animals[i][0]) : deck.map((row) => row[0]);
    return {
        type: 'pick',
        prompt,
        answer,
        choices: choices(pool, answer, level + 2),
        art: (zoo ? 'a' : 's') + index,
        cover: !visible,
        silhouette: zoo && level === 0,
        hint: level === 1 && zoo ? detail : clue,
        fact: zoo ? detail : extra
    };
}

function phonics(level, index) {
    const { word, symbol, reading, initial, final, choices: parts } = blends[index];
    const common = {
        art: 'w' + index,
        caption: word,
        voice: word,
        hint: '读一读“' + word + '”，留意第一个字。',
        fact: symbol + '，' + initial + ' 和 ' + final + ' 拼成 ' + reading + '。'
    };
    if (level === 0)
        return {
            ...common,
            type: 'pick',
            caption: '',
            prompt: '哪个字是“' + word + '”的第一个字？',
            answer: symbol,
            choices: choices(
                blends.map((item) => item.symbol),
                symbol,
                2
            )
        };
    if (level === 1)
        return {
            ...common,
            type: 'pick',
            prompt: '第一个字怎么读？',
            answer: reading,
            choices: shuffled(parts.map((part) => initial + part))
        };
    const options = choices(
        blends.map((item) => item.initial),
        initial,
        2
    );
    return {
        ...common,
        type: 'order',
        prompt: '先点声母，再点带调韵母。',
        answer: [initial, final],
        choices: shuffled([...options, ...choices(parts, final, 2)]),
        hint: '第一个字读 ' + reading + '，从 ' + initial + ' 开始。'
    };
}

function growing(level, stop, round) {
    const chapter = [0, 1, 3, 4][stop];
    const story = natureStories[chapter];
    const current = level === 0 ? [0, 1, 3][round] : round;
    const next = level === 0 ? current : current + 1;
    const step = story.steps[next];
    const sequence = level === 1;
    const task = {
        type: 'pick',
        prompt: sequence ? '接下来会变成什么？' : '画面里是哪一步？',
        answer: step.name,
        choices: choices(
            story.steps.map((entry) => entry.name),
            step.name,
            level + 2
        ),
        growth: { chapter, current, next },
        hint: step.clue,
        fact: step.name + '。' + step.discovery
    };
    if (level === 2) {
        task.cover = true;
        task.prompt = step.clue;
        task.hint = step.text;
    }
    return task;
}

function verse(level, stop, round) {
    const book = collections[stop].poems;
    const index = (round + level) % book.length;
    const poem = book[index];
    const common = { art: 'p' + (4 * stop + index), caption: poem.title };
    if (level === 0)
        return {
            ...common,
            type: 'pick',
            prompt: '画和诗句来自哪首诗？',
            caption: poem.lines[0],
            answer: poem.title,
            choices: choices(
                book.map((item) => item.title),
                poem.title,
                2
            ),
            hint: poem.notes[0],
            fact:
                poem.author +
                '的《' +
                poem.title +
                '》里写道，“' +
                poem.lines.slice(0, 2).join('') +
                '”'
        };
    if (level === 1)
        return {
            ...common,
            type: 'pick',
            prompt: '“' + poem.lines[round] + '”下一句是？',
            answer: poem.lines[round + 1],
            choices: shuffled(poem.lines.filter((_, i) => i !== round)),
            hint: poem.notes[round + 1],
            fact: poem.lines[round] + poem.lines[round + 1]
        };
    const line = poem.lines[round + 1].replace(/[，。？！]/g, '');
    const parts = line.match(/.{1,2}/g);
    return {
        ...common,
        type: 'order',
        prompt: '接着“' + poem.lines[round] + '”把下一句拼好。',
        answer: parts,
        choices: shuffled(parts),
        hint: poem.notes[round + 1] + '开头是“' + parts[0] + '”。',
        fact: poem.lines[round] + poem.lines[round + 1]
    };
}

function fruit(level, stop, round) {
    const item = orchard[level][stop][round];
    const kind = stop === 3 ? round : stop;
    const name = ['苹果', '梨', '橙子'][kind];
    if (!level)
        return {
            type: 'count',
            kind,
            total: item,
            answer: item,
            prompt: '把' + name + '一个个点亮，数一数。',
            hint: '点亮的水果不会重复数。',
            fact: '一共有 ' + item + ' 个' + name + '。'
        };
    const [left, right] = item.split(/[+-]/).map(Number);
    const adding = item.includes('+');
    const total = adding ? left + right : left - right;
    if (level === 1)
        return {
            type: 'pick',
            kind,
            total: left,
            change: right,
            adding,
            answer: String(total),
            choices: choices([total - 1, total + 1, total + 2].map(String), String(total), 3),
            prompt: adding
                ? '又摘了 ' + right + ' 个，一共有多少个？'
                : '吃掉画斜线的 ' + right + ' 个，还剩几个？',
            hint: adding ? '把两组放在一起数。' : '只数没有被划掉的水果。',
            fact: item + ' = ' + total + '，现在有 ' + total + ' 个' + name + '。'
        };
    const target = adding ? total : left;
    const start = adding ? left : total;
    return {
        type: 'basket',
        kind,
        total: target,
        answer: target - start,
        prompt: '已有 ' + start + ' 个，再装几个才有 ' + target + ' 个？',
        caption: start + ' + ? = ' + target,
        hint: '从 ' + start + ' 开始，接着数到 ' + target + '。',
        fact:
            start +
            ' + ' +
            right +
            ' = ' +
            target +
            '，也可以算 ' +
            target +
            ' − ' +
            start +
            ' = ' +
            right +
            '。'
    };
}

function light(level, index) {
    const sequence = [
        [1, 2, 4, 2, 4, 1, 4, 1, 2, 3, 5, 6],
        [3, 5, 7, 6, 3, 7, 5, 6, 7, 6, 5, 3],
        [1, 2, 4, 3, 5, 6, 4, 1, 2, 6, 3, 5]
    ];
    const target = sequence[level][index];
    const shade = level === 2;
    const lights = lamps.filter((bit) => target & bit).map((bit) => lightNames[bit]);
    const start =
        level === 1
            ? [1, 1, 3, 2, 2, 6, 4, 4, 5, 7, 7, 7][index]
            : [0, 0, 0, 1, 2, 4, 3, 6, 5, 0, 0, 0][index];
    if (shade) {
        const blocked = lights.join('和');
        const answer = lightNames[7 - target];
        return {
            type: 'shadow',
            prompt: '白光里挡住' + blocked + '，还剩什么光？',
            blocked: target,
            answer,
            choices: choices(lightNames.slice(1), answer, 4),
            hint: '红、绿、蓝三盏灯里，去掉' + blocked + '，还亮着哪几盏？',
            fact: '挡住' + lights.join('和') + '，剩下的光合在一起是' + answer + '。'
        };
    }
    return {
        type: 'lamp',
        start,
        answer: target,
        prompt: '调一调灯，照出' + lightNames[target] + '。',
        hint: '试试只打开' + lights.join('和') + '。',
        fact:
            lights.length === 1
                ? '这是一束' + lightNames[target] + '，还可以和别的光混合。'
                : lights.join('、') + '叠在一起会看到' + lightNames[target] + '。'
    };
}

export function clockText(value) {
    const hour = Math.floor(value / 60) % 12 || 12;
    const minute = value % 60;
    return hour + '点' + (minute ? minute + '分' : '整');
}

function clock(level, stop, round) {
    const start = ([6, 9, 12, 5][stop] + round) % 12;
    const minute = [30, 15, 45][(round + stop) % 3];
    const extra = [15, 30, 45, 60][(round + stop) % 4];
    const base = start * 60 + minute;
    if (!level) {
        const answer = clockText(start * 60);
        return {
            type: 'pick',
            time: start * 60,
            answer,
            choices: choices(
                [1, 2, 3].map((n) => clockText((start + n) * 60)),
                answer,
                2
            ),
            prompt: '现在是几点？',
            hint: '长针指着 12，看短针指向谁。',
            fact: '分针指向 12，时针指向 ' + (start || 12) + '，就是' + answer + '。'
        };
    }
    const answer = level === 1 ? base : (base + extra) % 720;
    const prompt =
        level === 1
            ? '拨到' + clockText(answer) + '。'
            : clockText(base) + '过 ' + extra + ' 分钟是几点？';
    return {
        type: 'clock',
        answer,
        time: level === 1 ? ((start + 11) % 12) * 60 : base,
        prompt,
        hint: '分针走一大格是 5 分钟，走一圈是 1 小时。',
        fact: '现在是' + clockText(answer) + '。长针指向 ' + ((answer % 60) / 5 || 12) + '。'
    };
}

function memory(level, stop) {
    const pool = Array.from({ length: 12 }, (_, i) => 'a' + ((i + stop * 4) % 12));
    const length = 3 + level;
    const shown = shuffled(pool.slice(0, stop === 3 ? pool.length : Math.max(4, length))).slice(
        0,
        length
    );
    return {
        type: 'memory',
        shown,
        prompt: level === 2 ? '从最后一张开始，倒着找。' : '按刚才的顺序，找出小动物。',
        answer: level === 2 ? [...shown].reverse() : shown,
        choices: shuffled([
            ...shown,
            ...shuffled(pool.filter((key) => !shown.includes(key))).slice(0, 1)
        ]),
        hint: '给它们编个小故事，点“再看一次”试试。',
        fact: '记住啦！把小动物连成故事，更容易记住顺序。'
    };
}

export function mission({ id, level, stop, round }) {
    const index = stop * rounds + round;
    switch (id) {
        case 'phonics':
            return phonics(level, index * 2 + (level === 1 ? 1 : 0));
        case 'farm':
            return phonics(level, 24 + index * 2 + (level === 1 ? 1 : 0));
        case 'growth':
            return growing(level, stop, round);
        case 'poem':
            return verse(level, stop, round);
        case 'time':
            return clock(level, stop, round);
        case 'fruit':
            return fruit(level, stop, round);
        case 'lamp':
            return light(level, index);
        case 'memory':
            return memory(level, stop);
        case 'zoo':
        case 'space':
            return discovery(id, level, index);
        default:
            throw new Error('没有这个闯关主题');
    }
}
