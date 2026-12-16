import { arrows, number, problem, multiple, clockTask, orderTask, positions } from './question.js';
import { flags } from './earlyYears.js';

export function angles(level, n) {
    const degrees = (1 + (n % 5) + level * 5) * 10;
    const times = Math.floor(n / 5);
    const target = degrees + times * 10;
    const question = times ? '再张开' + times * 10 + '°，变成几度？' : '从右边0开始读，是几度？';
    return number(
        ['angle', degrees, times * 10],
        question,
        target,
        '原来' + degrees + '°，再加' + times * 10 + '°。',
        '从右边开始，一小格是10度。',
        10
    );
}

function mixed(level, n) {
    const a = n + 3;
    const b = (n % 5) + 2;
    const c = (n % 4) + 2;
    const expressions = [
        a + '+' + b + '×' + c,
        '(' + a + '+' + b + ')×' + c,
        b * c + '÷' + b + '+' + a + '×2'
    ];
    return orderTask(expressions[level], '最后的结果是多少？');
}

export function place(value, index) {
    const digits = String(value);
    const names = ['个', '十', '百', '千', '万', '十万', '百万', '千万', '亿'];
    const digit = Number(digits[digits.length - index - 1]);
    return number(
        ['place', digits],
        names[index] + '位上的数字表示多少？',
        digit * 10 ** index,
        names[index] + '位上是' + digit + '，表示' + digit + '个' + names[index] + '。',
        '先从右往左数到指定数位。',
        10 ** index
    );
}

