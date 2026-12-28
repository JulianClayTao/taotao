// 题形中的点是眼位，# 是守方棋。外围自动补一圈守子和一圈封锁子，角题紧贴棋盘边缘。
export const goPuzzles = [
    { name: '收气提子', shape: ['.'], moves: 1, tip: '被包围的白棋只剩最后一口气。' },
    {
        name: '直三做活',
        shape: ['...'],
        save: true,
        moves: 1,
        tip: '占据中间的要点，把直三分成两个独立的眼。'
    },
    {
        name: '曲三生根',
        shape: ['..', '.#'],
        save: true,
        white: true,
        moves: 1,
        tip: '弯曲的眼形也有中心，补在转角能隔开两眼。'
    },
    { name: '直三点杀', shape: ['...'], moves: 2, tip: '攻守同形，先占守方做眼的要点。' },
    {
        name: '角上曲三',
        shape: ['#.', '..'],
        white: true,
        corner: true,
        moves: 2,
        tip: '封住转弯处，再收尽对手最后一口气。'
    },
    {
        name: '丁四破眼',
        shape: ['#.#', '...'],
        moves: 4,
        tip: '从三条分支的交点打入，不让对方把眼位隔开。'
    },
    {
        name: '方四紧气',
        shape: ['..', '..'],
        white: true,
        moves: 4,
        tip: '方四没有两个独立的眼。贴住对方刚下的子，压缩眼位。'
    },
    {
        name: '刀五入腹',
        shape: ['..#', '...'],
        moves: 3,
        tip: '先占腹心，再观察对手缩小后的眼形，始终压住要点。'
    }
];
