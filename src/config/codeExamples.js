export const examples = [
    {
        label: '顺序',
        caption: '依次走',
        arrows: [3, 3, 2],
        rows: ['.~..', 'S.C~', '~~H.'],
        tip: '按顺序向右两格，再向下一格。'
    },
    {
        label: '循环',
        repeat: 2,
        caption: '重复 2 次',
        arrows: [3, 2],
        rows: ['S.~~', '~C.~', '~~H.'],
        tip: '右、下是一组。第一组结束后，再走一组。'
    },
    {
        label: '条件',
        repeat: 3,
        caption: '重复 3 次',
        arrows: [3, 5],
        rows: ['..CH', 'S.F~', '..~~'],
        tip: '向右一步，检查脚下。只有遇到花才向上。'
    },
    {
        label: '滑行',
        theme: 'ice',
        caption: '滑过冰面',
        rows: ['SII.H', '.....', '.....'],
        arrows: [3, 3],
        tip: '第一步滑过两块冰，再走一步回家。'
    },
    {
        label: '传送',
        theme: 'portal',
        caption: '穿过旋涡',
        rows: ['SP~~', '~~~~', '~P.H'],
        arrows: [3, 3, 3],
        tip: '向右进门，看看小兔从哪里出来。'
    },
    {
        label: '点灯',
        theme: 'light',
        caption: '点亮星灯',
        rows: ['S.*H', '....', '....'],
        arrows: [3, 3, 3],
        tip: '第二步踩亮星灯。再踩一次会熄灭哦。'
    },
    {
        label: '推箱',
        theme: 'box',
        caption: '推到圆靶',
        rows: ['SBT.', '.H..', '....'],
        arrows: [3, 2],
        tip: '向右推木箱，再向下回家。'
    },
    {
        label: '开锁',
        theme: 'key',
        caption: '用钥匙',
        rows: ['SKDH', '....', '....'],
        arrows: [3, 3, 3],
        tip: '先拿钥匙，再穿过打开的栅栏。'
    },
    {
        label: '组合',
        theme: 'mix',
        caption: '滑行开锁',
        rows: ['SIKDH', '.....', '.....'],
        arrows: [3, 3, 3],
        tip: '冰面会把小兔送到钥匙上。拿到钥匙，再穿过栅栏。'
    }
];
