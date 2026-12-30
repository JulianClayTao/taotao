import { expeditions } from './expeditions.js';

// 每行是一节课。进阶任务可以连续试验，按顺序命中所有目标才会亮星。
export const labTasks = {
    // 镜面每次旋转 7.5 度，星星相隔 15 度，0 指向正上方。
    mirror: [
        { start: [0], goals: [1] },
        { start: [1], goals: [-1] },
        { start: [-2], goals: [2, -1] },
        { start: [2], goals: [0, -3] },
        { start: [-3], goals: [3, 0, 2] },
        { start: [0], goals: [-4, 1, 4] }
    ],
    // 沿用混光实验的 RGB 位掩码，滤片只能留下来光中的部分成分。
    filter: [
        { source: 7, panes: [1, 4], goals: [1] },
        { source: 7, panes: [6, 3, 5], goals: [3] },
        { source: 7, panes: [3, 6, 5], goals: [2, 4] },
        { source: 7, panes: [1, 4, 3], goals: [1, 0] },
        { source: 7, panes: [3, 6, 5], goals: [1, 5, 0] },
        { source: 6, panes: [3, 6, 5], goals: [4, 2, 0] }
    ],
    // 滑行初速档、阻力档，按简化模型用格数表示距离。
    glide: [
        { start: [1, 0], goals: [4] },
        { start: [2, 0], goals: [2] },
        { start: [2, 2], goals: [4, 9] },
        { start: [4, 2], goals: [8, 4] },
        { start: [3, 1], goals: [2, 16, 1] },
        { start: [1, 2], goals: [9, 8, 2] }
    ],
    // 端点固定，中间只有指定数量的积木。两块相距一或两格可以接力。
    domino: [
        { end: 4, stock: 1, placed: [] },
        { end: 5, stock: 2, placed: [] },
        { end: 6, stock: 2, placed: [1, 4] },
        { end: 7, stock: 3, placed: [1, 6] },
        { end: 8, stock: 3, placed: [2, 5, 7] },
        { end: 9, stock: 4, placed: [1, 4, 5, 8] }
    ],
    // 蓝摆长度、橙摆初始档位和橙摆目标周期相对蓝摆的倍数。
    swing: [
        { blue: 16, start: [3], goals: [1] },
        { blue: 36, start: [0], goals: [1] },
        { blue: 9, start: [2], goals: [1, 2] },
        { blue: 16, start: [0], goals: [1, 2] },
        { blue: 36, start: [4], goals: [0.5, 1] },
        { blue: 64, start: [2], goals: [1, 0.5] }
    ],
    // 每块地得到同样的雨量。草地每格最多留两份。
    runoff: [
        { rain: 1, goals: [3] },
        { rain: 1, goals: [1] },
        { rain: 2, goals: [4, 2] },
        { rain: 2, goals: [0, 6] },
        { rain: 3, goals: [6, 10, 4] },
        { rain: 3, goals: [8, 4, 12] }
    ],
    // 用相同观察时长比较风和面积。每轮从十二份水开始。
    dry: [
        { start: [0, 0], goals: [10] },
        { start: [0, 0], goals: [9] },
        { start: [0, 1], goals: [8, 6] },
        { start: [2, 1], goals: [11, 8] },
        { start: [1, 1], goals: [3, 10, 6] },
        { start: [2, 2], goals: [9, 8, 3] }
    ],
    // 参考剖面按沉积顺序存放，最下层在前。
    layer: [
        { column: [0, 1] },
        { column: [1, 2, 0] },
        { column: [2, 1, 0, 2] },
        { column: [1, 0, 2, 0, 1] },
        { column: [2, 0, 1, 2, 1], flipped: true },
        { column: [1, 0, 2, 2, 1, 0], flipped: true }
    ],
    // 颗粒大小用档位表示，筛孔在相邻两档之间。
    sieve: [
        { sizes: [1, 2, 3], goals: [2] },
        { sizes: [2, 2, 3, 4], goals: [3] },
        { sizes: [1, 2, 3, 1, 4], goals: [4, 2] },
        { sizes: [1, 3, 3, 4, 5, 2], goals: [2, 5] },
        { sizes: [2, 5, 2, 3, 4, 1, 4], goals: [4, 6, 1] },
        { sizes: [2, 3, 1, 4, 3, 2, 5, 1], goals: [7, 4, 6] }
    ],
    // 四间小屋各收到四份光，深色返回一份，浅色返回三份。
    albedo: [
        { goals: [6] },
        { goals: [12] },
        { goals: [8, 10] },
        { goals: [10, 4] },
        { goals: [6, 12, 8] },
        { goals: [10, 6, 12] }
    ],
    ...expeditions
};
