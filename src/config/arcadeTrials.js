// 每款三封固定战书。每日战书沿用关卡目标，按本地日期轮换并固定当日开局。
export const trials = {
    kingdoms: [
        {
            name: '双翼归航',
            brief: '赵云与华佗 · 军争',
            hero: '赵云',
            setup: { partner: '华佗' },
            goal: '两位赤翼武将都存活'
        },
        {
            name: '火借东风',
            brief: '周瑜与陆逊 · 经典',
            mode: 'classic',
            hero: '周瑜',
            setup: { partner: '陆逊' },
            goal: '至少发动一次借风'
        },
        {
            name: '百步破阵',
            brief: '黄忠与太史慈 · 军争',
            hero: '黄忠',
            setup: { partner: '太史慈' },
            goal: '在第 9 轮结束前击破守将'
        }
    ],
    werewolf: [
        {
            name: '碑下密语',
            brief: '守墓人 · 无警长',
            setup: { role: '守墓人', badge: false },
            goal: '公开至少一条真实墓讯'
        },
        {
            name: '月下追猎',
            brief: '狼王 · 有警长',
            setup: { role: '狼王', badge: true },
            goal: '获胜时至少两名狼队成员在场'
        },
        {
            name: '长夜明灯',
            brief: '预言家 · 有警长',
            setup: { role: '预言家', badge: true },
            goal: '亲自查验出至少一名狼人'
        }
    ],
    xiangqi: [
        {
            name: '探路先锋',
            brief: '执红 · 先手',
            setup: { side: 0 },
            goal: '吃掉至少两枚未揭开的暗子'
        },
        {
            name: '黑水奇兵',
            brief: '执黑 · 后手',
            setup: { side: 1 },
            goal: '获胜时仍有三枚己方暗子'
        },
        { name: '破关斩将', brief: '执红 · 速胜', setup: { side: 0 }, goal: '在己方 32 手以内取胜' }
    ],
    chess: [
        {
            name: '主教出击',
            brief: '白方 · 双王兵开局',
            setup: { side: 0, opening: 0 },
            goal: '对方将军至多一次'
        },
        {
            name: '城下突围',
            brief: '黑方 · 西班牙开局',
            setup: { side: 1, opening: 1 },
            goal: '累计三次将军取胜'
        },
        {
            name: '静默王座',
            brief: '白方 · 西西里防御',
            setup: { side: 0, opening: 2 },
            goal: '不被将军'
        }
    ],
    junqi: [
        {
            name: '轨道先锋',
            brief: '明棋 · 8 分',
            setup: { open: true, points: 8 },
            goal: '结算时控制至少三个据点'
        },
        {
            name: '雾中电报',
            brief: '暗棋 · 12 分',
            setup: { open: false, points: 12 },
            goal: '领先敌方至少 3 分'
        },
        {
            name: '两翼齐飞',
            brief: '暗棋 · 18 分',
            setup: { open: false, points: 18 },
            goal: '红金两军都在场'
        }
    ],
    gomoku: [
        {
            name: '双珠入网',
            brief: '执黑 · 中腹试探',
            setup: { side: 0, opening: 0 },
            goal: '至少夹吃一对'
        },
        {
            name: '白刃反攻',
            brief: '执白 · 侧翼争先',
            setup: { side: 1, opening: 1 },
            goal: '让对手最多夹吃一对'
        },
        {
            name: '五曜交锋',
            brief: '执黑 · 十子交错',
            setup: { side: 0, opening: 2 },
            goal: '至少夹吃两对'
        }
    ],
    go: [
        {
            name: '一气决胜',
            brief: '9 路黑先 · 先提 1 子',
            setup: { side: 0, size: 9, goal: 1 },
            goal: '在己方 18 手以内取胜'
        },
        {
            name: '星阵奇袭',
            brief: '13 路白先 · 黑置 3 子',
            setup: { side: 1, size: 13, goal: 3, handicap: 3 },
            goal: '提满 3 子且对手未提子'
        },
        {
            name: '松间合围',
            brief: '19 路黑先 · 先提 5 子',
            setup: { side: 0, size: 19, goal: 5 },
            goal: '提满 5 子并领先至少 3 子'
        }
    ]
};

