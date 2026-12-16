import { number, product, orderTask, positions } from './question.js';
import { place, angles } from './secondGrade.js';

export const fourthGrade = {
    大数读写(level, n) {
        return place(203514678 + 21091327 * n, 4 + level);
    },

    近似数(level, n) {
        const unit = 10 ** (level + 1);
        const val = (n + 13) * unit + Math.floor((unit * (n % 10)) / 10);
        const answer = Math.round(val / unit) * unit;
        return number(
            String(val),
            '四舍五入到' + ['十', '百', '千'][level] + '位是多少？',
            answer,
            '下一位是' + (n % 10) + '，' + (n % 10 >= 5 ? '进一。' : '舍去。'),
            '保留到哪一位，就看右边一位。',
            unit
        );
    },

    三位乘两位: (level, n) => product(105 + 7 * n + level * 230, 12 + (n % 8) + level * 10, level),
    两位数试商(level, n) {
        const d = 12 + n;
        const q = 5 + level * 12 + (n % 7);
        const rest = (n % 9) + 1;
        const total = q * d + (level ? rest : 0);
        if (level === 1)
            return number(
                total + ' ÷ ' + d,
                '最后还余多少？',
                rest,
                d + ' × ' + q + ' = ' + d * q + '，余' + rest + '。',
                '试着找最接近总数又不超过它的倍数。'
            );
        if (level === 2)
            return number(
                total + '本书　每箱' + d + '本',
                '至少要几个箱子？',
                q + 1,
                '装满' + q + '箱，还余' + rest + '本。',
                '剩余的书也需要一个箱子。'
            );
        return number(
            total + ' ÷ ' + d,
            '商是多少？',
            q,
            d + ' × ' + q + ' = ' + total,
            '把除数看成整十数先试商。'
        );
    },

    运算律(level, n) {
        const a = n + 12;
        if (!level)
            return number(
                a + ' + ' + (40 + n) + ' + ' + (100 - a),
                '先凑100，结果是？',
                140 + n,
                '首尾相加得100，再加' + (40 + n) + '。',
                '交换两个加数，和不变。'
            );
        if (level === 1)
            return number(
                '25 × ' + a + ' × 4',
                '先凑整百，再算积。',
                a * 100,
                '25和4相乘，再乘' + a + '。',
                '先看哪两个数的积是100。',
                100
            );
        return number(
            a + ' × 98 + ' + a + ' × 2',
            '用分配律巧算。',
            a * 100,
            '一共有98加2个' + a + '。',
            '把相同的因数提出来。',
            100
        );
    },

    括号实验(level, n) {
        const a = n + 4;
        const visual = [
            '(' + a + ' + 6) × 3',
            '48 ÷ (9 − 3) + ' + a,
            '(' + a + ' + 4 × (8 − 5)) × 2'
        ][level];
        return orderTask(visual, '从括号开始，最后得几？');
    },

    小数的性质(level, n) {
        const a = (130 + 7 * n) / 100;
        const scale = [10, 100, 1000][level];
        return number(
            a + ' × ' + scale,
            '小数点移动后是多少？',
            a * scale,
            '小数点向右移动' + (level + 1) + '位。',
            '乘10右移一位，不够补0。',
            level ? 10 : 0.1
        );
    },

    小数加减(level, n) {
        const a = 230 + n * 17;
        const b = 100 + n * 9;
        if (!level)
            return number(
                a / 100 + ' + ' + b / 100,
                '合计多少元？',
                (a + b) / 100,
                '按分相加得' + (a + b) + '分。',
                '先把元换成分。',
                0.1
            );
        if (level === 1)
            return number(
                '10 − ' + a / 100,
                '应找回几元？',
                (1000 - a) / 100,
                '用1000分减' + a + '分。',
                '按小数点对齐，再退位。',
                0.1
            );
        return number(
            a / 100 + ' + ' + b / 100 + ' − 1.5',
            '算完是多少元？',
            (a + b - 150) / 100,
            '前两项是' + (a + b) / 100 + '元，再减1.5。',
            '同级运算从左向右。',
            0.1
        );
    },

    公顷与平方千米(level, n) {
        const a = n + 2;
        if (!level)
            return number(
                a + '公顷',
                '合多少平方米？',
                a * 10000,
                a + '个一万。',
                '1公顷是10000平方米。',
                10000
            );
        if (level === 1)
            return number(
                a + '平方千米',
                '合多少公顷？',
                a * 100,
                a + '个一百。',
                '1平方千米是100公顷。',
                100
            );
        return number(
            a * 100 + '米 × ' + (300 + n * 100) + '米',
            '这片地有几公顷？',
            a * (3 + n),
            '每个100米见方的格子是1公顷。',
            '两条边分别除以100，再相乘。'
        );
    },

    量角小屋: angles,
    三角形密码(level, n) {
        const a = 30 + n;
        const b = 40 + (n % 7);
        if (!level)
            return number(
                a + '° 和 ' + b + '°',
                '三角形第三个角几度？',
                180 - a - b,
                '180度减' + (a + b) + '度。',
                '三个内角相加是180度。'
            );
        if (level === 1)
            return number(
                '等腰三角形　底角' + a + '°',
                '顶角是多少度？',
                180 - 2 * a,
                '先减去两个' + a + '度。',
                '等腰三角形的两个底角相等。'
            );
        return number(
            '小棒长' + a + '和' + b + '厘米',
            '第三边最长能取几整厘米？',
            a + b - 1,
            '第三边必须小于' + (a + b) + '厘米。',
            '两边的和要比第三边大。'
        );
    },

    四边形家族(level, n) {
        const [a, b] = positions(n);
        const w = a + 6;
        const h = b + 2;
        if (!level)
            return number(
                ['quad', 'parallel'],
                '邻边长' + w + '和' + h + '，周长是多少？',
                2 * (w + h),
                '对边相等，先加得' + (w + h) + '，再乘2。',
                '平行四边形有两组相等的对边。'
            );
        if (level === 1)
            return number(
                ['quad', 'parallel'],
                '周长' + 2 * (w + h) + '，一边长' + w + '，邻边多长？',
                h,
                '周长的一半减' + w + '。',
                '先求出两条邻边的和。'
            );
        return number(
            ['quad', 'trap'],
            '两底长' + h + '和' + w + '，两腰各6，周长呢？',
            h + w + 12,
            '底边和' + (h + w) + '再加两腰。',
            '沿四条边各走一次。'
        );
    },

    观察立体(level, n) {
        const [w, d] = positions(n);
        const h = level + 2;
        return number(
            ['blocks', w, d, h],
            [
                '正上方看，有几个小方块露出顶面？',
                '从正前方看，有几个方块露出正面？',
                '从右侧看，能看到几个方块？'
            ][level],
            [w * d, w * h, d * h][level],
            [
                '每排' + w + '个，有' + d + '排。',
                '横向' + w + '个，高' + h + '层。',
                '纵深' + d + '个，高' + h + '层。'
            ][level],
            '正对着一个方向看，被遮住的只算一次。'
        );
    },

    平均数(level, n) {
        const [a, b] = positions(n);
        const c = 3 - ((a + b) % 3);
        const avg = (a + b + c) / 3;
        const visual = ['bars', a, b, c];
        if (!level)
            return number(
                visual,
                '平均每组多少颗？',
                avg,
                '三组共' + (a + b + c) + '颗，除以3。',
                '把每组的数量加起来，再平均分。'
            );
        if (level === 1)
            return number(
                visual,
                '每组都增加2颗，新平均数是多少？',
                avg + 2,
                '原来平均' + avg + '颗，每组再添2。',
                '每组增加相同数量，平均数也增加这么多。'
            );
        return number(
            visual,
            '再来一组，四组平均5颗，新组有几颗？',
            20 - a - b - c,
            '总共要20颗，减掉现有的' + (a + b + c) + '颗。',
            '总数等于平均数乘组数。'
        );
    },

    行程问题(level, n) {
        const speed = 35 + n;
        const time = 2 + (n % 4);
        if (!level)
            return number(
                '每时' + speed + '千米　走' + time + '时',
                '走了多少千米？',
                speed * time,
                speed + ' × ' + time + ' = ' + speed * time,
                '路程等于速度乘时间。'
            );
        if (level === 1)
            return number(
                '全程' + speed * time + '千米　用' + time + '时',
                '每时多少千米？',
                speed,
                '路程除以' + time + '小时。',
                '速度等于路程除以时间。'
            );
        return number(
            '两车时速' + speed + '和40千米',
            '相距' + (speed + 40) * time + '千米，同时相向，几时相遇？',
            time,
            '每小时接近' + (speed + 40) + '千米。',
            '先把两车的速度加起来。'
        );
    },

    时间统筹(level, n) {
        const a = 10 + n;
        const b = 6 + ((n * 3) % 23);
        const c = level * 3;
        const slow = Math.max(a, b);
        const questions = [
            '两件事同时开始，几分钟都完成？',
            '同时开始，都做完再用3分摆盘，共几分？',
            '同时做完再用6分摆盘，比全依次做省几分？'
        ];
        return number(
            '煮饭' + a + '分　做菜' + b + '分',
            questions[level],
            level === 2 ? Math.min(a, b) : slow + c,
            '同时做要' + slow + '分钟。' + ['', '再加3分钟。', '省下较短任务的时间。'][level],
            '能同时进行的两件事只用等较慢的一件。'
        );
    }
};
