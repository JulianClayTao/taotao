// 专属战书使用独立的开局和计分栏，老战书与每日轮换的索引保持不变。
export const legends = {
    kingdoms: [
        {
            name: '看破粮道',
            brief: '关羽 · 经典 · 先手',
            mode: 'classic',
            hero: '关羽',
            goal: '至少一次用军策克制对手'
        },
        {
            name: '后发制人',
            brief: '曹操 · 军争 · 后手',
            hero: '曹操',
            setup: { side: 1 },
            goal: '至少两次克制对手'
        },
        {
            name: '三策齐备',
            brief: '诸葛亮 · 军争 · 先手',
            hero: '诸葛亮',
            goal: '让三种军策都生效过，含同策'
        }
    ],
    werewolf: [
        {
            name: '初夜留声',
            brief: '巡夜人 · 无警长',
            setup: { role: '巡夜人', badge: false },
            goal: '公开至少一组巡查结果'
        },
        {
            name: '假面之下',
            brief: '狼人 · 警长竞选',
            setup: { role: '狼人', badge: true },
            goal: '冒认巡夜人，公开至少一组伪证'
        },
        {
            name: '影随形',
            brief: '巡夜人 · 警长竞选',
            setup: { role: '巡夜人', badge: true },
            goal: '串联私查推导出一组未直接比对的关系'
        }
    ],
    xiangqi: [
        {
            name: '双翼渡河',
            brief: '执红 · 两兵已过河',
            setup: { opening: 0 },
            goal: '两手内送两兵突破'
        },
        {
            name: '炮火掩护',
            brief: '执黑 · 双方兵卒压境',
            setup: { opening: 1, side: 1 },
            goal: '抢先完成双卒突破'
        },
        {
            name: '飞马守关',
            brief: '执红 · 马兵对决',
            setup: { opening: 2 },
            goal: '三手以内完成双兵突破'
        }
    ],
    chess: [
        {
            name: '一步登丘',
            brief: '执白 · 兵掩侧翼',
            setup: { opening: 0 },
            goal: '第一手即让白王登顶'
        },
        {
            name: '避开象线',
            brief: '执黑 · 斜线封锁',
            setup: { opening: 1, side: 1 },
            goal: '三手以内登顶'
        },
        { name: '铁骑护驾', brief: '执白 · 中心争夺', setup: { opening: 2 }, goal: '四手以内登顶' }
    ],
    junqi: [
        {
            name: '初探营门',
            brief: '明棋 · 发现渗透路线',
            setup: { open: true },
            goal: '至少送达两座敌营'
        },
        {
            name: '密信三封',
            brief: '暗棋 · 分路投递',
            setup: { open: false },
            goal: '向三座不同的敌营送信'
        },
        {
            name: '截断归途',
            brief: '暗棋 · 攻防两线',
            setup: { open: false },
            goal: '让对方最多送达一座营'
        }
    ],
    gomoku: [
        {
            name: '双星填空',
            brief: '执黑 · 找到同一线上的两点',
            setup: { opening: 0 },
            goal: '两子内连六'
        },
        {
            name: '斜月成弦',
            brief: '执白 · 攻守取舍',
            setup: { opening: 1, side: 1 },
            goal: '两子内沿斜线连六'
        },
        {
            name: '三线齐发',
            brief: '执黑 · 以一点连三路',
            setup: { opening: 2 },
            goal: '四子以内连六'
        }
    ],
    go: [
        {
            name: '留一口气',
            brief: '九路执黑 · 三选一',
            setup: { size: 9, opening: 0 },
            goal: '获胜后自己仍有至少一处合法落点'
        },
        {
            name: '白棋藏锋',
            brief: '九路执白 · 争夺边线',
            setup: { size: 9, opening: 1, side: 1 },
            goal: '获胜后自己仍有至少一处合法落点'
        },
        {
            name: '寸土不让',
            brief: '九路执黑 · 唯一胜着',
            setup: { size: 9, opening: 2 },
            goal: '获胜后自己仍有至少两处合法落点'
        }
    ]
};

export const legendBoards = {
    xiangqi: [
        '3aka3/9/9/9/P1P6/4P4/9/9/9/3AKA3 w - - 0 1',
        '3aka3/9/7c1/9/4P1P2/2p1p3p/9/1C7/9/3AKA3 b - - 0 1',
        '3aka3/9/2n6/9/2P6/4P1P1p/9/6N2/9/3AKA3 w - - 0 1'
    ],
    chess: [
        '6k1/6pp/8/8/8/2K5/PP6/8 w - - 0 1',
        '8/1pp5/6k1/8/8/1K6/3B2PP/8 b - - 0 1',
        '8/8/4nk2/8/8/5N2/2K3P1/8 w - - 0 1'
    ],
    gomoku: [
        { black: 'F8 G8 J8 K8 E9', white: 'D4 D5 D6 G9 G10 J10' },
        { black: 'F4 G4 H4 I4 C6 K9 L12', white: 'E5 F6 G7 I9 I11 M5' },
        { black: 'F8 G8 I8 H6 H7 H9 F6 G7 I9', white: 'B6 C7 C10 D5 E5 E12 K11 L7 L10 M8' }
    ],
    // 每局都由合法的交替落子生成，禁提终盘的候选并集分别为 4、6、7。
    go: [
        {
            black: 'A9 B9 E9 J9 B8 C8 D8 G8 H8 J8 D7 E7 F7 J7 E6 F6 H6 J6 F5 G5 H5 J5 B4 F4 H4 J4 A3 B3 D3 E3 H3 E2 G2 J2 B1 F1',
            white: 'C9 F9 G9 H9 A8 E8 A7 B7 C7 G7 H7 A6 B6 C6 D6 A5 B5 C5 D5 E5 A4 C4 D4 E4 G4 C3 A2 C2 D2 H2 A1 C1 D1 E1 H1 J1'
        },
        {
            black: 'D9 E9 H9 J9 B8 C8 F8 G8 J8 C7 D7 E7 G7 J7 D6 G6 J6 A5 E5 A4 C4 D4 E4 F4 H4 A3 B3 C3 D3 F3 B2 E2 C1 F1 G1',
            white: 'A9 B9 C9 G9 A8 D8 H8 A7 B7 F7 A6 C6 E6 F6 H6 D5 F5 G5 J5 B4 G4 G3 H3 J3 A2 C2 D2 F2 H2 J2 A1 E1 H1 J1'
        },
        {
            black: 'E9 F9 H9 H8 A7 D7 F7 G7 H7 J7 A6 D6 E6 J6 A5 C5 E5 F5 G5 B4 C4 D4 E4 F4 J4 E3 F3 G3 C2 D2 G2 H2 E1 G1 H1',
            white: 'A9 B9 C9 D9 J9 A8 B8 D8 E8 F8 G8 B7 C7 E7 B6 C6 H6 J5 A4 G4 A3 B3 C3 D3 H3 J3 A2 B2 F2 J2 A1 B1 C1 F1 J1'
        }
    ]
};
