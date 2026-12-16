// 题库只使用整数、四则符号和成对括号。每一步替换一个运算，保留原式供回看。
function calculate(a, sign, b) {
    if (sign === '+') return a + b;
    if (sign === '−') return a - b;
    if (sign === '×') return a * b;
    if (sign === '÷' && b > 0 && a % b === 0) return a / b;
    throw new Error('混合运算只使用能整除的算式');
}

function nextOperator(tokens) {
    const closing = tokens.indexOf(')');
    const right = closing < 0 ? tokens.length : closing;
    const left = tokens.lastIndexOf('(', right);
    const start = left + 2;
    let index = start;
    for (let i = start; i < right; i += 2) {
        if (['×', '÷'].includes(tokens[i])) {
            index = i;
            break;
        }
    }
    let rule = '同级运算，从左往右算。';
    if (index !== start) rule = '先算乘除，再算加减。';
    if (left >= 0) rule = '先看括号里。' + rule;
    if (
        index === start &&
        ['×', '÷'].includes(tokens[index]) &&
        tokens.slice(index + 1, right).some((token) => ['+', '−'].includes(token))
    )
        rule = (left >= 0 ? '先看括号里。' : '') + '先乘除，再加减。';
    if (right - left === 4) rule = left >= 0 ? '先算括号里的这一步。' : '只剩最后一步啦。';
    return { index, rule };
}

export function mixedSteps(expression) {
    const tokens = expression.match(/\d+|[()+−×÷]/g);
    const steps = [];
    while (tokens.length > 1) {
        const { index, rule } = nextOperator(tokens);
        const part = tokens.slice(index - 1, index + 2);
        const answer = calculate(Number(part[0]), part[1], Number(part[2]));
        const before = [...tokens];
        tokens.splice(index - 1, 3, String(answer));
        if (tokens[index - 2] === '(' && tokens[index] === ')')
            tokens.splice(index - 2, 3, String(answer));
        const line = part.join(' ');
        steps.push({ before, index, rule, line, answer, after: tokens.join(' ') });
    }
    return steps;
}

export function remainderPlan({ total, divisor, context }) {
    const quotient = Math.floor(total / divisor);
    const rest = total % divisor;
    const check = divisor + ' × ' + quotient + ' + ' + rest + ' = ' + total;
    const boat = context === 'boat';
    const steps = [
        {
            label: '商',
            answer: quotient,
            tip: boat
                ? '每条船坐 ' + divisor + ' 人。能坐满几条船？'
                : '每轮分掉 ' + divisor + ' 个。能完整分几轮？',
            reason: divisor + ' × ' + quotient + ' = ' + divisor * quotient + '，再分一轮就不够了。'
        },
        {
            label: '余数',
            answer: rest,
            tip: boat ? '减去坐满船的人数，还剩几人？' : '从总数里减去已经分掉的。还剩几个？',
            reason:
                total +
                ' − ' +
                divisor * quotient +
                ' = ' +
                rest +
                '。余数要比 ' +
                divisor +
                ' 小。'
        }
    ];
    if (boat) {
        steps.push({
            label: '船数',
            answer: quotient + Number(rest > 0),
            tip: '每条船坐 ' + divisor + ' 人。所有人都要过河，至少要几条船？',
            reason: rest ? '剩下 ' + rest + ' 人也要坐船，再加一条。' : '正好坐满，不用再加船。'
        });
    }
    if (context === 'box')
        steps.push({
            label: '满盒',
            answer: quotient,
            tip: '每盒装 ' + divisor + ' 个，只送装满的盒子。能送几盒？',
            reason: '不够装满一盒的部分留下，只数装满的盒子。'
        });
    return { quotient, rest, check, steps };
}

export function quizOptions(value) {
    if (value === 0) return [0, 1, 2];
    return [value - 1, value, value + 1];
}
