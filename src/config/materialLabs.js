// 顺序对应 labObjects.webp 的四行四列。样品名称同时用作本组的进度标识。
export const samples = [
    '干松木块',
    '玻璃球',
    '铁钉',
    '空心胶鸭',
    '鹅卵石',
    '软木塞',
    '冰块',
    '铁勺',
    '铁回形针',
    '裸铜线',
    '铝罐',
    '食盐',
    '方糖',
    '沙子',
    '生米',
    '小苏打'
];

export const experiments = [
    {
        name: '沉浮',
        kind: 'float',
        prompt: '放进清水里，松开手后会怎样？',
        options: ['浮在水面', '沉到水底'],
        tip: '比较一下，大木块和小玻璃球，谁会浮起来？',
        items: [
            { icon: 0, yes: true, fact: '干松木的平均密度比水小。大木块也能浮在水面。' },
            { icon: 1, yes: false, fact: '玻璃球虽然小，密度却比水大，所以会沉到底。' },
            { icon: 3, yes: true, fact: '肚子里有空气，整只小鸭的平均密度比水小。' },
            { icon: 4, yes: false, fact: '这块实心鹅卵石比同样大小的水重，会沉下去。' },
            { icon: 5, yes: true, fact: '软木里有许多装着气体的小格子，能浮起来。' },
            { icon: 7, yes: false, fact: '实心铁勺密度比水大，水托不住它。' },
            { icon: 6, yes: true, fact: '水结冰时体积变大，冰的密度比水小，大部分藏在水面下。' },
            { icon: 2, yes: false, fact: '松开浸在水里的铁钉，铁钉会继续往下沉。' }
        ]
    },
    {
        name: '磁铁',
        kind: 'magnet',
        prompt: '普通磁铁靠近，能吸起它吗？',
        options: ['能吸起', '吸不起'],
        tip: '仔细比较铁、铜和铝。金属都能被磁铁吸住吗？',
        items: [
            { icon: 8, yes: true, fact: '这枚回形针是铁做的，磁铁能把它提起来。' },
            { icon: 0, yes: false, fact: '木头不会像铁那样被普通磁铁吸住。' },
            { icon: 9, yes: false, fact: '铜线也是金属，但普通磁铁吸不起它。' },
            { icon: 2, yes: true, fact: '隔着一小段距离，磁铁就能把铁钉吸过来。' },
            { icon: 1, yes: false, fact: '玻璃球光滑发亮，磁铁却吸不起玻璃。' },
            { icon: 7, yes: true, fact: '这把勺子是铁做的。换成别的材料，结果可能会变。' },
            { icon: 10, yes: false, fact: '铝罐看起来也有金属光泽，普通磁铁却吸不起它。' },
            { icon: 3, yes: false, fact: '这只橡胶小鸭里没有铁，磁铁吸不起它。' }
        ]
    },
    {
        name: '溶解',
        kind: 'mix',
        prompt: '放进足量的常温水中，充分搅拌后呢？',
        options: ['能溶解', '不溶解'],
        tip: '溶解和沉到杯底有什么不同？想想水里的糖还在不在。',
        items: [
            { icon: 11, yes: true, fact: '盐粒看不见了，盐还在水里，分散成了极小的粒子。' },
            { icon: 13, yes: false, fact: '沙粒会被水带着转，停下来后又会沉到杯底。' },
            { icon: 12, yes: true, fact: '糖块慢慢变小。糖分散在水中，并没有消失。' },
            { icon: 14, yes: false, fact: '生米会吸水，仍能看见米粒。吸水和溶解是两回事。' },
            { icon: 15, yes: true, fact: '一小撮小苏打能溶于水。放得太多，就会有粉末剩下。' },
            { icon: 1, yes: false, fact: '玻璃球沉在杯底，搅一搅也没有溶解。' },
            { icon: 4, yes: false, fact: '这块石头沉了下去，仍是一整块。沉下去不等于溶解。' },
            { icon: 5, yes: false, fact: '软木塞漂在水面，仍然是一整块。浮着也可以不溶解。' }
        ]
    },
    {
        name: '导电',
        kind: 'wire',
        prompt: '把它接在电池小灯的缺口处，灯会亮吗？',
        options: ['会亮', '不亮'],
        tip: '只做屏幕里的实验。比较铜线和铁钉，它们都能让灯亮吗？',
        items: [
            { icon: 9, yes: true, fact: '铜容易导电。把铜线两端接好，电路通了，小灯就亮了。' },
            { icon: 0, yes: false, fact: '干木块很难让电流通过，这里的小灯没有亮。' },
            { icon: 2, yes: true, fact: '铁钉能导电。它把断开的两端连在了一起。' },
            { icon: 1, yes: false, fact: '玻璃不容易导电，在这个电池电路里，灯不亮。' },
            { icon: 8, yes: true, fact: '裸露的铁丝能导电，弯成回形针也一样。' },
            { icon: 3, yes: false, fact: '橡胶不容易导电。电线外面常有一层这样的绝缘材料。' },
            { icon: 5, yes: false, fact: '干软木不容易导电，灯没有亮。' },
            { icon: 7, yes: true, fact: '这把铁勺能导电，接好后小灯亮了。' }
        ]
    }
];
