import { gcd, number, rounded, positions, ratioTask, fractionTask } from './question.js';

export const sixthGrade = {
    分数乘法(level, n) {
        const [a, b] = positions(n);
        const total = (a + 2) * (b + 2);
        if (!level)
            return number(
                ['parts', a, a + 2],
                total + '的' + a + '⁄' + (a + 2) + '是多少？',
                a * (b + 2),
                '每份' + (b + 2) + '，一共' + a + '份。',
                '先平均分，再取其中几份。'
            );
        if (level === 1)
            return fractionTask(
                a + '⁄' + (a + 2) + ' × ' + b + '⁄' + (b + 3),
                '积是多少？',
                a * b,
                (a + 2) * (b + 3),
                '分子相乘得' + a * b + '，分母相乘后约分。',
                '分子、分母可以交叉约分。'
            );
        return number(
            '全书' + total + '页　读了' + a + '⁄' + (a + 2),
            '还有多少页没读？',
            2 * (b + 2),
            '剩2份，每份' + (b + 2) + '页。',
            '先求还剩几分之几。'
        );
    },

    分数除法(level, n) {
        const [a, b] = positions(n);
        const total = (a + 3) * b;
        if (!level)
            return number(
                b + ' ÷ 1⁄' + (a + 3),
                '能装满几杯？',
                total,
                '把除法换成乘' + (a + 3) + '。',
                '除以一个非零分数等于乘它的倒数。'
            );
        if (level === 1)
            return fractionTask(
                a + '⁄' + (a + 1) + ' ÷ ' + b + '⁄' + (b + 2),
                '商是多少？',
                a * (b + 2),
                (a + 1) * b,
                '改为乘' + (b + 2) + '⁄' + b + '，再约分。',
                '只颠倒除数。'
            );
        return number(
            '全程的' + a + '⁄' + (a + 3) + '是' + a * b + '千米',
            '全程有几千米？',
            total,
            '每份' + b + '千米，共' + (a + 3) + '份。',
            '部分除以对应分率得到整体。'
        );
    },

    比与分配(level, n) {
        const [a, b] = positions(n);
        const unit = 5 + n;
        const total = (a + b) * unit;
        if (!level)
            return ratioTask(
                a * unit,
                b * unit,
                '甲' + a * unit + '颗　乙' + b * unit + '颗',
                '甲乙最简整数比是多少？',
                '两数同除以' + gcd(a * unit, b * unit) + '。'
            );
        if (level === 1)
            return number(
                '甲乙共' + total + '颗　比为' + a + '∶' + b,
                '甲分几颗？',
                a * unit,
                '一份' + unit + '颗，甲占' + a + '份。',
                '总数除以总份数。'
            );
        return number(
            '甲乙丙按' + a + '∶' + b + '∶3分',
            '共' + (total + 3 * unit) + '颗，丙分几颗？',
            3 * unit,
            '每份' + unit + '颗，丙占3份。',
            '先加出三个人的总份数。'
        );
    },

    百分数(level, n) {
        const percent = 5 * (n + 1);
        const total = 20 * (n + 2);
        const part = (total * percent) / 100;
        if (!level)
            return number(
                ['parts', percent, 100],
                '涂色部分占百分之几？填数字。',
                percent,
                '100格中涂了' + percent + '格。',
                '每个小格是1%。',
                5
            );
        if (level === 1)
            return number(
                '全校' + total + '人　' + percent + '%参赛',
                '参赛的有几人？',
                part,
                total + ' × ' + percent + '% = ' + part,
                '百分数先除以100再乘总数。'
            );
        return number(
            '原价' + total + '元　现价' + (total + part) + '元',
            '涨了百分之几？填数字。',
            percent,
            '上涨' + part + '元，除以原价。',
            '先找出把谁当作100%。',
            5
        );
    },

    折扣与利息(level, n) {
        const price = 80 + n * 10;
        const discount = 5 + (n % 5);
        const pay = (price * discount) / 10;
        if (!level)
            return number(
                '标价' + price + '元　打' + discount + '折',
                '实际要付多少元？',
                pay,
                '原价乘' + discount * 10 + '%。',
                '几折就付原价的十分之几。'
            );
        if (level === 1)
            return number(
                '打' + discount + '折后付' + pay + '元',
                '原价是多少元？',
                price,
                '折后价除以' + discount * 10 + '%。',
                '现价是原价的一部分。'
            );
        const years = 2 + (n % 4);
        const sum = 1000 + 100 * n;
        return number(
            '本金' + sum + '元　年利率2%',
            '单利存' + years + '年，本息合计几元？',
            sum + (sum * 2 * years) / 100,
            '每年利息' + (sum * 2) / 100 + '元，乘年数再加本金。',
            '先求一年利息。',
            10
        );
    },

    圆的周长(level, n) {
        const r = n + 1;
        const length = rounded(6.28 * r);
        if (!level)
            return number(
                ['circle', r],
                '半径如图，直径多长？',
                2 * r,
                '半径乘2。',
                '两条半径拼成一条直径。'
            );
        if (level === 1)
            return number(
                ['circle', r],
                '圆周长是多少？π取3.14。',
                length,
                2 * r + ' × 3.14 = ' + length,
                '周长等于直径乘圆周率。',
                3.14
            );
        return number(
            ['circle', r],
            '半圆周长是多少？π取3.14。',
            length / 2 + 2 * r,
            '弧长' + rounded(length / 2) + '，加直径' + 2 * r + '。',
            '别忘了半圆的直边。',
            r
        );
    },

    圆的面积(level, n) {
        const r = n + 1;
        const area = rounded(3.14 * r * r);
        if (!level)
            return number(
                ['circle', r],
                '圆的面积是多少？π取3.14。',
                area,
                '3.14 × ' + r + ' × ' + r,
                '用圆周率乘半径的平方。',
                3.14
            );
        if (level === 1)
            return number(
                ['circle', r],
                '半圆的面积是多少？π取3.14。',
                area / 2,
                '整圆面积' + area + '，再除以2。',
                '先求完整圆的面积。',
                1.57
            );
        return number(
            ['circle', r],
            '半径变成2倍，面积增加多少？π取3.14。',
            3 * area,
            '面积变成4倍，增加原来面积的3倍。',
            '扩大后减去原面积。',
            3.14
        );
    },

    扇形统计(level, n) {
        const percent = (n + 1) * 4;
        const visual = ['pie', percent];
        if (!level)
            return number(
                visual,
                '深色占' + percent + '%，浅色占百分之几？',
                100 - percent,
                '100减' + percent + '。',
                '整圆是100%。',
                4
            );
        if (level === 1)
            return number(
                visual,
                '共150票，深色占' + percent + '%，有几票？',
                percent * 1.5,
                '150 × ' + percent + '%。',
                '总票数乘占比。'
            );
        return number(
            visual,
            '深色占' + percent + '%，圆心角几度？',
            percent * 3.6,
            '360°乘' + percent + '%。',
            '整圆360度。',
            3.6
        );
    },

    负数温度计(level, n) {
        const start = (n % 5) - 5;
        const move = 1 + Math.floor(n / 5);
        if (!level)
            return number(
                ['axis', start, move],
                '从标记处升高' + move + '度，现在几度？',
                start + move,
                '从' + start + '度向右走' + move + '格。',
                '升温向右，降温向左。'
            );
        if (level === 1)
            return number(
                ['axis', start, move - start],
                '升到' + move + '度，共升多少度？',
                move - start,
                '先到0升' + -start + '度，再升' + move + '度。',
                '跨过零点，分两段数。'
            );
        return number(
            ['axis', move, start - move],
            '从标记处降到' + start + '度，共降几度？',
            move - start,
            '先降到0，再降' + -start + '度。',
            '看两点间隔了几格。'
        );
    },

    解比例(level, n) {
        const [a, b] = positions(n);
        const k = 3 + n;
        if (!level)
            return number(
                a + '∶' + b + ' = ' + a * k + '∶?',
                '后项填几？',
                b * k,
                '前后项都乘' + k + '。',
                '比的前后两项要同时扩大。'
            );
        if (level === 1)
            return number(
                'x ∶ ' + b * k + ' = ' + a + ' ∶ ' + b,
                '求 x。',
                a * k,
                '先算' + b * k + '乘' + a + '，再除以' + b + '。',
                '外项积等于内项积。'
            );
        return number(
            a / 10 + ' ∶ x = ' + a + ' ∶ ' + b * k,
            '求 x。',
            (b * k) / 10,
            '右边两项同时除以10。',
            '比较左边和右边的前项。',
            0.1
        );
    },

    正反比例(level, n) {
        const [a, b] = positions(n);
        const unit = n + 2;
        if (!level)
            return number(
                '每本' + unit + '元　买' + b + '本',
                '总价与数量成正比例，应付几元？',
                unit * b,
                '单价不变，乘以数量。',
                '总价除以数量是固定的。'
            );
        if (level === 1)
            return number(
                '走' + a + '小时共' + a * unit + '千米',
                '匀速走' + (a + b) + '小时是多少千米？',
                unit * (a + b),
                '每小时走' + unit + '千米。',
                '先求不变的速度。'
            );
        return number(
            a + 1 + '人做' + (b + 1) * 2 + '天',
            '同样效率，换成' + (b + 1) + '人要几天？',
            (a + 1) * 2,
            '共有' + (a + 1) * (b + 1) * 2 + '个工日。',
            '工作量不变，人数乘天数固定。'
        );
    },

    地图比例尺(level, n) {
        const a = n + 1;
        const scale = (2 + (n % 5)) * 10000;
        if (!level)
            return number(
                '比例尺 1∶' + scale,
                '图上' + a + '厘米代表实际几米？',
                (scale * a) / 100,
                '实际' + scale * a + '厘米，再除以100。',
                '注意厘米换米。',
                100
            );
        if (level === 1)
            return number(
                '比例尺 1∶' + scale,
                '实际' + (scale * a) / 100 + '米，图上几厘米？',
                a,
                '把实际距离换成厘米，再除以' + scale + '。',
                '比例尺的两个长度单位相同。'
            );
        return number(
            '图上' + a + '厘米　实际' + (scale * a) / 100 + '米',
            '比例尺1∶几？',
            scale,
            '实际距离换成厘米后除以' + a + '。',
            '比例尺是图上距离比实际距离。',
            10000
        );
    },

    圆柱工坊(level, n) {
        const area = n + 9;
        const h = 3 + (n % 7);
        if (!level)
            return number(
                ['solid', 'tube'],
                '底面积' + area + '高' + h + '，体积多少？',
                area * h,
                '底面积乘高。',
                '想成上下叠了几层。'
            );
        if (level === 1)
            return number(
                ['solid', 'tube'],
                '底面周长' + area + '高' + h + '，侧面积多少？',
                area * h,
                '侧面展开后长' + area + '宽' + h + '。',
                '沿高剪开侧面得到长方形。'
            );
        return number(
            ['solid', 'tube'],
            '体积' + area * h + '，底面积' + area + '，高多少？',
            h,
            '体积除以底面积。',
            '高就是层数。'
        );
    },

    圆锥实验(level, n) {
        const area = 3 * (n + 2);
        const h = n + 3;
        const volume = (area * h) / 3;
        if (!level)
            return number(
                ['pour'],
                '等底等高圆柱体积' + volume * 3 + '，圆锥体积呢？',
                volume,
                volume * 3 + ' ÷ 3 = ' + volume,
                '试试几杯能倒满。'
            );
        if (level === 1)
            return number(
                ['pour'],
                '圆锥底面积' + area + '，高' + h + '，体积呢？',
                volume,
                '先算圆柱体积' + volume * 3 + '，再除以3。',
                '圆锥是等底等高圆柱体积的三分之一。'
            );
        return number(
            ['pour'],
            '圆锥体积' + volume + '，底面积' + area + '，高呢？',
            h,
            '体积乘3得' + volume * 3 + '，再除以' + area + '。',
            '先还原同底同高的圆柱。'
        );
    },

    方向与距离(level, n) {
        const degree = 5 + 5 * (n % 10);
        const distance = 1 + Math.floor(n / 10);
        const visual = '北偏东' + degree + '°　' + distance + '千米';
        if (!level)
            return number(
                visual,
                '原路返回，向南偏西几度？',
                degree,
                '方向相反，角度不变。',
                '北换南，东换西。',
                5
            );
        if (level === 1)
            return number(
                visual,
                '也可以说成东偏北几度？',
                90 - degree,
                '90°减去' + degree + '°。',
                '从正北到正东是90度。',
                5
            );
        return number(
            visual,
            '再沿原方向走' + (degree + 20) + '米，共走几米？',
            distance * 1000 + degree + 20,
            '千米换成米再加' + (degree + 20) + '。',
            '1千米是1000米。',
            10
        );
    },

    毕业旅行(level, n) {
        const group = 25 + n;
        const capacity = 6 + (n % 5);
        const buses = Math.ceil(group / capacity);
        if (!level)
            return number(
                group + '人　每辆' + capacity + '座',
                '至少租几辆车？',
                buses,
                '坐满' + Math.floor(group / capacity) + '辆，剩' + (group % capacity) + '人。',
                '剩下的人也需要座位。'
            );
        if (level === 1)
            return number(
                group + '人　每张票20元',
                '团购打八折，共几元？',
                group * 16,
                '每人16元，乘人数。',
                '先算打折后的单价。',
                16
            );
        return number(
            group + '人　每辆' + capacity + '座',
            '每车120元，最少要几元车费？',
            buses * 120,
            '至少租' + buses + '辆车，每辆120元。',
            '先算所需车辆数，有余数再多一辆。',
            120
        );
    }
};
