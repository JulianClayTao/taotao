// 每步都保留作答前和验证后的摆法。三种颜色分别对应三批珠子，灰色虚位表示拿走了。
function step(prompt, line, answer, before, after, explanation) {
    return { prompt, line, answer, before, after, explanation };
}

export function bead(count, color = 'blue') {
    return Array(count).fill(color);
}

function countSteps(a, b, back) {
    const steps = [];
    const sign = back ? '−' : '+';
    let start = bead(a);
    for (let i = 1; i <= b; i++) {
        const value = back ? a - i : a + i;
        const after = back
            ? [...bead(value), ...bead(i, 'gone')]
            : [...bead(a), ...bead(i, 'gold')];
        const prompt =
            '从 ' +
            a +
            ' 开始，' +
            (back ? '往回' : '往后') +
            '数 ' +
            b +
            ' 步。第 ' +
            i +
            ' 步到几？';
        const explanation =
            (back ? '拿走一颗' : '添上一颗') +
            '，从 ' +
            (back ? value + 1 : value - 1) +
            ' 数到 ' +
            value +
            '。';
        steps.push(step(prompt, a + ' ' + sign + ' ' + i, value, start, after, explanation));
        start = after;
    }
    return steps;
}

function addToTen(a, b) {
    const gap = 10 - a;
    const rest = b - gap;
    const start = [...bead(a), ...bead(gap, 'gap'), ...bead(b, 'gold')];
    const full = [...bead(a), ...bead(gap, 'gold'), ...bead(rest, 'mint')];
    return [
        step(
            '第一盒有 ' + a + ' 颗，还差几颗能凑满十？',
            a + ' + □ = 10',
            gap,
            start,
            full,
            '从第二盒移来 ' + gap + ' 颗黄珠，第一盒满十了。'
        ),
        step(
            '把 ' + b + ' 拆成两份。用掉 ' + gap + ' 颗，还剩几颗？',
            b + ' − ' + gap,
            rest,
            full,
            full,
            '黄珠和绿珠合起来还是 ' + b + ' 颗，绿珠有 ' + rest + ' 颗。'
        ),
        step(
            '一整盒加上剩下的珠子，一共有几颗？',
            '10 + ' + rest,
            10 + rest,
            full,
            full,
            '十和 ' + rest + ' 合起来是 ' + (10 + rest) + '。'
        )
    ];
}

function subtract(a, b, breakTen) {
    const ones = a - 10;
    const start = [...bead(10), ...bead(ones, 'gold')];
    if (breakTen) {
        const kept = [...bead(10 - b), ...bead(b, 'gone'), ...bead(ones, 'gold')];
        const end = [...bead(10 - b), ...bead(ones, 'gold')];
        return [
            step(
                '把 ' + a + ' 拆成十和几？',
                a + ' = 10 + □',
                ones,
                start,
                start,
                '第一盒不拆，第二盒的 ' + ones + ' 颗先放在一边。'
            ),
            step(
                '先不动第二盒，只从十里拿走 ' + b + ' 颗。',
                '10 − ' + b,
                10 - b,
                start,
                kept,
                '第一盒拿走 ' + b + ' 颗，剩下 ' + (10 - b) + ' 颗蓝珠。'
            ),
            step(
                '把第二盒的 ' + ones + ' 颗并回来。',
                10 - b + ' + ' + ones,
                a - b,
                kept,
                end,
                '第二盒的黄珠还在，和剩下的蓝珠合起来就是答案。'
            )
        ];
    }
    const rest = b - ones;
    const ten = [...bead(10), ...bead(ones, 'gone')];
    const end = [...bead(a - b), ...bead(rest, 'gone')];
    return [
        step(
            '先拿掉第二盒的珠子。拿走几颗正好剩十？',
            a + ' − □ = 10',
            ones,
            start,
            ten,
            '第二盒拿走 ' + ones + ' 颗，第一盒正好是十。'
        ),
        step(
            '共要减 ' + b + '，已减 ' + ones + '，还得减几？',
            b + ' − ' + ones,
            rest,
            ten,
            ten,
            '把 ' + b + ' 拆成 ' + ones + ' 和 ' + rest + '，还要拿走 ' + rest + ' 颗。'
        ),
        step(
            '接着从十里减去 ' + rest + '。',
            '10 − ' + rest,
            a - b,
            ten,
            end,
            '两次一共拿走 ' + b + ' 颗，蓝珠还剩 ' + (a - b) + ' 颗。'
        )
    ];
}

