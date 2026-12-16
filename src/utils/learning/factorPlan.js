const names = '零一二三四五六七八九';
const units = ['', '十', '二十', '三十', '四十', '五十', '六十', '七十', '八十'];

// 口诀按小数在前读，个位积要加“得”，整十不读末尾的零。
export function chant(a, b) {
    if (!a || !b) return '和零相乘，积是零';
    const product = a * b;
    let tail = units[Math.floor(product / 10)];
    if (product < 10) tail = '得';
    if (product === 10) tail = '一十';
    if (product % 10) tail += names[product % 10];
    return names[Math.min(a, b)] + names[Math.max(a, b)] + tail;
}

export function factorChoices(answer, unit = 1, limit = 1000) {
    if (answer === 0) return [0, unit, 2 * unit];
    if (answer === limit) return [answer - 2 * unit, answer - unit, answer];
    return [answer - unit, answer, answer + unit];
}

export function factorPlan({ groups, size, unit, divide }) {
    const each = size * unit;
    const count = size * groups;
    const total = count * unit;
    const expression = divide ? total + ' ÷ ' + groups : each + ' × ' + groups;
    const answer = divide ? each : total;
    const measure = unit > 1 ? '包' : '个';
    const steps = [];
    const end = divide || !size ? size : groups;
    const split = end > 5 && size > 0;
    const fact = chant(size, groups);
    let prompt = divide
        ? '把 ' + count + ' ' + measure + '平均分到 ' + groups + ' 盘，每盘有几' + measure + '？'
        : '每盘 ' + size + ' ' + measure + '，摆 ' + groups + ' 盘，一共有几' + measure + '？';
    // 把除法改写成缺一个因数的乘法，让孩子用乘法验算。
    let line = divide ? groups + ' × □ = ' + count : size + ' × ' + groups;
    if (!divide && groups > 1 && groups <= 4) line = Array(groups).fill(size).join(' + ');

    if (split) {
        const first = 5 * (divide ? groups : size);
        const start = divide
            ? '先给每盘分 5 ' + measure + '，还剩几' + measure + '？'
            : '先摆 5 盘，每盘 ' + size + ' ' + measure + '，共有几' + measure + '？';
        steps.push({
            prompt: start,
            line: divide ? count + ' − ' + first : size + ' × 5',
            answer: divide ? count - first : first,
            before: 0,
            after: 5,
            unit: 1,
            explanation: divide
                ? '分掉了 ' +
                  first +
                  ' ' +
                  measure +
                  '，还剩 ' +
                  (count - first) +
                  ' ' +
                  measure +
                  '。'
                : '前五盘是 ' + first + ' ' + measure + '。再看看剩下的盘子。'
        });
        if (divide) {
            prompt = '剩下的继续分。分完以后，每盘一共有几' + measure + '？';
        } else {
            prompt =
                '剩下 ' +
                (groups - 5) +
                ' 盘有 ' +
                (count - first) +
                ' ' +
                measure +
                '，合起来呢？';
            line = first + ' + ' + (count - first);
        }
    }

    let explanation = fact + '。';
    if (!size)
        explanation = divide
            ? '没有水果可以分，每一盘都是 0 个。'
            : '每盘 0 个，摆多少盘都是 0 个。';
    else if (divide) explanation += '每盘 ' + size + ' ' + measure + '，共 ' + groups + ' 盘。';
    else explanation += groups + ' 盘合起来有 ' + count + ' ' + measure + '。';
    steps.push({
        prompt,
        line,
        answer: divide ? size : count,
        before: split ? 5 : 0,
        after: end,
        explanation,
        unit: 1
    });
    if (unit > 1) {
        const packages = divide ? size : count;
        steps.push({
            prompt:
                (divide ? '每盘有 ' : '一共有 ') +
                packages +
                ' 包，每包 ' +
                unit +
                ' 个，算算有几个？',
            line: packages + ' × ' + unit,
            answer,
            before: end,
            after: end,
            unit,
            explanation: packages + ' 包，每包 ' + unit + ' 个，就是 ' + answer + ' 个。'
        });
    }
    return { expression, answer, steps };
}
