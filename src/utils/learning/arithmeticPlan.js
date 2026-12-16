import { bead, mentalPlan } from './mentalPlan.js';

const units = ['个', '十', '百', '千'];

function smallPlan({ a, b, minus }) {
    // 只有跨十时才需要拆数，正好到十的题仍可直接数。
    if (!minus && a < 10 && a + b > 10) return mentalPlan({ kind: 'bridge', values: [a, b] });
    if (minus && a > 10 && a < 20 && a - b < 10)
        return mentalPlan({ kind: 'break', values: [a, b] });

    const expression = a + (minus ? ' − ' : ' + ') + b;
    const answer = minus ? a - b : a + b;
    const start = bead(a);
    const before = minus ? start : [...start, ...bead(b, 'gap')];
    const after = minus ? [...bead(answer), ...bead(b, 'gone')] : [...start, ...bead(b, 'gold')];
    const prompt = minus
        ? '有 ' + a + ' 颗，拿走 ' + b + ' 颗，还剩几颗？'
        : '有 ' + a + ' 颗，再添 ' + b + ' 颗，一共几颗？';
    let explanation = minus
        ? '拿走 ' + b + ' 颗，还剩 ' + answer + ' 颗。'
        : '添上 ' + b + ' 颗，一共 ' + answer + ' 颗。';
    if (b === 0) explanation = '一颗也没动，还是 ' + a + ' 颗。';
    else if (!answer) explanation = '全部拿走了，一颗也不剩，用 0 表示。';
    return {
        expression,
        answer,
        steps: [{ prompt, line: expression, answer, before, after, explanation }]
    };
}

function digits(number) {
    return String(number).split('').reverse().map(Number);
}

// 遇到连续的零，先找到能借出 1 的高位，再逐位换成右边的 10。
function borrow(top, place, steps, snapshot) {
    let source = place + 1;
    while (top[source] === 0) source++;
    for (let i = source; i > place; i--) {
        const before = snapshot();
        const value = top[i - 1];
        const reason = i === source ? units[place] + '位不够减。' : '再往右换。';
        top[i]--;
        top[i - 1] += 10;
        steps.push({
            place: i - 1,
            from: i,
            prompt: reason + '从' + units[i] + '位借 1，' + units[i - 1] + '位变成几？',
            line: value + ' + 10',
            answer: top[i - 1],
            before,
            after: snapshot(),
            explanation:
                '1 个' +
                units[i] +
                '换成 10 个' +
                (i === 1 ? '一' : units[i - 1]) +
                '，' +
                units[i - 1] +
                '位变成 ' +
                top[i - 1] +
                '。'
        });
    }
}

function columnPlan({ a, b, minus }) {
    const sign = minus ? '−' : '+';
    const expression = a + ' ' + sign + ' ' + b;
    const answer = minus ? a - b : a + b;
    const upper = digits(a);
    const lower = digits(b);
    const count = Math.max(upper.length, lower.length);
    const top = Array.from({ length: count }, (_, i) => upper[i] ?? 0);
    const result = [];
    const steps = [];
    const snapshot = () => ({ top: [...top], result: [...result] });
    for (let i = 0; i < count; i++) {
        const right = lower[i] ?? 0;
        if (minus && top[i] < right) borrow(top, i, steps, snapshot);

        // 最高位已全部借出时，不给答案补前导零。
        if (i === count - 1 && i > 0 && top[i] === 0 && !right) break;

        const before = snapshot();
        const name = units[i] + '位';
        const carried = !minus && top[i] > (upper[i] ?? 0);
        const left = minus ? top[i] : (upper[i] ?? 0);
        const line = left + ' ' + sign + ' ' + right + (carried ? ' + 1' : '');
        const value = minus ? top[i] - right : top[i] + right;
        let prompt = '看' + name + '，把上下两个数' + (minus ? '相减。' : '相加。');
        if (carried) prompt = '算' + name + '，别忘了加上进来的 1。';
        else if (lower[i] === undefined) prompt = name + '下面空着，可以把它看成 0。';
        result[i] = value % 10;
        let explanation = name + '写 ' + result[i] + '。';
        if (value >= 10) {
            top[i + 1] = (top[i + 1] ?? 0) + 1;
            if (i === count - 1) result[i + 1] = 1;
            explanation =
                '满十啦！' + name + '写 ' + result[i] + '，向' + units[i + 1] + '位进 1。';
        }
        steps.push({
            place: i,
            prompt,
            line,
            answer: value,
            before,
            after: snapshot(),
            explanation
        });
    }

    // 从高位向低位读答案，去掉相减后最高处的零。
    const final = steps.at(-1);
    const written = final.after.result;
    while (written.length > 1 && written.at(-1) === 0) written.pop();
    final.explanation += '读一读，结果是 ' + answer + '。';
    const columns = units
        .slice(0, Math.max(count, result.length))
        .map((unit, i) => ({
            unit,
            place: i,
            upper: upper[i],
            lower: lower[i]
        }))
        .reverse();
    return { expression, answer, steps, columns, sign };
}

export function arithmeticPlan(item) {
    if (item.kind <= 20) return smallPlan(item);
    return columnPlan(item);
}
