// 每组按实践课排序。地图站号从 0 开始，纸车站牌在界面上从 1 开始。
export const townTasks = {
    pinhole: [
        { distance: 4, screen: 2, start: [4, 1], locked: true },
        { distance: 4, screen: 5, start: [4, 1], locked: true },
        { distance: 3, screen: 3, start: [4, 1], locked: false },
        { distance: 5, screen: 2, start: [4, 1], locked: false },
        { distance: 3, screen: 5, start: [4, 1], locked: false },
        { distance: 2, screen: 5, start: [4, 1], locked: false }
    ],
    bend: [
        { angle: 2, depth: 2, glass: 0, start: [1, 2, 0], level: 0, samples: [] },
        {
            angle: 3,
            depth: 3,
            glass: 0,
            start: [1, 3, 0],
            level: 1,
            samples: [
                [0, 3, 0],
                [3, 3, 0]
            ]
        },
        {
            angle: 4,
            depth: 2,
            glass: 0,
            start: [1, 3, 0],
            level: 2,
            samples: [
                [2, 2, 0],
                [4, 2, 0]
            ]
        },
        {
            angle: 2,
            depth: 5,
            glass: 1,
            start: [1, 3, 0],
            level: 3,
            samples: [
                [3, 2, 0],
                [3, 4, 0]
            ]
        },
        {
            angle: 3,
            depth: 4,
            glass: 1,
            start: [1, 3, 0],
            level: 4,
            samples: [
                [3, 4, 0],
                [3, 4, 1]
            ]
        },
        {
            angle: 4,
            depth: 5,
            glass: 1,
            start: [1, 3, 0],
            level: 5,
            samples: [
                [4, 3, 0],
                [4, 5, 0],
                [4, 3, 1]
            ]
        }
    ],
    gel: [
        { target: [1], start: [0, 0, 0] },
        { target: [3], start: [0, 0, 0] },
        { target: [6, 1], start: [0, 0, 0, 0, 0, 0] },
        { target: [5, 6], start: [0, 0, 0, 0, 0, 0] },
        { target: [7, 3, 4], start: [0, 0, 0, 0, 0, 0, 0, 0, 0] },
        { target: [5, 6, 3], start: [0, 0, 0, 0, 0, 0, 0, 0, 0] }
    ],
    vista: [
        { depth: 1, travel: 2, start: [1, 1], locked: true },
        { depth: 1, travel: 3, start: [1, 1], locked: true },
        { depth: 2, travel: 3, start: [2, 1], locked: false },
        { depth: 3, travel: 2, start: [3, 1], locked: false },
        { depth: 2, travel: 4, start: [2, 1], locked: false },
        { depth: 1, travel: 4, start: [2, 1], locked: false }
    ],
    reel: [
        { start: [0, 0, 0], stars: [null, 1, null], step: 1, fence: [] },
        { start: [0, 0, 0, 0, 0], stars: [null, null, 2, null, null], step: 1, fence: [] },
        { start: [0, 0, 0, 0, 0], stars: [null, null, 3, null, null], step: 2, fence: [1, 3] },
        {
            start: [0, 0, 0, 0, 0, 0],
            stars: [null, null, 3, 3, null, null],
            step: 2,
            fence: [1, 4]
        },
        {
            start: [0, 0, 0, 0, 0, 0, 0],
            stars: [null, null, 2, null, 0, 1, null],
            step: 1,
            fence: [2]
        },
        {
            start: [0, 0, 0, 0, 0, 0, 0, 0],
            stars: [null, null, 3, null, 0, null, 2, null],
            step: 2,
            fence: [1, 3, 5]
        }
    ],
    spokes: [
        { diameter: 2, half: 2, start: [2, 1], locked: true },
        { diameter: 2, half: 3, start: [2, 1], locked: true },
        { diameter: 3, half: 4, start: [2, 1], locked: false },
        { diameter: 4, half: 4, start: [2, 1], locked: false },
        { diameter: 5, half: 5, start: [2, 1], locked: false },
        { diameter: 5, half: 6, start: [2, 1], locked: false }
    ],
    rail: [
        { start: [0, 0, 0], order: [2], auto: false },
        { start: [0, 0, 0], order: [3], auto: false },
        { start: [0, 0, 0], order: [4], auto: false },
        { start: [0, 0, 0], order: [2, 3], auto: true },
        { start: [0, 0, 0], order: [4, 1, 3], auto: true },
        { start: [1, 0, 0], order: [2, 4, 1, 3], auto: true }
    ],
    cross: [
        { flow: '蓝橙', cap: 1, start: [0, 0] },
        { flow: '橙蓝蓝', cap: 1, start: [0, 0, 0] },
        { flow: '双蓝橙空', cap: 2, start: [0, 0, 0, 0] },
        { flow: '双橙蓝蓝空', cap: 2, start: [0, 0, 0, 0, 0] },
        { flow: '双双空橙蓝空', cap: 2, start: [0, 0, 0, 0, 0, 0] },
        { flow: '双蓝双空橙双空空', cap: 2, start: [0, 0, 0, 0, 0, 0, 0, 0] }
    ],
    bus: [
        { waiting: [1, 1], to: [2, 2], cap: 2, goal: 2, start: [0, 0] },
        { waiting: [2, 1, 1], to: [2, 2, 3], cap: 2, goal: 3, start: [0, 0, 0] },
        { waiting: [2, 2, 2], to: [2, 3, 3], cap: 3, goal: 5, start: [0, 0, 0] },
        { waiting: [3, 2, 2, 2], to: [4, 2, 3, 4], cap: 3, goal: 7, start: [0, 0, 0, 0] },
        { waiting: [3, 2, 2, 3, 2], to: [2, 3, 5, 4, 5], cap: 3, goal: 8, start: [0, 0, 0, 0, 0] },
        {
            waiting: [3, 2, 3, 2, 3, 3],
            to: [3, 2, 4, 5, 5, 6],
            cap: 4,
            goal: 13,
            start: [0, 0, 0, 0, 0, 0]
        }
    ],
    metro: [
        {
            edges: [
                [0, 1, 2],
                [1, 3, 2],
                [0, 2, 4],
                [2, 3, 2]
            ],
            start: [0],
            limit: 4
        },
        {
            edges: [
                [0, 1, 4],
                [1, 3, 1],
                [0, 2, 2],
                [2, 3, 2],
                [1, 2, 2]
            ],
            start: [0],
            limit: 4
        },
        {
            edges: [
                [0, 1, 2],
                [1, 3, 5],
                [0, 2, 5],
                [2, 3, 1],
                [1, 2, 1]
            ],
            start: [0],
            limit: 4
        },
        {
            edges: [
                [0, 1, 4],
                [1, 3, 1],
                [0, 2, 2],
                [2, 3, 5],
                [1, 2, 1]
            ],
            start: [0],
            limit: 4
        },
        {
            edges: [
                [0, 1, 2],
                [1, 3, 4],
                [0, 2, 6],
                [2, 3, 2],
                [1, 2, 3]
            ],
            start: [0],
            limit: 7,
            via: 2
        },
        {
            start: [0],
            edges: [
                [0, 1, 3],
                [0, 2, 2],
                [1, 2, 1],
                [1, 3, 2],
                [2, 4, 4],
                [3, 4, 1],
                [3, 5, 4],
                [4, 5, 1]
            ],
            limit: 7,
            via: 1
        }
    ]
};
