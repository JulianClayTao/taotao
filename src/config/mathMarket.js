export const marketGames = [
    {
        name: '水果比多少',
        short: '比多少',
        question: '哪边的水果更多？',
        hint: '上下两排对齐，一个对一个。哪排多出来了？',
        items: [
            [3, 5],
            [4, 2],
            [5, 5],
            [7, 8],
            [6, 6],
            [9, 4],
            [3, 2],
            [8, 8],
            [7, 5],
            [4, 9]
        ]
    },
    {
        name: '凑十挑战',
        short: '凑十',
        question: '放几个梨，刚好凑成十？',
        hint: '每排有五格。数数空格，点一下放一个梨，再点一下就拿走。',
        items: [7, 5, 8, 6, 9, 4, 3, 2, 1]
    },
    {
        name: '串珠找规律',
        short: '找规律',
        question: '下一颗是什么？',
        hint: '从左往右读一遍。看看哪几颗总是一起重复出现。',
        items: [
            '01',
            '12',
            '001',
            '122',
            '012',
            '021',
            '102',
            '201',
            '0102',
            '1120',
            '2201',
            '1200'
        ]
    },
    {
        name: '分点心',
        share: true,
        question: '每位朋友能分到几个？',
        hint: '轮流给大家分点心。分到数量相同，剩下的不够再分一轮，就成功了！',
        items: [4, 6, 8, 10, 3, 6, 9, 12, 5, 7, 8, 11].map((total, index) => ({
            total,
            count: index < 4 || index === 8 ? 2 : 3
        }))
    }
];
export const snacks = [
    { index: 24, name: '苹果' },
    { index: 27, name: '草莓' },
    { index: 25, name: '香蕉' }
];
export const guests = [
    { index: 30, name: '小狮子' },
    { index: 33, name: '小熊' },
    { index: 31, name: '小鸭' }
];
export const fruitNames = ['苹果', '梨', '橙子'];
