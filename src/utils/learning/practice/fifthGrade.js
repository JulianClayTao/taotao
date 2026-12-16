import { gcd, number, problem, positions, fractionTask } from './question.js';

function commonDenominator(n) {
    const a = (n % 5) + 2;
    const b = Math.floor(n / 5) + 3;
    return [a, b, (a * b) / gcd(a, b)];
}

function firstFactor(value) {
    for (let d = 2; d * d <= value; d++) {
        if (value % d === 0) return d;
    }
    return value;
}

const candidates = Array.from({ length: 70 }, (_, i) => i + 2);
const primes = candidates.filter((n) => firstFactor(n) === n);
const composites = candidates.filter((n) => firstFactor(n) !== n);

export const fifthGrade = {
    小数乘法(level, n) {
        const a = 12 + 3 * n;
        const b = 2 + (n % 6);
        const scale = [1, 10, 100][level];
        return number(
            a / 10 + ' × ' + b / scale,
            '积是多少？',
            (a * b) / (scale * 10),
            '先算得' + a * b + '，再从右数' + (level + 1) + '位点小数点。',
            '两个因数的小数位数相加。',
            0.01
        );
    },

    小数除法(level, n) {
        const q = 13 + n * 2;
        const d = 2 + (n % 8);
        const scale = 10 ** level;
        return number(
            (q * d) / (scale * 10) + ' ÷ ' + d / scale,
            '每份是多少？',
            q / 10,
            '同时扩大' + scale * 10 + '倍，算' + q * d + ' ÷ ' + 10 * d + '。',
            '把除数变成整数，别忘了被除数也要变。',
            0.1
        );
    },

    数对探险(level, n) {
        const [a, b] = positions(n);
        const dx = a > 3 ? -1 : 1;
        const x = a + (level ? dx : 0);
        const y = b + (level === 2 ? 1 : 0);
        const shift = dx > 0 ? '右移1格' : '左移1格';
        const question = ['星星的数对是？', shift + '后，数对是？', shift + '再上移1格，数对是？'][
            level
        ];
        const pair = (col, row) => '(' + col + ',' + row + ')';
        return problem(
            ['point', a, b, x, y],
            question,
            pair(x, y),
            '第' + x + '列，第' + y + '行。',
            [pair(x === 5 ? 4 : x + 1, y), pair(x, y === 5 ? 4 : y + 1)],
            '先读列再读行。右移加列，上移加行。'
        );
    },

    字母和方程(level, n) {
        const a = level ? 2 + (n % 3) : 1;
        const b = [n + 2, 0, n + 8][level];
        const solution = n + 3;
        const c = a * solution + b;
        return number(
            ['balance', a, b, c],
            '每盒有几颗？求 x。',
            solution,
            (b ? '两边都减' + b + '。' : '') +
                (a > 1 ? '再除以' + a + '。' : '') +
                'x = ' +
                solution,
            '保持两边平衡。先去掉散糖，再平均分。'
        );
    },

    因数倍数(level, n) {
        const [a, b, multiple] = commonDenominator(n);
        if (!level)
            return number(
                (n + 3) * a + '颗珠子　每串' + a + '颗',
                '正好能串几串？',
                n + 3,
                '每串个数乘串数等于总数。',
                '试试总数除以每串数量。'
            );
        if (level === 1)
            return number(
                '红珠' + a * (n + 2) + '颗　蓝珠' + b * (n + 2) + '颗',
                '全部用完且配色相同，最多几串？',
                gcd(a, b) * (n + 2),
                '最多串数是两种数量的最大公因数。',
                '串数必须能同时整除两种数量。'
            );
        return number(
            '甲每' + a + '天来　乙每' + b + '天来',
            '今天同来，至少几天后再同来？',
            multiple,
            '找' + a + '和' + b + '的最小公倍数。',
            '分别写出两个间隔的正倍数。'
        );
    },

    质数与合数(level, n) {
        if (level === 2) {
            const a = n + 2;
            let count = 0;
            for (let k = 1; k <= a; k++) if (a % k === 0) count++;
            return number(
                '数字 ' + a,
                '包括1和本身，一共有几个正因数？',
                count,
                a + '的正因数共有' + count + '个。',
                '从1开始逐个试除，余数为0就记下。'
            );
        }
        const answer = level ? composites[n + 15] : primes[n];
        const others = level ? primes : composites;
        const index = (n * 7 + 1) % others.length;
        const alternatives = [others[index], others[(index + 9) % others.length]];
        const factor = firstFactor(answer);
        const numbers = [answer, ...alternatives].sort((a, b) => a - b);
        return problem(
            numbers.join('、'),
            level ? '下面哪个是合数？' : '下面哪个是质数？',
            answer,
            level
                ? answer + ' = ' + factor + ' × ' + answer / factor + '，还有其他因数。'
                : answer + '只有1和本身两个正因数。',
            alternatives,
            '逐个试除，大于3且能被2或3整除的数一定是合数。'
        );
    },

    分数与约分(level, n) {
        const [p, q] = positions(n);
        const denominator = p + q + 1;
        const factor = [2, 7, 11][level];
        return fractionTask(
            p * factor + '⁄' + denominator * factor,
            '约成最简分数是多少？',
            p,
            denominator,
            '分子分母同除以' + gcd(p * factor, denominator * factor) + '。',
            '找出分子和分母的最大公因数。'
        );
    },

    通分比较(level, n) {
        const b = 3 + (n % 5);
        const d = 5 + Math.floor(n / 5);
        const a = level === 2 ? b - 1 : 1;
        const c = level === 1 ? 2 : 1;
        const common = (b * d) / gcd(b, d);
        const left = a * (common / b);
        const right = c * (common / d);
        const visual = ['compare', a, b, c, d, common];
        const reason = '通分后，分别是' + left + '份和' + right + '份。';
        if (level === 2)
            return fractionTask(
                visual,
                '上下两条涂色部分相差多少？',
                left - right,
                common,
                reason,
                '先切成一样的小份，再减去相同的部分。'
            );
        const keys = ['上面', '下面', '一样大'];
        const answer = Math.sign(left - right);
        const correct = keys[[1, -1, 0].indexOf(answer)];
        return problem(
            visual,
            '哪里涂色所占的比例更大？',
            correct,
            reason,
            keys.filter((text) => text !== correct),
            '两条一样长的纸带，比较涂色长度。'
        );
    },

    分数加减(level, n) {
        const [a, b, common] = commonDenominator(n);
        const x = (n % 5) + 1;
        if (!level)
            return fractionTask(
                x + '⁄' + (x + b) + ' + 1⁄' + (x + b),
                '相加后，最简结果是多少？',
                x + 1,
                x + b,
                '分母不变，分子变成' + (x + 1) + '，再约分。',
                '同分母只把分子相加。'
            );
        const sum = common / a + common / b;
        if (level === 1)
            return fractionTask(
                '1⁄' + a + ' + 1⁄' + b,
                '和是多少？',
                sum,
                common,
                '通分后分母是' + common + '，分子相加是' + sum + '。',
                '先求最小公倍数。'
            );
        return fractionTask(
            '1 − 1⁄' + a + ' − 1⁄' + b,
            '还剩几分之几？',
            common - sum,
            common,
            common + '份减去' + sum + '份，再约分。',
            '把1写成分子分母一样的分数。'
        );
    },

    平行四边形(level, n) {
        const a = 6 + n;
        const h = 3 + (n % 5);
        if (!level)
            return number(
                ['quad', 'parallel'],
                '底' + a + '高' + h + '，面积是多少？',
                a * h,
                a + ' × ' + h + ' = ' + a * h,
                '沿高剪开，能移成长方形。'
            );
        if (level === 1)
            return number(
                ['quad', 'parallel'],
                '面积' + a * h + '、高' + h + '，底多长？',
                a,
                a * h + ' ÷ ' + h + ' = ' + a,
                '面积除以高。'
            );
        return number(
            ['quad', 'parallel'],
            '底' + a + '、高' + h + '，底加2，面积增加几？',
            2 * h,
            '多出一条底2高' + h + '的带子。',
            '只看底增加的部分。'
        );
    },

    三角形与梯形(level, n) {
        const w = n + 5;
        const h = 2 * (2 + (n % 4));
        const area = ((w + 4) * h) / 2;
        if (!level)
            return number(
                ['quad', 'tri'],
                '底' + w + '高' + h + '，面积是多少？',
                (w * h) / 2,
                '底乘高是' + w * h + '，再除以2。',
                '两个一样的三角形能拼成平行四边形。'
            );
        if (level === 1)
            return number(
                ['quad', 'trap'],
                '上底4，下底' + w + '，高' + h + '，面积呢？',
                area,
                '两底和' + (w + 4) + '乘高后除以2。',
                '先把上下底相加。'
            );
        return number(
            ['quad', 'trap'],
            '两底长4和' + w + '，面积' + area + '，高多少？',
            h,
            '面积乘2得' + area * 2 + '，除以两底之和。',
            '想想两块相同梯形能拼成什么。'
        );
    },

    长方体表面积(level, n) {
        const w = n + 3;
        const h = 2 + (n % 4);
        const area = w * 5;
        const sides = (w + 5) * 2 * h;
        const count = [2, 1, 0][level];
        const question = ['六个面总面积多少？', '无盖盒子表面积多少？', '只包四个侧面要多大面积？'][
            level
        ];
        return number(
            '长' + w + ' 宽5 高' + h,
            question,
            sides + count * area,
            '四周' + sides + '，还要加' + count + '个面积为' + area + '的底面。',
            '先求四个侧面，再看需要几个底。'
        );
    },

    体积与容积(level, n) {
        const w = 3 + n;
        const h = 2 + (n % 3);
        const v = w * h * 4;
        if (!level)
            return number(
                '内长' + w + ' 宽4 高' + h + '分米',
                '盛满水有几升？',
                v,
                '底面积' + w * 4 + '乘高' + h + '。',
                '1立方分米等于1升。'
            );
        if (level === 1)
            return number(
                '底面积' + w * 4 + '平方分米',
                '水升高' + h + '分米，增加几升？',
                v,
                '底面积乘升高的高度。',
                '只看增加的这层水。'
            );
        return number(
            '内长' + w + ' 宽4分米　水' + v + '升',
            '水深几分米？',
            h,
            '体积除以底面积' + w * 4 + '。',
            '先求底面积，1升等于1立方分米。'
        );
    },

    可能性口袋(level, n) {
        const a = 1 + (n % 4);
        const b = Math.floor(n / 4);
        const visual = ['balls', a, b];
        if (!level) {
            const choices = ['红球', '蓝球', '机会相同'];
            const answer = choices[[1, -1, 0].indexOf(Math.sign(a - b))];
            return problem(
                visual,
                '任摸一颗，哪种更可能？',
                answer,
                '红球' + a + '颗，蓝球' + b + '颗。',
                choices.filter((item) => item !== answer),
                '每颗球被摸到的机会一样。'
            );
        }
        if (level === 1)
            return number(
                visual,
                '只添较少的一种，最少添几颗机会一样？',
                Math.abs(a - b),
                '两种相差' + Math.abs(a - b) + '颗。',
                '一样多时就不用添。'
            );
        return number(
            visual,
            '再加2颗红球，不放回地摸几颗一定有红球？',
            b + 1,
            '最坏先把' + b + '颗蓝球全摸出，再摸1颗。',
            '摸出后不放回，先想最坏情况。'
        );
    },

    折线看趋势(level, n) {
        const [a, b] = positions(n);
        const c = (n % 5) + 2;
        const d = 8 - b;
        const visual = ['line', a, b, c, d];
        if (!level)
            return number(
                visual,
                '前两天共几颗星？',
                a + b,
                '第1天' + a + '颗，第2天' + b + '颗。',
                '看点上方的数字。'
            );
        if (level === 1)
            return number(
                visual,
                '最高和最低相差几颗星？',
                Math.max(a, b, c, d) - Math.min(a, b, c, d),
                '最高' + Math.max(a, b, c, d) + '，最低' + Math.min(a, b, c, d) + '。',
                '先找最高点和最低点。'
            );
        return number(
            visual,
            '四天一共有几颗星？',
            a + b + c + d,
            a + ' + ' + b + ' + ' + c + ' + ' + d,
            '把四个点的数值加起来。'
        );
    },

    植树规划(level, n) {
        const count = n + 5;
        const step = 3 + (n % 6);
        const amount = [count + 1, count - 1, count][level];
        return number(
            '长' + count * step + '米　每隔' + step + '米',
            ['直路两端都种，共几棵？', '直路两端不种，共几棵？', '围成一圈，共几棵？'][level],
            amount,
            '共' + count + '个间隔，' + ['再加1。', '再减1。', '首尾重合。'][level],
            '先求间隔数，再看两个端点。'
        );
    }
};
