// 使用与棋盘一致的 A1–O15 坐标，固定题面只指定第一处战术要点。
export const gomokuPuzzles = [
    {
        name: '一线贯通',
        black: 'F8 G8 I8 J8',
        white: 'E8 K8 F6 J6',
        moves: 1,
        first: 'H8',
        tip: '两段同色棋之间只差一个交叉点。'
    },
    {
        name: '飞渡斜桥',
        black: 'E11 K5 F7 K10 C6',
        white: 'F10 G9 I7 J6',
        side: 1,
        moves: 1,
        first: 'H8',
        tip: '两端被堵时，注意斜线中间的断点。'
    },
    {
        name: '两翼齐飞',
        black: 'F8 G8 H8',
        white: 'C3 F5 I5',
        moves: 2,
        first: 'I8',
        tip: '延长横向活三，留下两个成五点。'
    },
    {
        name: '补断成四',
        black: 'C8 D10 J7 K6',
        white: 'E5 F6 H8',
        side: 1,
        moves: 2,
        first: 'G7',
        tip: '把斜线的跳三接起来，迫使对方顾此失彼。'
    },
    {
        name: '十字双杀',
        black: 'F8 G8 I8 H6 H7 H9',
        white: 'E8 H5 E5 J6 C5 C10',
        moves: 2,
        first: 'H8',
        tip: '两条冲四共用一个交点，下一手必有一路可以成五。'
    },
    {
        name: '蝶翼交错',
        black: 'D4 D12 C7 B4 M11 H3 E13',
        white: 'E5 F6 G7 E11 F10 G9',
        side: 1,
        moves: 2,
        first: 'H8',
        tip: '两组斜线在同一点延长，两边外侧都有胜点。'
    },
    {
        name: '先手连攻',
        black: 'F8 G8 I8 H7 H9',
        white: 'E8 B5 K6 C14 D12',
        moves: 3,
        first: 'H8',
        tip: '先横向冲四迫使对方堵截，再沿纵线形成活四。'
    },
    {
        name: '绝处反击',
        black: 'D8 E8 F8 G8 L12 D4 F4',
        white: 'C8 I9 J10 K11 H7 H9',
        side: 1,
        moves: 3,
        first: 'H8',
        tip: '必须先堵黑方的冲四，借斜线反击，再转到纵线。'
    }
];
