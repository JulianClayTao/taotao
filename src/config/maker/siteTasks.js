// 图鉴槽位按规范化后的形状固定排序。只展示已经亲手折出的纸样。
export const boxNets = [
    '0.1.2.6.11.16',
    '0.1.2.7.8.9',
    '0.1.6.11.12.16',
    '0.1.6.11.12.17',
    '0.1.6.11.16.17',
    '0.1.6.7.11.16',
    '0.1.6.7.12.13',
    '0.1.6.7.8.11',
    '0.1.6.7.8.12',
    '1.5.6.11.12.16',
    '1.5.6.7.11.16'
].map((id) => ({ id, cells: id.split('.').map(Number) }));

// 水车从正上方开始顺时针编号，水珠和建筑方格从左上角按行编号。
// 水柱用一组可行的水位和孔高确定靶位，遮阳棚、街景也只核对测量结果，允许不同解法。
export const siteTasks = {
    jet: [
        { water: 6, h: 3, start: [6, 1], locked: true },
        { water: 7, h: 2, start: [7, 1], locked: true },
        { water: 8, h: 1, start: [8, 3], locked: true },
        { water: 9, h: 4, start: [7, 1], locked: false },
        { water: 10, h: 2, start: [8, 1], locked: false },
        { water: 10, h: 4, start: [8, 1], locked: false }
    ],
    vessel: [
        { widths: [1, 1], fill: [6, 2], target: [4, 4] },
        { widths: [1, 1, 1], fill: [6, 2, 4], target: [6, 3, 3] },
        { widths: [1, 2, 1], fill: [2, 5, 7], target: [4, 4, 7] },
        { widths: [2, 1, 1, 2], fill: [2, 5, 3, 6], target: [3, 3, 5, 5] },
        { widths: [1, 1, 2, 1], fill: [7, 3, 5, 1], target: [5, 5, 5, 1] },
        { widths: [1, 2, 1, 1, 2], fill: [5, 2, 7, 4, 1], target: [4, 4, 4, 2, 2] }
    ],
    noria: [
        { plan: '1000', initial: '0000' },
        { plan: '0101', initial: '0000' },
        { plan: '110010', initial: '101010' },
        { plan: '101101', initial: '101010' },
        { plan: '01001011', initial: '10101010' },
        { plan: '11010101', initial: '10101010' }
    ],
    dew: [
        { grid: ['1.1', '...', '..F'], limit: 3 },
        { grid: ['...F', '.##.', '1..1'], limit: 3 },
        { grid: ['1..#', '.1..', '#...', 'F.1.'], limit: 4 },
        { grid: ['F.1.#', '1#.#.', '.....', '#1#.1'], limit: 5 },
        { grid: ['..1.#', '1#.#.', '.....', '#1#F1'], limit: 6 },
        { grid: ['1.#.1', '.#...', '..F#.', '1.#.1', '.1...'], limit: 7 }
    ],
    garden: [
        { water: 2, cap: 5, rain: [0, 0], need: [1, 2], limit: 1 },
        { water: 2, cap: 4, rain: [2, 0, 0], need: [1, 2, 3], limit: 1 },
        { water: 1, cap: 4, rain: [0, 2, 0], need: [2, 2, 1], limit: 1 },
        { water: 2, cap: 4, rain: [1, 0, 3, 0], need: [2, 3, 1, 3], limit: 2 },
        { water: 1, cap: 5, rain: [2, 1, 0, 3, 1], need: [2, 3, 2, 2, 2], limit: 2 },
        { water: 1, cap: 4, rain: [3, 0, 0, 4, 0, 1], need: [2, 2, 2, 2, 2, 3], limit: 2 }
    ],
    mason: [
        { start: [0, 0], fixed: [0] },
        { start: [0, 1, 1], fixed: [0] },
        { start: [0, 0, 2, 1], fixed: [0] },
        { start: [0, 1, 1, 0, 2], fixed: [0, 4] },
        { start: [0, 2, 2, 1, 0, 2], fixed: [0, 5] },
        { start: [0, 0, 1, 1, 2, 2], fixed: [0, 5] }
    ],
    brace: [
        { cols: 1, rows: 1, locked: [], blocked: [] },
        { cols: 2, rows: 1, locked: [], blocked: [] },
        { cols: 2, rows: 2, locked: [0], blocked: [] },
        { cols: 3, rows: 2, locked: [0], blocked: [2] },
        { cols: 3, rows: 3, locked: [0, 8], blocked: [1, 7] },
        { cols: 4, rows: 3, locked: [1, 11], blocked: [0, 5, 7, 10] }
    ],
    awning: [
        { reach: 2, gap: 0, start: [1, 0] },
        { reach: 3, gap: 0, start: [1, 0] },
        { reach: 2, gap: 1, start: [1, 0] },
        { reach: 3, gap: 2, start: [1, 0] },
        { reach: 4, gap: 2, start: [3, 0] },
        { reach: 5, gap: 3, start: [3, 0] }
    ],
    cube: [
        { base: [5, 6, 7, 8, 1] },
        { base: [1, 6, 10, 11, 12] },
        { base: [2, 6, 7, 11] },
        { base: [1, 6, 7] },
        { base: [5, 6] },
        { base: [12] }
    ],
    skyline: [
        { plan: [2, 1, 3], fixed: [], start: [1, 2, 3] },
        { plan: [3, 1, 2], fixed: [], start: [1, 2, 3] },
        { plan: [2, 4, 1, 3], fixed: [], start: [1, 2, 3, 4] },
        { plan: [3, 1, 4, 2], fixed: [], start: [1, 2, 3, 4] },
        { plan: [2, 5, 3, 1, 4], fixed: [0], start: [2, 1, 3, 4, 5] },
        { plan: [4, 2, 5, 1, 3], fixed: [], start: [1, 2, 3, 4, 5] }
    ]
};
