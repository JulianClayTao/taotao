import { siteTasks } from './siteTasks.js';
import { townTasks } from './townTasks.js';
import { fieldTasks } from './fieldTasks.js';
import { studioTasks } from './studioTasks.js';

// 星图和火星车地图从左上角起，按行从 0 编号。每个主题的六关依次对应六项实践。
export const expeditions = {
    rover: [
        { map: ['....', 'S*.F', '....'], limit: 5 },
        { map: ['.*..', 'S#.F', '....'], limit: 6 },
        { map: ['..*F', '.#..', 'S*.#'], limit: 7 },
        { map: ['*..#', '.##F', 'S.*.'], limit: 10 },
        { map: ['*..#F', '.##..', 'S..*.'], limit: 10 },
        { map: ['..#*F', '*...#', '.#.*.', 'S..#.'], limit: 11 }
    ],
    // 位移单位为 30，太阳半径 52，圆卡半径 38 或 64。
    eclipse: [
        { start: [-4, 0], goals: ['偏食'] },
        { start: [-2, 0], goals: ['分开'] },
        { start: [-2, 0], goals: ['环食', '全食'] },
        { start: [0, 1], goals: ['偏食', '分开'] },
        { start: [3, 1], goals: ['全食', '环食', '偏食'] },
        { start: [-4, 1], goals: ['偏食', '全食', '环食', '分开'] }
    ],
    // 每块板的能量、初始电量、电池上限、夜间计划用量和要留下的格数。
    solar: [
        { panels: [1, 1, 1], initial: 0, cap: 4, night: 1, goals: [1] },
        { panels: [1, 2, 1], initial: 0, cap: 4, night: 2, goals: [2] },
        { panels: [2, 2, 1], initial: 1, cap: 6, night: 3, goals: [2, 0] },
        { panels: [1, 3, 2, 2], initial: 1, cap: 6, night: 2, goals: [4, 1] },
        { panels: [3, 2, 1, 3], initial: 2, cap: 8, night: 4, goals: [0, 4, 2] },
        { panels: [2, 4, 3, 1], initial: 1, cap: 9, night: 5, goals: [3, 1, 4] }
    ],
    // 下降时间按面积与载荷之比的平方根缩放。1 为同时到达，0 先到，2 后到。
    chute: [
        { start: [2, 1], blue: [2, 1], goals: [0] },
        { start: [1, 1], blue: [1, 1], goals: [2] },
        { start: [1, 2], blue: [2, 1], goals: [1, 0] },
        { start: [1, 1], blue: [2, 2], goals: [2, 1] },
        { start: [3, 1], blue: [2, 3], goals: [0, 1, 2] },
        { start: [1, 2], blue: [3, 2], goals: [2, 0, 1] }
    ],
    stars: [
        { path: [4, 5, 6, 2], turn: 0 },
        { path: [0, 5, 2, 7, 11], turn: 0 },
        { path: [1, 5, 9, 10, 7], turn: 1 },
        { path: [12, 4, 6, 11, 15, 13], turn: 3 },
        { path: [0, 1, 6, 7, 11, 10, 14], turn: 2 },
        { path: [12, 8, 5, 2, 7, 11, 10, 14], turn: 1 }
    ],
    // 水面分为低、中、高三档，每次通过闸门后自动关闭。多航次关卡由同一艘船折返。
    canal: [
        { level: 0, from: 0, height: 1, trips: 1 },
        { level: 0, from: 0, height: 2, trips: 1 },
        { level: 2, from: 1, height: 2, trips: 1 },
        { level: 2, from: 0, height: 2, trips: 1 },
        { level: 0, from: 0, height: 1, trips: 2 },
        { level: 0, from: 1, height: 2, trips: 2 }
    ],
    // 探头每拍走一格。多目标依次在不同测点探测，水深只在回波之后揭示。
    echo: [
        { goals: [2] },
        { goals: [4] },
        { goals: [3, 5] },
        { goals: [4, 2] },
        { goals: [5, 3, 6] },
        { goals: [5, 2, 5] }
    ],
    beacon: [
        { signal: '1010' },
        { signal: '11010' },
        { signal: '100', repeat: 2 },
        { signal: '101100', reverse: true },
        { signal: '1101', repeat: 2 },
        { signal: '00101101', reverse: true }
    ],
    // 两边各四个货位，可选负数为左、正数为右。金锁标出预装箱。
    cargo: [
        { fixed: [-2], count: 2 },
        { fixed: [3], count: 2 },
        { fixed: [3], count: 3 },
        { fixed: [-1, 4], count: 4 },
        { fixed: [-2], count: 4, score: 5 },
        { fixed: [-1, 3], count: 5, score: 7 }
    ],
    // 每段向右前进一列。行号从 0 开始，水流和舵造成的横向位移相加。
    drift: [
        { row: 2, flow: [1, 0], end: 2, rocks: [] },
        { row: 2, flow: [-1, 0, 1], end: 1, rocks: [] },
        { row: 2, flow: [1, 1, -1], end: 1, rocks: [] },
        { row: 1, flow: [1, -1, 0, 1], end: 3, rocks: [[2, 1]] },
        {
            row: 2,
            flow: [-1, 1, 0, -1],
            end: 2,
            rocks: [
                [1, 1],
                [2, 2],
                [3, 3]
            ]
        },
        {
            row: 3,
            flow: [1, -1, -1, 0, 1],
            end: 0,
            rocks: [
                [1, 4],
                [2, 2],
                [3, 1],
                [4, 2]
            ]
        }
    ],
    ...studioTasks,
    ...fieldTasks,
    ...siteTasks,
    ...townTasks
};
