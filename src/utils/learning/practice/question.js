import { mixedSteps } from '../operationPlan.js';

// 题目描述与答案使用同一组参数。正确选项放在首位，展示时再打乱顺序。
export function problem(visual, question, answer, reason, alternatives, tip) {
    const options = [answer, ...alternatives].map(String);
    return { visual, question, options, reason, tip };
}

export function number(visual, question, value, reason, tip, step = 1) {
    const answer = rounded(value);
    // 同一道题重练时保留干扰项，避免总能靠选中间数猜对。
    const offset = Math.abs(Math.round(answer / step) + question.length + reason.length) % 3;
    const sign = answer < 0 ? -1 : 1;
    const first =
        Math.abs(answer) >= 2 * step
            ? offset
            : Math.min(offset, Math.floor(Math.abs(answer) / step));
    const others = [0, 1, 2]
        .filter((i) => i !== first)
        .map((i) => rounded(answer + (i - first) * step * sign));
    return problem(visual, question, answer, reason, others, tip);
}

export function rounded(value) {
    return Math.round(value * 10000) / 10000;
}

export function gcd(a, b) {
    while (b) {
        [a, b] = [b, a % b];
    }
    return a;
}

export function fraction(a, b) {
    const f = gcd(a, b);
    if (b === f) return String(a / f);
    return a / f + '⁄' + b / f;
}

export function fractionTask(visual, question, a, b, reason, tip) {
    return problem(
        visual,
        question,
        fraction(a, b),
        reason,
        [fraction(a + 1, b), fraction(a - 1, b)],
        tip
    );
}

export function clockLabel(minutes) {
    const time = (minutes + 720) % 720;
    return (Math.floor(time / 60) || 12) + '时' + String(time % 60).padStart(2, '0') + '分';
}

export function clockTask(hour, minute, add) {
    const start = hour * 60 + minute;
    const end = start + add;
    const question = add ? '再过' + add + '分钟是几点？' : '钟面上是几点？';
    const reason = add
        ? clockLabel(start) + '往前走' + add + '分钟，到' + clockLabel(end) + '。'
        : '分针走了' + minute / 5 + '大格，每格5分钟。';
    return problem(
        ['clock', hour, minute, add],
        question,
        clockLabel(end),
        reason,
        [clockLabel(end + 60), clockLabel(end - 5)],
        '先看短针经过几，再看长针走了多少格。'
    );
}

export function positions(n) {
    return [(n % 5) + 1, Math.floor(n / 5) + 1];
}

export function multiple(a, b, level) {
    const total = a * b;
    const tip = '每份的个数乘份数就是总数。';
    if (!level)
        return number(
            ['groups', a, b],
            '每盘' + a + '颗，' + b + '盘共几颗？',
            total,
            a + ' × ' + b + ' = ' + total,
            tip
        );
    if (level === 1)
        return number(
            ['groups', a, b],
            '再添同样一盘，共几颗？',
            total + a,
            total + ' + ' + a + ' = ' + (total + a),
            tip
        );
    return number(
        ['groups', a, b],
        '每盘拿走1颗，还剩几颗？',
        total - b,
        '每盘剩' + (a - 1) + '颗，再乘' + b + '。',
        tip
    );
}

export function bars(level, n) {
    const [a, b] = positions(n);
    const c = 2 + ((n * 3) % 6);
    const visual = ['bars', a, b, c];
    if (!level)
        return number(
            visual,
            '第一组和第二组合计多少？',
            a + b,
            a + ' + ' + b + ' = ' + (a + b),
            '先读出左边两根柱子上的数字。'
        );
    if (level === 1)
        return number(
            visual,
            '三组合计多少？',
            a + b + c,
            a + ' + ' + b + ' + ' + c + ' = ' + (a + b + c),
            '从左往右逐组累加。'
        );
    const max = Math.max(a, b, c);
    return number(
        visual,
        '全补到最高的一样多，还需几个？',
        3 * max - a - b - c,
        '都到' + max + '个，需要' + 3 * max + '个，再减现有的。',
        '先算三组补齐后要有多少个。'
    );
}

export function arrows(n, level, diagonal = false) {
    const names = ['北', '东北', '东', '东南', '南', '西南', '西', '西北'];
    const start = n % 8;
    const turn = Math.floor(n / 8) + 3 * level + Number(diagonal);
    const sign = diagonal ? -1 : 1;
    const steps = sign * turn;
    const answer = names[(start + steps + 16) % 8];
    const question = turn
        ? (diagonal ? '逆时针转' : '顺时针转') + Math.abs(steps) * 45 + '°后指向哪？'
        : '箭头指向哪一方？';
    const options = names
        .filter((_, i) => i % 2 === (start + steps + 16) % 2)
        .filter((name) => name !== answer);
    return problem(
        ['compass', start * 45, steps * 45],
        question,
        answer,
        '起点朝' + names[start] + '，终点朝' + answer + '。',
        options.slice(0, 2),
        '上北下南，左西右东。每转45°走一格。'
    );
}

export function addStory(a, b, sign) {
    const plus = sign === '+';
    const answer = plus ? a + b : a - b;
    const visual = a + ' ' + sign + ' ' + b;
    const question = plus ? '合起来有多少？' : '还剩多少？';
    return number(
        ['column', a, b, sign],
        question,
        answer,
        visual + ' = ' + answer,
        '把相同数位对齐，从个位开始算。'
    );
}

export function orderTask(expression, question) {
    const steps = mixedSteps(expression);
    return number(
        ['order', expression],
        question,
        steps.at(-1).answer,
        steps.map((step) => step.line + '=' + step.answer).join('，'),
        steps[0].rule
    );
}

export function product(a, b, level) {
    const total = a * b;
    const tip = '把两位或三位数拆开，分别乘，再把结果相加。';
    const unit = Math.floor(b / 10) * 10;
    const expression = b < 10 ? (a % 10) * b : a * (b - unit);
    const reason = total - expression + ' + ' + expression + ' = ' + total;
    if (!level) return number(a + ' × ' + b, '算一算，积是多少？', total, reason, tip);
    if (level === 1)
        return number(
            '每袋' + a + '颗　共' + b + '袋',
            '一共几颗糖？',
            total,
            a + ' × ' + b + ' = ' + total,
            tip
        );
    return number(
        a + ' × ' + b + ' − ' + b,
        '每袋拿走1颗，还剩几颗？',
        total - b,
        a - 1 + ' × ' + b + ' = ' + (total - b),
        '先看每袋还剩多少，再乘袋数。'
    );
}

export function ratioTask(a, b, visual, question, reason) {
    const factor = gcd(a, b);
    const left = a / factor;
    const right = b / factor;
    return problem(
        visual,
        question,
        left + '∶' + right,
        reason,
        [left + 1 + '∶' + right, left + '∶' + (right + 1)],
        '前后两项同时除以最大公因数。'
    );
}
