import { arrows, number, problem, product, addStory, positions, clockLabel } from './question.js';

function elapsed(level, n) {
    const hour = (n % 10) + 1;
    const minutes = n < 10 ? 20 : 45;
    const duration = [15, 50, 105][level] + n;
    const start = hour * 60 + minutes;

    const end = start + duration;
    if (!level)
        return number(
            ['clock', hour, minutes, duration],
            '到' + clockLabel(end) + '还要几分钟？',
            duration,
            '从' + clockLabel(start) + '开始走' + duration + '分钟。',
            '分针走一大格是5分钟。'
        );
    return number(
        clockLabel(start) + ' 至 ' + clockLabel(end),
        '向前走，不超过3小时，经过几分钟？',
        duration,
        '先走到整点用' + (60 - minutes) + '分，再走' + (duration - 60 + minutes) + '分。',
        '遇到整点，分成两段来算。'
    );
}

function area(level, n, perimeter = false) {
    const [a, b] = positions(n);
    const w = a + 1;
    const h = b + 1;
    const visual = ['garden', w, h, perimeter ? 'edge' : 'cover'];
    if (perimeter) {
        const gap = [0, 1, w][level];
        return number(
            visual,
            [
                '一格边长1米，四周长几米？',
                '一格边长1米，留1米的门，围几米？',
                '一格边长1米，顶边靠墙，另三边长几米？'
            ][level],
            2 * (w + h) - gap,
            '四周共' + 2 * (w + h) + '米。' + (gap ? '再减去' + gap + '米。' : ''),
            '走一圈，有两条横边和两条竖边。'
        );
    }
    const tile = [1, 2, 3][level];
    return number(
        visual,
        '一格边长' + tile + '米，面积几平方米？',
        w * h * tile * tile,
        '共' + w * h + '格，每格' + tile * tile + '平方米。',
        '先数方格，再算一格的面积。'
    );
}

function division(level, n) {
    const d = (n % 6) + 3;
    const q = n + 12 + level * 30;
    const total = d * q;
    if (level === 2)
        return number(
            total + ' ÷ ' + d + ' + 8',
            '商再加8得几？',
            q + 8,
            total + ' ÷ ' + d + ' = ' + q + '，再加8。',
            '先做除法再做加法。'
        );
    return number(
        total + ' ÷ ' + d,
        '每份分到几颗？',
        q,
        d + ' × ' + q + ' = ' + total,
        '从最高位开始，先估一估商是几位数。'
    );
}

