import { describeFlow } from './reservoir.js';
import { laboratory } from '../../config/curriculum/science.js';

// 每个情境给出要观察的状态。额外探索不会清除已经取得的观察记录。
const targets = {
    reservoir: laboratory.map((units) => units.find((unit) => unit.lab === 'reservoir').trials),
    shadow: [
        [
            { distance: 9, light: true },
            { distance: 3, light: true }
        ],
        [{ light: false }],
        [{ distance: 11, light: true }],
        [{ distance: 4, light: true }],
        [{ distance: 6, light: true }],
        [{ distance: 3, light: true }],
        [
            { distance: 3, light: true },
            { distance: 6, light: true }
        ]
    ],
    balance: [
        [[1, 1, 0, 1]],
        [[2, 1, 2, 1]],
        [
            [3, 1, 2, 1],
            [3, 1, 3, 1]
        ],
        [
            [1, 1, 1, 1],
            [1, 1, 1, 2]
        ],
        [[2, 1, 1, 2]],
        [[3, 2, 2, 3]],
        [[3, 1, 2, 2]]
    ].map((pairs) => pairs.map(([a, left, b, right]) => ({ a, left, b, right }))),
    water: [[0, 1], [2], [0], [1], [0, 1, 2], [0], [0, 1, 2]].map((series) =>
        series.map((phase) => ({ phase }))
    ),
    seed: [
        [
            [false, true, 1],
            [true, true, 1]
        ],
        [[true, true, 1]],
        [[true, false, 1]],
        [
            [false, true, 1],
            [true, true, 1]
        ],
        [
            [true, true, 2],
            [true, false, 2]
        ],
        [
            [true, false, 1],
            [true, false, 2]
        ],
        [
            [false, false, 2],
            [false, true, 2],
            [true, true, 2],
            [true, false, 2]
        ]
    ].map((rows) => rows.map(([wet, light, phase]) => ({ wet, light, phase }))),
    earth: [[0], [0, 2], [2, 3], [0, 1, 2, 3, 4], [0], [1], [0, 1]].map((series) =>
        series.map((rotation) => ({ rotation }))
    ),
    sound: [
        [[1, 1]],
        [
            [1, 1],
            [1, 3]
        ],
        [
            [1, 2],
            [3, 2]
        ],
        [
            [1, 1],
            [3, 1]
        ],
        [
            [1, 1],
            [1, 3],
            [2, 3]
        ],
        [[2, 1]],
        [
            [1, 3],
            [3, 1]
        ]
    ].map((rows) => rows.map(([freq, amp]) => ({ freq, amp })))
};

export function experimentsFor(kind, grade) {
    return targets[kind][grade];
}

export function matchesTrial(goal, state) {
    return Object.entries(goal).every(([name, value]) => state[name] === value);
}

export function describeTrial(kind, goal) {
    switch (kind) {
        case 'reservoir':
            return describeFlow(goal);
        case 'shadow':
            if (!goal.light) return '关灯';
            return '开灯 · 树距 ' + goal.distance + ' 格';
        case 'balance':
            return (
                '左 ' +
                goal.a +
                ' 块第 ' +
                goal.left +
                ' 格，右 ' +
                goal.b +
                ' 块第 ' +
                goal.right +
                ' 格'
            );
        case 'water':
            return ['蒸发', '凝结', '降雨'][goal.phase];
        case 'seed':
            return (
                (goal.wet ? '湿润' : '干燥') +
                ' · ' +
                (goal.light ? '有光' : '无光') +
                ' · 第 ' +
                [1, 2, 7][goal.phase] +
                ' 天'
            );
        case 'earth':
            return '从正午开始转 ' + goal.rotation + ' 次';
        case 'sound':
            return '频率 ' + goal.freq + ' 档 · 振幅 ' + goal.amp + ' 档';
    }
}