export const secondGrade = {
    认识乘法(level, n) {
        const [a, b] = positions(n);
        return multiple(a + 1, b + 1, level);
    },

    口诀搭桥(level, n) {
        const a = (n % 5) + 2;
        const b = Math.floor(n / 5) + 3 + level;
        const v = ['groups', a, b];
        const product = a * b;
        if (!level)
            return number(
                v,
                a + ' × ' + b + ' 等于几？',
                product,
                b + '个' + a + '，共' + product + '。',
                '数数每一盘有多少。'
            );
        if (level === 1)
            return number(
                v,
                '? × ' + b + ' = ' + product + '，填几？',
                a,
                a + ' × ' + b + ' = ' + product,
                '想哪一句乘法口诀有这个积。'
            );
        return number(
            v,
            '再添一盘，' + a + ' × ' + (b + 1) + ' 呢？',
            product + a,
            product + ' + ' + a + ' = ' + (product + a),
            '先算原来的盘数，再加一盘。'
        );
    },

    平均分(level, n) {
        const [a, b] = positions(n);
        const groups = b + 2;
        const each = a + level;
        const total = each * groups;
        return number(
            ['groups', each, groups],
            [
                total + '颗平分给' + groups + '人，每人几颗？',
                total + '颗每人分' + each + '颗，够几人？',
                total + '颗平分给' + groups + '人，每人再拿2颗，有几颗？'
            ][level],
            [each, groups, each + 2][level],
            each + ' × ' + groups + ' = ' + total + '。' + (level === 2 ? '每份再加2。' : ''),
            '看清要找的是几组，还是每组多少。'
        );
    },

    有余数(level, n) {
        const divisor = 3 + (n % 5);
        const groups = 1 + Math.floor(n / 5) + level;
        const rest = 1 + (n % (divisor - 1));
        const total = groups * divisor + rest;
        const question = [
            total + '颗每' + divisor + '颗一袋，剩几颗？',
            total + '颗每盒装' + divisor + '颗，装满几盒？',
            total + '人每车坐' + divisor + '人，至少几辆车？'
        ][level];
        return number(
            ['groups', divisor, groups, rest, level === 2 ? '人' : '颗'],
            question,
            [rest, groups, groups + 1][level],
            total +
                ' ÷ ' +
                divisor +
                ' = ' +
                groups +
                '余' +
                rest +
                '。' +
                (level === 2 ? '还需一辆车。' : ''),
            '先数完整的组，最后不够一组的就是余数。'
        );
    },

    混合运算: mixed,
    万以内的数(level, n) {
        return place(1234 + 317 * n, level + 1);
    },

    长度换算(level, n) {
        const a = n + 2;
        if (!level)
            return number(
                a + '厘米',
                '换成多少毫米？',
                a * 10,
                a + '个10毫米。',
                '1厘米有10毫米。',
                10
            );
        if (level === 1)
            return number(
                a + '米' + (n + 5) + '厘米',
                '一共有多少厘米？',
                a * 100 + n + 5,
                '先换成' + a * 100 + '厘米，再加' + (n + 5) + '。',
                '1米有100厘米。',
                10
            );
        return number(
            a + '米长的绳子',
            '剪掉35厘米还剩几厘米？',
            a * 100 - 35,
            a * 100 + '厘米减35厘米。',
            '先换单位，再相减。',
            10
        );
    },

    重量小秤(level, n) {
        const grams = 50 * (n + 1);
        const kilos = 1 + level * 2;
        const end = kilos * 1000 + [grams, -grams, -2 * grams][level];
        return number(
            kilos + '千克面粉',
            [
                '又买' + grams + '克，共几克？',
                '用了' + grams + '克，剩几克？',
                '做两盘各用' + grams + '克，剩几克？'
            ][level],
            end,
            '原来' + kilos * 1000 + '克，' + ['加', '减', '减两份'][level] + grams + '克。',
            '1千克就是1000克。',
            50
        );
    },

    时间旅行(level, n) {
        return clockTask((n % 10) + 1, n < 10 ? 15 : 45, [0, 20, 50][level]);
    },

    角的家族(level, n) {
        if (level === 2) {
            const start = 10 + n * 4;
            return number(
                ['angle', start, 90 - start],
                start + '°还差几度变直角？',
                90 - start,
                '90度减去' + start + '度。',
                '直角是90度。'
            );
        }
        const degree = 10 * (1 + (n % 10)) + 5 * Math.floor(n / 10) + level * 60;
        let kind = '锐角';
        if (degree === 90) kind = '直角';
        if (degree > 90) kind = '钝角';
        if (level === 1)
            return number(
                ['angle', degree, 180 - degree],
                degree + '°再张开多少度是平角？',
                180 - degree,
                '180°减去' + degree + '°。',
                '平角是180度。',
                5
            );
        const others = ['锐角', '直角', '钝角'].filter((item) => item !== kind);
        return problem(
            ['angle', degree],
            degree + '°是什么角？',
            kind,
            degree + '°' + { 锐角: '小于', 钝角: '大于', 直角: '等于' }[kind] + '90°。',
            others,
            '与90度的直角比一比。'
        );
    },

    图形变身(level, n) {
        const [a, b] = positions(n);
        const right = a <= 3;
        const step = level === 2 ? 2 : 1;
        const x = a + (right ? step : -step);
        const y = b + 1;
        const question =
            (right ? '右' : '左') +
            '移' +
            step +
            '格' +
            (level ? '再往上1格' : '') +
            '，在第几' +
            (level === 1 ? '行' : '列') +
            '？';
        return number(
            ['point', a, b, x, level ? y : b],
            question,
            level === 1 ? y : x,
            '到第' + x + '列第' + (level ? y : b) + '行。',
            '左右改变列，上下改变行。'
        );
    },

    方向指路: (level, n) => arrows(n, level),
    投票统计(level, n) {
        const [a, b] = positions(n);
        const c = 6 + (n % 3);
        const visual = ['bars', a, b, c];
        if (!level)
            return number(
                visual,
                '第一组再得几票能追平第三组？',
                c - a,
                c + ' 减 ' + a + '，就是票数差。',
                '看最右边和最左边的两根柱子。'
            );
        if (level === 1)
            return number(
                visual,
                '第一、二组合起来，与第三组相差几票？',
                Math.abs(a + b - c),
                '前两组共' + (a + b) + '票，第三组' + c + '票。',
                '先把前两组的票数加在一起。'
            );
        const total = a + b + c;
        const half = Math.floor(total / 2);
        return number(
            visual,
            '超过总票数的一半，最少要几票？',
            half + 1,
            '共有' + total + '票，' + half + '票还没有过半。',
            '把票平均分两堆，再比其中较小的一堆多一票。'
        );
    },

    搭配早餐(level, n) {
        const [a, b] = positions(n);
        const drinks = b + 1;
        const count = a * drinks;
        const extra = level === 1 ? 2 : 3;
        const visual = a + '种面包　' + drinks + '种奶';
        if (!level)
            return number(
                visual,
                '各挑一种，有几种搭配？',
                count,
                a + ' × ' + drinks + ' = ' + count,
                '固定一种面包，把牛奶轮流配一遍。'
            );
        return number(
            visual,
            '再从' + extra + '种水果挑一种，共几种搭配？',
            count * extra,
            '面包和奶有' + count + '种配法，再乘' + extra + '。',
            '先选面包和牛奶，再选水果。'
        );
    },

    周期彩旗: flags,
    两步购物(level, n) {
        const price = (n % 5) + 3;
        const copies = 2 + Math.floor(n / 5);
        const cost = price * copies;
        const paid = 50;
        const context = '买' + copies + '本　每本' + price + '元';
        if (!level)
            return number(
                context,
                '共需几元？',
                cost,
                copies + ' × ' + price + ' = ' + cost,
                '单价乘数量。'
            );
        if (level === 1)
            return number(
                context,
                '付50元，找回几元？',
                paid - cost,
                '先花' + cost + '元，再用50去减。',
                '先算总价，再算找零。'
            );
        return number(
            '买' + copies + '本　找回' + (paid - cost) + '元',
            '付了50元，每本多少钱？',
            price,
            '花了' + cost + '元，除以' + copies + '。',
            '用付款减去找零，再平均分。'
        );
    }
};