export const thirdGrade = {
    笔算加减(level, n) {
        const a = 231 + 14 * n;
        const b = 143 + 7 * n;
        if (level === 2)
            return number(
                '1000 − ' + a + ' − ' + b,
                '两次购物还剩多少钱？',
                1000 - a - b,
                '先合计' + (a + b) + '元，再用1000减。',
                '连续减去两个数，可以减去它们的和。'
            );
        return addStory(a, b, level ? '−' : '+');
    },

    多位乘一位: (level, n) => product(104 + n * 7 + level * 200, 2 + (n % 7), level),
    除数一位: division,
    两位乘两位: (level, n) => product(12 + n + level * 11, 11 + (n % 9) + 10 * level, level),
    倍的世界(level, n) {
        const [a, b] = positions(n);
        const many = (a + 1) * (b + 1);
        if (!level)
            return number(
                ['groups', a + 1, b + 1],
                many + '是' + (a + 1) + '的几倍？',
                b + 1,
                many + ' ÷ ' + (a + 1) + ' = ' + (b + 1),
                '数一数有几组。'
            );
        const small = a + 3;
        const large = small * (b + 2);
        if (level === 1)
            return number(
                '小船' + small + '人　大船是' + (b + 2) + '倍',
                '大船有几人？',
                large,
                small + ' × ' + (b + 2) + ' = ' + large,
                '几倍就是有几个这么多。'
            );
        return number(
            '大船' + large + '人　是小船的' + (b + 2) + '倍',
            '两条船共有几人？',
            large + small,
            '小船有' + small + '人，加上大船人数。',
            '大船人数除以倍数就是小船人数。'
        );
    },

    周长围栏: (level, n) => area(level, n, true),
    面积铺砖: area,
    分数初识(level, n) {
        const size = 5 + Math.floor(n / 4);
        const lit = (n % 4) + 1;
        const take = [lit, size - lit, lit + 1][level];
        return problem(
            ['parts', lit, size],
            ['涂色部分占几分之几？', '没涂的部分占几分之几？', '再涂一格，涂色部分占多少？'][level],
            take + '⁄' + size,
            '平均分成' + size + '份，取其中' + take + '份。',
            [take + 1 + '⁄' + size, take - 1 + '⁄' + size],
            '分母是总份数，分子是要看的份数。'
        );
    },

    小数初识(level, n) {
        const a = (n % 5) + 1;
        const b = 1 + Math.floor(n / 5);
        if (!level)
            return number(
                ['parts', a, 10],
                '再涂' + b + '格，用小数表示涂色部分。',
                (a + b) / 10,
                a + b + '个十分之一。',
                '一格是0.1。',
                0.1
            );
        if (level === 1)
            return number(
                a + b + '元' + a + '角',
                '再添' + b + '角，一共多少元？',
                a + b + (a + b) / 10,
                '角相加得' + (a + b) + '角，元保持不变。',
                '1角是0.1元。',
                0.1
            );
        return number(
            '付10元　花' + a + '元' + b + '角',
            '找回多少元？',
            10 - a - b / 10,
            '100角减' + (a * 10 + b) + '角。',
            '都换成角再减。',
            0.1
        );
    },

    年月日(level, n) {
        const year = 2004 + n;
        const days = year % 4 === 0 ? 29 : 28;
        if (!level)
            return number(
                year + '年2月',
                '这个月有几天？',
                days,
                year + '年是' + (days === 29 ? '闰年。' : '平年。'),
                '这里的年份不是整百年，能被4整除就是闰年。'
            );
        if (level === 1)
            return number(
                year + '年1月至3月',
                '第一季度有几天？',
                62 + days,
                '31 + ' + days + ' + 31 = ' + (62 + days),
                '先判断二月天数。'
            );
        return number(
            year + '年2月' + (n + 1) + '日',
            '再过几天是3月1日？',
            days - n,
            '2月有' + days + '天，先到月末，再加1天。',
            '当天不计入经过的天数。'
        );
    },

    一天的时间: elapsed,
    单位旅行(level, n) {
        const unit = level === 1 ? '吨' : '千米';
        const small = level === 1 ? '千克' : '米';
        const value = n + 2;
        const amount = 150 + 25 * n;
        const rest = level === 2 ? value * 1000 - amount : value * 1000 + amount;
        return number(
            value + unit + (level === 2 ? '减' : '加') + amount + small,
            '换算后是多少' + small + '？',
            rest,
            '先把' + value + unit + '换成' + value * 1000 + small + '再算。',
            '大单位换小单位，先乘1000。',
            100
        );
    },

    八方寻路: (level, n) => arrows(n, level, true),
    重叠名单(level, n) {
        const a = 9 + n;
        const b = 8 + (n % 7);
        const common = 1 + (n % 6);
        const total = a + b - common;
        if (!level)
            return number(
                '画画' + a + '人　唱歌' + b + '人',
                '两项都参加' + common + '人，至少参加一项有几人？',
                total,
                a + ' + ' + b + ' − ' + common + ' = ' + total,
                '两份名单中重复的人只算一次。'
            );
        if (level === 1)
            return number(
                '两队各' + a + '人　共有' + (2 * a - common) + '人',
                '两个队都参加的有几人？',
                common,
                '两队名额' + 2 * a + '减去总人数。',
                '相加时多算的正是重复的人。'
            );
        return number(
            '全班50人　画' + a + '人　唱' + b + '人',
            '都参加' + common + '人，两项都不参加的有几人？',
            50 - total,
            '至少参加一项有' + total + '人，用50减。',
            '先求两份名单合起来的人数。'
        );
    },

    复式统计(level, n) {
        const [a, b] = positions(n);
        const c = 3 + (n % 6);
        const d = 6 + (n % 7);
        const visual = ['table', a, b, c, d];
        if (!level)
            return number(
                visual,
                '甲组两天总分多少？',
                a + b,
                a + ' + ' + b + ' = ' + (a + b),
                '读甲组这一行。'
            );
        if (level === 1)
            return number(
                visual,
                '第二天两组相差几分？',
                d - b,
                d + ' − ' + b + ' = ' + (d - b),
                '同一天看同一列。'
            );
        return number(
            visual,
            '两天合计，乙组比甲组多几分？',
            c + d - a - b,
            '乙得' + (c + d) + '分，甲得' + (a + b) + '分。',
            '先分别算出两组总分。'
        );
    },

    路线设计(level, n) {
        const a = 130 + n * 15;
        const b = 210 + (n % 5) * 10;
        const sum = a + b;
        if (!level)
            return number(
                '家到公园' + a + '米　再走' + b + '米到校',
                '经过公园上学要走几米？',
                sum,
                a + ' + ' + b + ' = ' + sum,
                '把两段路合起来。'
            );
        if (level === 1)
            return number(
                '东路' + sum + '米　西路' + a + '米',
                '走西路少走几米？',
                b,
                sum + ' − ' + a + ' = ' + b,
                '求差用减法。'
            );
        return number(
            '单程' + sum + '米　已走' + a + '米',
            '走完一个来回还差几米？',
            2 * sum - a,
            '往返共' + 2 * sum + '米，减去已走的。',
            '先把单程乘2。'
        );
    }
};
