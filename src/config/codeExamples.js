export const examples = [
    {
        label: '顺序',
        caption: '依次走',
        arrows: [3, 3, 2],
        rows: ['.~..', 'S.C~', '~~H.'],
        concept: '先读第一块，再一块一块往右读。箭头朝哪儿，小兔就往哪儿走。',
        tip: '按顺序向右两格，再向下一格。'
    },
    {
        label: '循环',
        repeat: 2,
        caption: '重复 2 次',
        arrows: [3, 2],
        rows: ['S.~~', '~C.~', '~~H.'],
        concept: '把重复的动作装进一组。每轮从这组的第一块重新开始。',
        tip: '右、下是一组。第一组结束后，再走一组。'
    },
    {
        label: '条件',
        repeat: 3,
        caption: '重复 3 次',
        arrows: [3, 5],
        rows: ['..CH', 'S.F~', '..~~'],
        concept: '带花的箭头先检查脚下。有花才走，没花就留在原地。',
        tip: '向右一步，检查脚下。只有遇到花才向上。'
    },
    {
        label: '滑行',
        theme: 'ice',
        caption: '滑过冰面',
        rows: ['SII.H', '.....', '.....'],
        arrows: [3, 3],
        concept: '踩到冰面会一直向前滑。滑到陆地才停，中途不用加箭头。',
        tip: '第一步滑过两块冰，再走一步回家。'
    },
    {
        label: '传送',
        theme: 'portal',
        caption: '穿过旋涡',
        rows: ['SP~~', '~~~~', '~P.H'],
        arrows: [3, 3, 3],
        concept: '两个旋涡是一对。进入其中一个，就会从另一个出来。',
        tip: '向右进门，看看小兔从哪里出来。'
    },
    {
        label: '点灯',
        theme: 'light',
        caption: '点亮星灯',
        rows: ['S.*H', '....', '....'],
        arrows: [3, 3, 3],
        concept: '星灯就像开关，踩一次亮，再踩一次灭。回家时要全亮。',
        tip: '第二步踩亮星灯。再踩一次会熄灭哦。'
    },
    {
        label: '推箱',
        theme: 'box',
        caption: '推到圆靶',
        rows: ['SBT.', '.H..', '....'],
        arrows: [3, 2],
        concept: '想推箱子，要站到它的后面。箱子往前走，小兔跟上去。',
        tip: '向右推木箱，再向下回家。'
    },
    {
        label: '开锁',
        theme: 'key',
        caption: '用钥匙',
        rows: ['SKDH', '....', '....'],
        arrows: [3, 3, 3],
        concept: '栅栏关着时不能通过。先找到钥匙，打开后再走过去。',
        tip: '先拿钥匙，再穿过打开的栅栏。'
    },
    {
        label: '组合',
        theme: 'mix',
        caption: '滑行开锁',
        rows: ['SIKDH', '.....', '.....'],
        arrows: [3, 3, 3],
        concept: '先找冰面的出口，再找钥匙和栅栏。把机关连起来想一想。',
        tip: '冰面会把小兔送到钥匙上。拿到钥匙，再穿过栅栏。'
    },
    {
        label: '规划',
        caption: '绕过小溪',
        rows: ['S~.H', '..C.', '~~~~'],
        arrows: [2, 3, 3, 3, 1],
        concept: '先找可以过河的草地。遇到小溪，要在溪边提前转向。',
        tip: '往下绕，走到小屋正下方再向上。'
    },
    {
        label: '拆解',
        caption: '分两段走',
        rows: ['SC~.', '~.CH', '....'],
        arrows: [3, 2, 3, 3],
        concept: '先摘第一根，再把从这里到第二根的路线接上去，最后回家。',
        tip: '右边一根，下方拐角右边还有一根。'
    },
    {
        label: '调试',
        caption: '找转弯处',
        rows: ['..CH', '~.~~', 'S..~'],
        arrows: [3, 1, 1, 3, 3],
        concept: '如果走错路，先找第一处走偏的地方，改一个箭头再验证。',
        tip: '小兔先往右一步，接着连续向上两次，最后向右两次。'
    }
];