function nearDouble(a, b) {
    const start = [...bead(a), ...bead(10 - a, 'empty'), ...bead(b, 'gold')];
    const paired = [...bead(a), ...bead(10 - a, 'empty'), ...bead(a, 'gold'), 'mint'];
    const end = [...bead(a), ...bead(a, 'gold'), 'mint'];
    return [
        step(
            '两盒对齐，黄珠比蓝珠多几颗？',
            b + ' − ' + a,
            1,
            start,
            paired,
            '多出的一颗标成绿色，先把它放在一边。'
        ),
        step(
            '先把一样长的两份加起来。',
            a + ' + ' + a,
            2 * a,
            paired,
            paired,
            '两份都是 ' + a + ' 颗，合起来是 ' + 2 * a + ' 颗。'
        ),
        step(
            '别忘了多出来的一颗。',
            2 * a + ' + 1',
            a + b,
            paired,
            end,
            '把那颗绿珠加回来，一共 ' + (a + b) + ' 颗。'
        )
    ];
}

function missingPart(a, b) {
    const gap = a - b;
    const known = [...bead(b), ...bead(gap, 'gap')];
    const full = [...bead(b), ...bead(gap, 'gold')];
    return [
        step(
            '总数是 ' + a + '。蓝珠有 ' + b + ' 颗，添几颗能补齐？',
            b + ' + □ = ' + a,
            gap,
            known,
            full,
            '添上 ' + gap + ' 颗黄珠，刚好凑齐 ' + a + ' 颗。'
        ),
        step(
            '一共 ' + a + ' 颗，拿走蓝珠，还剩几颗？',
            a + ' − ' + b,
            gap,
            full,
            [...bead(b, 'gone'), ...bead(gap, 'gold')],
            '减法可以用加法检查。还剩 ' + gap + ' 颗，放回 ' + b + ' 颗就是 ' + a + ' 颗。'
        )
    ];
}

function threeParts(a, b, c) {
    const start = [...bead(a), ...bead(b, 'gold'), ...bead(c, 'mint')];
    const ten = [...bead(a), ...bead(c, 'mint'), ...bead(b, 'gold')];
    return [
        step(
            '蓝珠和哪一组能合成十？',
            a + ' + □ = 10',
            c,
            start,
            ten,
            '换个顺序，先把 ' + c + ' 颗绿珠移到蓝珠旁边。'
        ),
        step('先把蓝珠和绿珠相加。', a + ' + ' + c, 10, ten, ten, '第一盒刚好十颗，黄珠还没有加。'),
        step(
            '再加上中间那一组黄珠。',
            '10 + ' + b,
            10 + b,
            ten,
            ten,
            '十颗加上 ' + b + ' 颗黄珠，一共 ' + (10 + b) + ' 颗。'
        )
    ];
}

const builders = {
    forward: (a, b) => countSteps(a, b, false),
    back: (a, b) => countSteps(a, b, true),
    bridge: addToTen,
    level: (a, b) => subtract(a, b, false),
    break: (a, b) => subtract(a, b, true),
    double: nearDouble,
    missing: missingPart,
    three: threeParts
};

export function mentalPlan(item) {
    const minus = ['back', 'level', 'break', 'missing'].includes(item.kind);
    const steps = builders[item.kind](...item.values);
    const expression = item.values.join(minus ? ' − ' : ' + ');
    return { expression, steps, answer: steps.at(-1).answer };
}

export function mentalChoices(answer, limit = 20) {
    if (limit < 20 && answer === limit) return [answer - 2, answer - 1, answer];
    if (answer === 0) return [0, 1, 2];
    const offset = answer < 2 ? 1 : 2;
    if (answer >= 19) return [answer - 3, answer - 1, answer];
    return [answer - offset, answer, answer + 1];
}
