import { number, problem, positions } from './question.js';

const names = { o: '圆', s: '正方形', t: '三角形' };
const shapes = Object.keys(names);
const days = ['周一', '周二', '周三', '周四', '周五', '周六', '周日'];

function row(n) {
    const [a, b] = positions(n);
    return ['fruit', a, b];
}

function pattern(n) {
    const base = shapes[n % 3];
    const next = shapes[(n + 1 + (Math.floor(n / 3) % 2)) % 3];
    const last = shapes.find((char) => char !== base && char !== next);
    const codes = [base + next + last, base + base + next, base + next + base, base + next + next];
    return codes[Math.floor(n / 6)];
}

function shapesTask(line, question, char, reason) {
    const answer = names[char];
    return problem(
        ['shape', line],
        question,
        answer,
        reason,
        Object.values(names).filter((name) => name !== answer),
        '从左往右指一指，先找到起点。'
    );
}

export const earlyYears = {
    果园点数(level, n) {
        const [, a, b] = row(n);
        const total = a + b;
        if (!level)
            return number(
                row(n),
                '两个盘子一共几颗？',
                total,
                '上排' + a + '颗，下排' + b + '颗。',
                '点过的水果有编号，每颗只数一次。'
            );
        if (level === 1)
            return number(
                row(n),
                '小松鼠又送来1颗，现在几颗？',
                total + 1,
                total + '再添1颗是' + (total + 1),
                '先点数两排，再向前数一步。'
            );
        return number(
            row(n),
            '两排各吃掉1颗，还剩几颗？',
            total - 2,
            total + '减去2颗，还剩' + (total - 2) + '颗。',
            '两排各吃掉1颗，一共吃掉2颗。'
        );
    },

    认识零(level, n) {
        const [a, b] = positions(n);
        if (!level) {
            const empty = n % 3;
            const fruits = [a, b];
            fruits.splice(empty, 0, 0);
            return problem(
                ['fruit', ...fruits],
                '从上往下，第几排有0颗？',
                empty + 1,
                '一个水果也没有的盘子里有0颗。',
                [1, 2, 3].filter((i) => i !== empty + 1),
                '从第一排开始，找空空的盘子。'
            );
        }
        if (level === 1)
            return number(
                ['fruit', a, 0],
                '下面空盘放进' + b + '颗，合计几颗？',
                a + b,
                '0加' + b + '是' + b + '，再加上面' + a + '颗。',
                '空盘从0开始数。'
            );
        return number(
            row(n),
            '清空上盘，再从下盘拿走1颗，剩几颗？',
            b - 1,
            '上盘变成0，下盘' + b + '减1。',
            '清空后，上面一颗也没有。'
        );
    },

    比一比(level, n) {
        const [, a, b] = row(n);
        const diff = Math.abs(a - b);
        if (!level)
            return number(
                row(n),
                '两排相差几颗？',
                diff,
                '一一配对，单出来' + diff + '颗。',
                '上下两颗配一对。'
            );
        if (level === 1)
            return number(
                row(n),
                '下排多放2颗，两排相差几颗？',
                Math.abs(a - b - 2),
                '上面' + a + '颗，下面变成' + (b + 2) + '颗。',
                '先给下排加2，再找多出的。'
            );
        return number(
            row(n),
            '两排都凑到5颗，一共还缺几颗？',
            10 - a - b,
            '两排需要10颗，已经有' + (a + b) + '颗。',
            '分别数出每排缺几颗，再合起来。'
        );
    },

    数字小火车(level, n) {
        const step = level === 2 ? 2 : 1;
        const start = n % 10;
        const reverse = n >= 10;
        const values = Array.from({ length: 4 }, (_, i) => start + (reverse ? 3 - i : i) * step);
        const hole = [3, 1, 2][level];
        const answer = values[hole];
        values[hole] = '?';
        return number(
            values.join(' → '),
            '问号里藏着几？',
            answer,
            '每次' + (reverse ? '少' : '多') + step + '，填' + answer + '。',
            '先看车厢号码是越来越大，还是越来越小。'
        );
    },

    排队找位置(level, n) {
        const pos = n % 5;
        const line = Array.from({ length: 5 }, (_, i) => shapes[(i + Math.floor(n / 5)) % 3]);
        line[(pos + 1) % 5] = shapes[Math.floor(n / 5) % 3];
        if (n >= 15) line[(pos + 2) % 5] = shapes[(pos + 1) % 3];
        line[pos] = '?';
        const side = level === 1 ? '右' : '左';
        const answer = side === '右' ? 5 - pos : pos + 1;
        if (level === 2)
            return number(
                line.join(' ').replaceAll('o', '●').replaceAll('s', '■').replaceAll('t', '▲'),
                '从左数，问号后面还有几个？',
                4 - pos,
                '共5位，问号在第' + (pos + 1) + '位。',
                '从问号右边开始数。'
            );
        return number(
            ['shape', line.join('')],
            '从' + side + '数，问号排第几？',
            answer,
            '从' + side + '边开始，数到第' + answer + '位。',
            '最边上的一个也要数。'
        );
    },

    形状侦探(level, n) {
        const line = pattern(n);
        const count = [...line].reduce((sum, ch) => sum + { o: 0, s: 4, t: 3 }[ch], 0);
        if (!level)
            return number(
                ['shape', line],
                '有几个图形带角？',
                [...line].filter((ch) => ch !== 'o').length,
                '三角形和正方形都有角，圆没有角。',
                '找一找尖尖的地方。'
            );
        if (level === 1)
            return number(
                ['shape', line],
                '一共有几个角？',
                count,
                '方形有4个，三角形有3个，合计' + count + '个。',
                '逐个图形数角。'
            );
        return number(
            ['shape', line],
            '再添一个三角形，共几个角？',
            count + 3,
            '原有' + count + '个，加3个。',
            '先数已有的，再加3。'
        );
    },

    左右邻居(level, n) {
        const line = pattern(n) + pattern((n + 2) % 20);
        const target = [1, 3, 4][level];
        const question = [
            '最左边的右邻居是谁？',
            '从右第2个的左边是谁？',
            '从左第3个往右跳两次，到哪？'
        ][level];
        return shapesTask(
            line,
            question,
            line[target],
            '从左数，第' + (target + 1) + '个是' + names[line[target]] + '。'
        );
    },

    搭积木(level, n) {
        const [a, b] = positions(n);
        const v = ['bars', a, b, 2 + (n % 5)];
        if (!level)
            return number(
                v,
                '左塔和中塔一共几层？',
                a + b,
                '把' + a + '层和' + b + '层放在一起。',
                '看每座塔顶的数字。'
            );
        if (level === 1)
            return number(
                v,
                '中塔再搭1层，比左塔高或低几层？',
                Math.abs(b + 1 - a),
                '中塔变成' + (b + 1) + '层，再与' + a + '层比较。',
                '一样高就相差0层。'
            );
        return number(
            v,
            '三座塔拆掉各一层，一共还剩几层？',
            a + b + v[3] - 3,
            '原来共' + (a + b + v[3]) + '层，减去3层。',
            '三座塔各拆一层，一共拆掉3层。'
        );
    },

    找规律(level, n) {
        const unit = pattern(n);
        const hole = [5, 4, 2][level];
        const sequence = [...unit, ...unit];
        const answer = sequence[hole];
        sequence[hole] = '?';
        return shapesTask(
            sequence.join(''),
            '三个一组，问号处摆什么？',
            answer,
            '两组的第' + ((hole % 3) + 1) + '个都是' + names[answer] + '。'
        );
    },

    玩具分类(level, n) {
        const char = shapes[level];
        const line = pattern(n) + pattern((n + 1) % 20);
        const count = [...line].filter((item) => item === char).length;
        const question = ['有几个圆？', '去掉方形还剩几个？', '再加两个三角形，三角形有几个？'][
            level
        ];
        return number(
            ['shape', line],
            question,
            [count, 6 - count, count + 2][level],
            '原来有' +
                count +
                '个' +
                names[char] +
                '。' +
                ['', '从6个里减掉它们。', '再数两下。'][level],
            '先只找' + names[char] + '。'
        );
    },

    分成两份(level, n) {
        const [a, b] = positions(n);
        if (!level)
            return number(
                row(n),
                '合起来是' + (a + b) + '颗，上面占了几颗？',
                a,
                '下面有' + b + '颗，剩下' + a + '颗在上面。',
                '先看第一排。'
            );
        if (level === 1)
            return number(
                a + b + ' → ' + a + ' 和 ?',
                '另一份是几？',
                b,
                a + b + ' − ' + a + ' = ' + b,
                '知道总数和一份，用减法。'
            );
        return number(
            a + b + 1 + ' → ? 和 ' + b,
            '另一份再拿走1个，剩几个？',
            a,
            '先分出' + (a + 1) + '个，再拿走1个。',
            '先求出问号，再减1。'
        );
    },

    一起野餐(level, n) {
        const [, a, b] = row(n);
        const extra = [0, 2, 3][level];
        const question = [
            '把两盘放在一起，共几颗？',
            '再带2颗去野餐，共几颗？',
            '再带1颗苹果、2颗梨，共几颗？'
        ][level];
        return number(
            row(n),
            question,
            a + b + extra,
            '已有' + (a + b) + '颗' + (extra ? '，再加' + extra + '颗。' : '。'),
            '先把两盘的水果合起来。'
        );
    },

    小兔送礼(level, n) {
        const [a, b] = positions(n);
        const total = a + b;

        const question = [
            '送走1颗，还剩几颗？',
            '送走下排，再收到1颗，有几颗？',
            '要只留1颗，得送几颗？'
        ][level];
        const result = level === 1 ? a + 1 : total - 1;
        return number(
            row(n),
            question,
            result,
            level === 1 ? '上面' + a + '颗，再添1颗。' : total + ' − 1 = ' + result,
            '先数一共几颗，再想哪一部分要拿走。'
        );
    },

    小熊分果(level, n) {
        const [a, b] = positions(n);
        const group = b + 1;
        const total = a * group;
        const question = [
            '平分给' + group + '只熊，每只几颗？',
            '每只熊分' + a + '颗，够几只熊？',
            '平分给' + group + '只熊，每只吃1颗还剩几颗？'
        ][level];
        return number(
            ['groups', a, group],
            question,
            [a, group, a - 1][level],
            total + '颗，每组' + a + '颗，正好' + group + '组。' + (level === 2 ? '再减1。' : ''),
            '把每只熊的那一份圈成一组。'
        );
    },

    时间顺序(level, n) {
        const day = n % 7;
        const offset = 1 + Math.floor(n / 7);
        const change = [offset, -offset, offset + 3][level];
        const answer = (day + change + 7) % 7;
        return problem(
            '今天是' + days[day],
            Math.abs(change) + '天' + (change > 0 ? '后' : '前') + '是周几？',
            days[answer],
            '从' +
                days[day] +
                '开始，' +
                (change > 0 ? '往后' : '往前') +
                '数' +
                Math.abs(change) +
                '天。',
            [days[(answer + 6) % 7], days[(answer + 1) % 7]],
            '一周七天，周日的下一天是周一。'
        );
    },

    十格小屋(level, n) {
        const [a, b] = positions(n);
        const lit = a + b;
        const question = [
            '再亮' + b + '格，一共亮几格？',
            '再亮' + b + '格，还空几格？',
            '点亮' + b + '格再关掉1格，还空几格？'
        ][level];
        const result = [lit, 10 - lit, 11 - lit][level];
        return number(
            ['parts', a, 10],
            question,
            result,
            '先亮到' + lit + '格。' + ['', '10减去亮格就是空格。', '关1格，空格再加1。'][level],
            '十格全亮是10。可以在格子上打勾。'
        );
    }
};

export function flags(level, n) {
    const line = pattern(n);
    const number = 4 + (n % 4) + level * 6;
    const index = (number - 1) % 3;
    return shapesTask(
        line + line,
        '每3面重复，第' + number + '面是什么？',
        line[index],
        '第' + number + '面对应每组的第' + (index + 1) + '面。'
    );
}
