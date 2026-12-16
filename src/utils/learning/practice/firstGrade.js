import { bars, number, addStory, clockTask, positions } from './question.js';

export const firstGrade = {
    数到二十(level, n) {
        const value = 10 + (n % 10) - Math.floor(n / 10);
        const change = n < 10 ? 1 : 2;
        const questions = [
            '再涂' + change + '格，亮格有几个？',
            '擦掉' + change + '格，还差多少格才满20？',
            '先擦' + change + '格再涂1格，现在亮几格？'
        ];
        const answer = [value + change, 20 - value + change, value - change + 1][level];
        const reason = [
            '原有' + value + '格，加' + change + '格。',
            '原来空' + (20 - value) + '格，再空' + change + '格。',
            value + ' − ' + change + ' + 1 = ' + answer
        ][level];
        return number(
            ['parts', value, 20],
            questions[level],
            answer,
            reason,
            '一排10个。先看有几个十和几个一。'
        );
    },

    十的好朋友(level, n) {
        const [a, b] = positions(n);
        const rest = 10 - a - b;
        if (!level)
            return number(
                ['parts', a, 10],
                '再涂' + b + '格，还差几格到10？',
                rest,
                '已涂' + (a + b) + '格，10减它。',
                '数数还空几个格子。'
            );
        if (level === 1)
            return number(
                a + ' + ? + ' + b + ' = 10',
                '问号应该填几？',
                rest,
                '先把两端合成' + (a + b) + '，再凑10。',
                '先加已知的两个数。'
            );
        return number(
            '10 − ' + a + ' + ? = ' + (10 + b),
            '问号应该填几？',
            a + b,
            '先补回' + a + '，还要再加' + b + '。',
            '先想从10减掉的部分怎么补回。'
        );
    },

    凑十加法(level, n) {
        const a = 9 - Math.floor(n / 5);
        const b = 11 - a + (n % 5);
        const tip = '先给' + a + '补上' + (10 - a) + '，凑成10。';
        if (!level)
            return number(
                ['bridge', a, b],
                a + ' ＋ ' + b + ' 是多少？',
                a + b,
                '凑到10后，下面还剩' + (a + b - 10) + '颗。',
                tip
            );
        if (level === 1)
            return number(
                a + ' + ? = ' + (a + b),
                '还要加几？',
                b,
                '先补' + (10 - a) + '到10，再补' + (a + b - 10) + '。',
                tip
            );
        return number(
            ['bridge', a, b],
            a + ' ＋ ' + b + ' 再减3等于几？',
            a + b - 3,
            '先凑十得到' + (a + b) + '，再减3。',
            tip
        );
    },

    破十减法(level, n) {
        const a = 11 + Math.floor(n / 5);
        const b = a - 9 + (n % 5);
        const left = a - b;
        const tip = '用10去减' + b + '，再加回' + (a - 10) + '。';
        if (!level)
            return number(
                ['break', a, b],
                a + ' − ' + b + ' 还剩几？',
                left,
                '10 − ' + b + ' = ' + (10 - b) + '，再加' + (a - 10) + '。',
                tip
            );
        if (level === 1)
            return number(
                a + ' − ? = ' + left,
                '拿走了几个？',
                b,
                a + ' − ' + left + ' = ' + b,
                '从原有的减去剩下的。'
            );
        return number(
            ['break', a, b],
            a + ' − ' + b + ' 再加4等于几？',
            left + 4,
            '先减到' + left + '，再加4。',
            tip
        );
    },

    数位小屋(level, n) {
        const a = 21 + n * 3;
        const tens = Math.floor(a / 10);
        const ones = a % 10;
        const v = ['place', String(a)];
        if (!level)
            return number(
                v,
                '十位上是几？',
                tens,
                '从右向左第二个数字是' + tens + '。',
                '从个位开始找。'
            );
        if (level === 1)
            return number(
                v,
                '再加一个十，变成几？',
                a + 10,
                '十位加1，个位还是' + ones + '。',
                '一个十是10。'
            );
        return number(
            v,
            '交换十位和个位，变成几？',
            ones * 10 + tens,
            '新的十位是' + ones + '，个位是' + tens + '。',
            '先找到两个数字，再交换位置。'
        );
    },

    比较大小(level, n) {
        const a = 12 + 3 * n;
        const b = 15 + ((7 * n) % 72);
        const bigger = Math.max(a, b);
        if (!level)
            return number(
                a + ' 和 ' + b,
                '两个数中较大的是几？',
                bigger,
                '先比十位，再比个位。较大的是' + bigger + '。',
                '从高位比起。'
            );
        if (level === 1)
            return number(
                a + ' 和 ' + b,
                '相差多少？',
                Math.abs(a - b),
                bigger + '减' + Math.min(a, b) + '。',
                '用大数减小数。'
            );
        return number(
            a + ' + 9 和 ' + b,
            '较大的数再加1是几？',
            Math.max(a + 9, b) + 1,
            '先比较' + (a + 9) + '和' + b + '，再加1。',
            '先把加法算完。'
        );
    },

    百内进位(level, n) {
        const a = 17 + 10 * (n % 4) + Math.floor(n / 8);
        const b = 3 + Math.floor(n / 4) + level * 20;
        return addStory(a, b, '+');
    },

    百内退位(level, n) {
        const a = 52 + 10 * (n % 4) - Math.floor(n / 8);
        const b = 4 + Math.floor(n / 4) + level * 20;
        return addStory(a, b, '−');
    },

    钟表朋友(level, n) {
        const hour = 1 + (n % 10);
        const minute = n >= 10 ? 30 : 0;
        return clockTask(hour, minute, level * 30);
    },

    小小商店(level, n) {
        const price = 11 + n;
        const paid = (level + 1) * 20 + 20;
        if (!level)
            return number(
                Math.floor(price / 10) + '元' + (price % 10) + '角',
                '合起来是多少角？',
                price,
                '1元10角，合起来是' + price + '角。',
                '先把整元换成角。'
            );
        if (level === 1)
            return number(
                '付' + paid / 10 + '元　花' + price + '角',
                '找回几角？',
                paid - price,
                paid + '角减' + price + '角。',
                '付的钱换成角再减。'
            );
        return number(
            '每支' + price + '角　买2支',
            '付8元，找回几角？',
            80 - price * 2,
            '两支共' + price * 2 + '角，从80角里减。',
            '先算两支花的钱。'
        );
    },

    尺子量一量(level, n) {
        const [a, b] = positions(n);
        const start = b;
        const end = start + a + 1;
        const visual = ['ruler', start, end];
        const change = [0, 2, -1][level];
        return number(
            visual,
            ['彩条长几厘米？', '再接2厘米后有多长？', '剪去1厘米后还有多长？'][level],
            end - start + change,
            end +
                '减' +
                start +
                '得' +
                (end - start) +
                '厘米。' +
                ['', '再加2。', '再减1。'][level],
            '先找起点和终点的刻度。'
        );
    },

    图形拼拼乐(level, n) {
        const [a, b] = positions(n);
        const visual = ['grid', a, b];
        if (!level)
            return number(
                visual,
                '一排有几个小正方形？',
                a,
                '横着看，一行有' + a + '格。',
                '沿着最上面一排数。'
            );
        if (level === 1)
            return number(
                visual,
                '一共有几个小方格？',
                a * b,
                '一行' + a + '格，共' + b + '行。',
                '点一下就能标记数过的格子。'
            );
        return number(
            visual,
            '去掉最上面一排，还剩几格？',
            a * (b - 1),
            '还剩' + (b - 1) + '排，每排' + a + '格。',
            '只数第二排开始的格子。'
        );
    },

    立体积木(level, n) {
        const [a, b] = positions(n);
        const height = level + 1;
        const question = [
            '一层摆满几块积木？',
            '这样摆两层，共要几块？',
            '三层拿走顶层的一行，还剩几块？'
        ][level];
        const count = a * b * height - (level === 2 ? a : 0);
        return number(
            ['blocks', a, b, height],
            question,
            count,
            '一层有' + a * b + '块。' + ['', '两层加在一起。', '3层再减去' + a + '块。'][level],
            '从正面数横排，再看看有几排。'
        );
    },

    分类记录: bars,
    数列寻宝(level, n) {
        const start = 1 + n;
        const step = level + 2 + (n % 3);
        const last = start + 3 * step;
        if (!level)
            return number(
                [start, start + step, start + 2 * step, '?'].join('　'),
                '下一站是多少？',
                last,
                '每次都加' + step + '。',
                '先算相邻两数的差。'
            );
        if (level === 1)
            return number(
                [last, last - step, '?', start].join('　'),
                '空位里是几？',
                start + step,
                '每次减' + step + '。',
                '看前两个数相差多少。'
            );
        return number(
            [start, start + 2, start + 5, start + 9, '?'].join('　'),
            '多2、3、4，再多5得几？',
            start + 14,
            start + 9 + ' + 5 = ' + (start + 14),
            '每一步比上一步多加1。'
        );
    },

    公交车来了(level, n) {
        const a = 8 + n;
        const b = 2 + (n % 6);
        if (!level)
            return number(
                '车上' + a + '人　上车' + b + '人',
                '现在有几人？',
                a + b,
                a + ' + ' + b + ' = ' + (a + b),
                '上车人数要加进去。'
            );
        if (level === 1)
            return number(
                '车上' + a + '人　下车' + b + '人',
                '再上来3人，现在几人？',
                a - b + 3,
                '先减到' + (a - b) + '人，再加3。',
                '按到站顺序计算。'
            );
        return number(
            '下车' + b + '人　又上车4人',
            '现在有' + a + '人，原来有几人？',
            a - 4 + b,
            '倒着算，先减4，再加' + b + '。',
            '先把上车的请下去，再请回下车的。'
        );
    }
};