export const checkOpenings = [
    ['e4', 'e5', 'Bc4', 'Nc6'],
    ['e4', 'e5', 'Nf3', 'Nc6', 'Bb5'],
    ['e4', 'c5', 'Nf3', 'd6', 'd4', 'cxd4', 'Nxd4', 'Nf6']
];

export const pairOpenings = [
    { black: 'H8 G7', white: 'I8 J8' },
    { black: 'H8 G7 G8', white: 'I8 J9' },
    { black: 'H8 I8 G7 H9 G9', white: 'F7 H7 J9 I7 F8' }
];

// 每日开局按三档难度成组排列。三将局的预置着法不含将军，两种落子棋的计分从图示局面开始。
export const dailyOpenings = {
    chess: [
        ['e4', 'e5', 'Nf3', 'Nc6', 'Bc4', 'Bc5'],
        ['e4', 'e5', 'Nf3', 'Nc6', 'Bb5', 'a6', 'Ba4'],
        ['e4', 'c5', 'Nf3', 'Nc6', 'd4', 'cxd4', 'Nxd4', 'g6'],
        ['e4', 'e5', 'Bc4', 'Nf6', 'd3', 'Bc5'],
        ['e4', 'e5', 'Nf3', 'Nc6', 'Bb5', 'Nf6', 'O-O'],
        ['e4', 'c5', 'Nc3', 'Nc6', 'g3', 'g6', 'Bg2', 'Bg7'],
        ['e4', 'e5', 'Nf3', 'Nf6', 'Bc4', 'Nc6'],
        ['e4', 'e5', 'Nf3', 'Nc6', 'Bb5', 'a6', 'Ba4', 'Nf6', 'O-O'],
        ['e4', 'c5', 'Nf3', 'e6', 'd4', 'cxd4', 'Nxd4', 'a6'],
        ['e4', 'e5', 'Bc4', 'Bc5', 'c3', 'Nf6'],
        ['e4', 'e5', 'Nf3', 'Nc6', 'Bb5', 'd6', 'd4'],
        ['e4', 'c5', 'Nf3', 'd6', 'd4', 'cxd4', 'Nxd4', 'Nf6', 'Nc3', 'a6']
    ],
    gomoku: [
        { black: 'H8 I7 F8', white: 'H7 G6 J8' },
        { black: 'G7 H8 I9 H7', white: 'G9 H6 K8' },
        { black: 'H8 I9 H6 J6 G9', white: 'I8 G7 H9 J8 F6' },
        { black: 'H8 I9 G8', white: 'I8 H7 J7' },
        { black: 'H8 H9 I8 F6', white: 'H7 I10 F7' },
        { black: 'G7 G9 H8 J9 K8', white: 'G8 H7 I7 I9 J8' },
        { black: 'H8 G7 I8', white: 'I7 H9 I9' },
        { black: 'H8 H9 G7 F8', white: 'G9 J9 I8' },
        { black: 'H8 H7 G7 F9 I9', white: 'G8 H9 J9 I7 J8' },
        { black: 'H8 I8 H6', white: 'G8 J7 I9' },
        { black: 'H8 J9 I8 I9', white: 'G7 J8 H10' },
        { black: 'H8 I7 H6 I9 K9', white: 'I8 G7 G8 J9 J6' }
    ],
    go: [
        { black: 'D5 E4 E6', white: 'E5 F5 F6' },
        { black: 'F7 G6 H7', white: 'G7 H6 F8' },
        { black: 'P14 Q12 P12 Q13 Q10', white: 'P13 O13 P11 R11 Q11' },
        { black: 'C3 D4 F4', white: 'D3 E3 E5' },
        { black: 'D9 F9 E7', white: 'E9 E10 D8' },
        { black: 'C6 D5 E4 F5 F6', white: 'D6 E6 E5 G5 G7' },
        { black: 'F6 D6 E7 B4', white: 'E6 D7 C5 G6' },
        { black: 'G4 F5 E6 H6', white: 'F4 G5 G6 J7' },
        { black: 'H10 J10 L9 L11 K12', white: 'K10 J11 L10 M11 M9' },
        { black: 'E5 D6 D4 F5', white: 'D5 C5 E4 F3' },
        { black: 'H8 K9 K8 L7', white: 'J8 J9 H7 K7' },
        { black: 'D16 E15 E13 G14 H15', white: 'E16 F15 F14 D13 H14' }
    ]
};
