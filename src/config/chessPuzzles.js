// 坐标沿用两套规则引擎的 FEN。首着用于引导，通关只看实际将死（象棋也可困毙）。
export const chessPuzzles = {
    xiangqi: [
        {
            name: '双车错',
            fen: '3k5/5R3/3a5/2R6/9/9/9/9/9/5K3 w',
            first: 'c6c9',
            moves: 1,
            tip: '两车分守两条横线，封住退路。'
        },
        {
            name: '铁门闩',
            fen: '4k4/9/9/9/9/1r7/1p7/c8/9/5K3 b',
            first: 'b4f4',
            moves: 1,
            tip: '借将帅不能照面的牵制，用车封住底线。'
        },
        {
            name: '借马架炮',
            fen: '1C2k4/9/1N2Na3/9/9/9/9/9/9/4K4 w',
            first: 'b7c9',
            moves: 1,
            tip: '让马同时充当炮架，封锁将门。'
        },
        {
            name: '重炮叩关',
            fen: '5k3/9/9/5c3/6n2/9/c8/9/4AK3/9 b',
            first: 'a3f3',
            moves: 1,
            tip: '双炮同列，前炮为后炮架桥。'
        },
        {
            name: '回马一击',
            fen: '4k4/9/9/9/9/9/9/n2A5/r8/3K5 b',
            first: 'a1a0',
            moves: 2,
            tip: '车压底线引出帅，再找马的将军点。'
        },
        {
            name: '小兵过河',
            fen: '1R7/3k5/N4P3/9/9/9/9/9/9/5K3 w',
            first: 'a7c6',
            moves: 2,
            tip: '先用马将军，按将的退路调动过河兵。'
        },
        {
            name: '横车拦关',
            fen: '5k3/9/9/9/9/9/8p/9/4K4/3n2r2 b',
            first: 'd0c2',
            moves: 2,
            tip: '退马让开车路，既能守底又能截击。'
        },
        {
            name: '三路截击',
            fen: '9/4k4/9/6R2/3N5/9/9/9/9/5K3 w',
            first: 'd5c7',
            moves: 2,
            tip: '先让马控制九宫要点，再用车追击。'
        }
    ],
    chess: [
        {
            name: '角落封王',
            fen: '1kB5/8/8/3Q4/K7/8/8/8 w',
            first: 'd5b7',
            moves: 1,
            tip: '让后贴近黑王，注意象的保护范围。'
        },
        {
            name: '车象合围',
            fen: '8/8/8/8/3b4/2k5/5r2/2K5 b',
            first: 'f2f1',
            moves: 1,
            tip: '象封住斜线，车负责横线。'
        },
        {
            name: '升变之路',
            fen: '7k/P4K2/6B1/8/8/8/8/8 w',
            first: 'a7a8q',
            moves: 1,
            tip: '在底线升变，选能控制整排格子的棋子。'
        },
        {
            name: '马守后攻',
            fen: '8/8/8/8/3k4/2qn2P1/8/1K6 b',
            first: 'c3b2',
            moves: 1,
            tip: '寻找受马保护、又紧贴白王的格子。'
        },
        {
            name: '闪击',
            fen: 'k7/8/8/K7/Q7/8/8/8 w',
            first: 'a5b6',
            moves: 2,
            tip: '移开白王，露出后对底线的攻击。'
        },
        {
            name: '骑士跃击',
            fen: '8/8/8/1r6/k4p2/8/K7/3n4 b',
            first: 'd1c3',
            moves: 2,
            tip: '用马把白王赶向角落，再启动车。'
        },
        {
            name: '斜线封锁',
            fen: '1k6/4B3/2K5/6R1/5p2/8/8/8 w',
            first: 'e7d6',
            moves: 2,
            tip: '象先将军，车根据王的退路调整攻击线。'
        },
        {
            name: '天罗地网',
            fen: '8/7k/8/2Q5/1R3K2/8/8/8 w',
            first: 'b4b7',
            moves: 2,
            tip: '车将军分割棋盘，后在另一翼封口。'
        }
    ]
};

export const oddsPieces = {
    knight: { label: '单马', files: ['b'] },
    cannon: { label: '单炮', files: ['b'], rank: 2 },
    rook: { label: '单车', files: ['a'] },
    knights: { label: '双马', files: ['b', 'h'] },
    major: { label: '车马', files: ['a', 'b'] }
};

export const timeControls = {
    blitz: { label: '1 分钟', minutes: 1, bonus: 0 },
    quick: { label: '3 + 2 秒', minutes: 3, bonus: 2 },
    rapid: { label: '5 分钟', minutes: 5, bonus: 0 },
    long: { label: '10 + 5 秒', minutes: 10, bonus: 5 }
};
