// 足迹、花圃和地图坐标从左上开始，逐行编号。喙和食物共用编号，书架线索第三项表示紧挨。
export const fieldTasks = {
    meadow: [
        { plot: '0..1..0.', mark: '*' },
        { plot: '1.0..10.1', mark: '1' },
        { plot: '021..120.1..', mark: '2' },
        { plot: '.2.01120.1.2', mark: '0' },
        { plot: '.2120.21201.', mark: '1' },
        { plot: '..120210.212', mark: '2' }
    ],
    prints: [
        { trail: '010101', holes: [3] },
        { trail: '220220', holes: [2, 4] },
        { trail: '012012', holes: [1, 5] },
        { trail: '01210121', holes: [2, 3, 4] },
        { trail: '110220110220', holes: [1, 3, 8] },
        { trail: '001212001212', holes: [0, 3, 7, 10] }
    ],
    beak: [
        { food: '01' },
        { food: '21' },
        { food: '120' },
        { food: '2021' },
        { food: '12001' },
        { food: '212010' }
    ],
    leap: [
        { pond: 'S.oF', limit: 2 },
        { pond: 'S~.oF', limit: 2 },
        { pond: 'S.o~~F', limit: 2 },
        { pond: 'S~o.~o.F', limit: 3 },
        { pond: 'S.o.~.o~F', limit: 4 },
        { pond: 'S~~o.oo~~F', limit: 4 }
    ],
    flock: [
        { fuel: 3, cost: [2, 2], food: [2], limit: 1 },
        { fuel: 4, cost: [1, 2, 2], food: [0, 2], limit: 1 },
        { fuel: 4, cost: [3, 2, 2], food: [3, 4], limit: 1 },
        { fuel: 5, cost: [2, 2, 4, 2], food: [2, 4, 3], limit: 2 },
        { fuel: 6, cost: [1, 4, 1, 3, 2], food: [4, 3, 2, 3], limit: 2 },
        { fuel: 6, cost: [3, 1, 3, 2, 3], food: [2, 4, 5, 3], limit: 2 }
    ],
    weigh: [
        { size: 2, heavy: 1 },
        { size: 3, heavy: 2 },
        { size: 4, heavy: 0 },
        { size: 6, heavy: 3 },
        { size: 8, heavy: 7 },
        { size: 9, heavy: 4 }
    ],
    ink: [
        { bands: ['1', '3', '5'], sample: 1 },
        { bands: ['14', '2', '25'], sample: 2 },
        { bands: ['24', '14', '15'], sample: 0 },
        { bands: ['134', '135', '234'], sample: 1 },
        { bands: ['235', '245', '135'], sample: 2 },
        { bands: ['1245', '1235', '2345'], sample: 0 }
    ],
    stencil: [
        { top: '1111000000000000', bottom: '1000100010001000', turns: [2, 0] },
        { top: '1100110000000000', bottom: '1010101001010101', turns: [2, 0] },
        { top: '1111000011110000', bottom: '1100010001000100', turns: [1, 1] },
        { top: '1111100010001000', bottom: '1100011011000001', turns: [2, 1] },
        { top: '1100101000111100', bottom: '1011001110101000', turns: [3, 2] },
        { top: '1110101101100101', bottom: '1010111100011011', turns: [2, 3] }
    ],
    locate: [
        { width: 3, spot: 1, posts: [0, 2] },
        { width: 3, spot: 5, posts: [0, 6] },
        { width: 4, spot: 13, posts: [0, 3] },
        { width: 4, spot: 6, posts: [12, 15] },
        { width: 4, spot: 9, posts: [3, 12, 15] },
        { width: 5, spot: 8, posts: [0, 24, 20] }
    ],
    shelf: [
        {
            size: 3,
            rules: [
                [2, 1],
                [1, 0]
            ]
        },
        {
            size: 3,
            rules: [
                [1, 0],
                [1, 2]
            ]
        },
        {
            size: 4,
            rules: [
                [0, 1],
                [2, 3],
                [3, 0]
            ]
        },
        {
            size: 4,
            rules: [
                [1, 2, 1],
                [3, 1],
                [2, 0]
            ]
        },
        {
            size: 5,
            rules: [
                [0, 3],
                [1, 2, 1],
                [2, 0],
                [4, 1]
            ]
        },
        {
            size: 5,
            rules: [
                [1, 3, 1],
                [4, 1],
                [3, 0],
                [2, 4, 1]
            ]
        }
    ]
};
