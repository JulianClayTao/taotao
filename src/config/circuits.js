// 三位分别表示总开关、上支路、下支路。只演示通路，灯泡的亮度不参与比较。
export const circuits = [
    {
        name: '点亮小灯',
        kind: 'single',
        start: 0,
        goal: 1,
        prompt: '接通开关，让小灯亮起来。',
        fact: '开关合上后，电池和灯泡连成了一个完整的圈。'
    },
    {
        name: '晚安小灯',
        kind: 'single',
        start: 1,
        goal: 0,
        prompt: '让小灯熄灭，小兔要睡觉啦。',
        fact: '开关一断开，电流就不能绕圈了。'
    },
    {
        name: '两道大门',
        kind: 'series',
        start: 0,
        goal: 1,
        prompt: '两个开关串成一排，让小灯亮起来。',
        fact: '串联时，两个开关都合上，才有完整的通路。'
    },
    {
        name: '断开一处',
        kind: 'series',
        start: 3,
        states: [1, 2],
        goal: 0,
        prompt: '只动一个开关，让小灯熄灭。',
        fact: '两个开关串联，只要断开一处，灯就会熄灭。'
    },
    {
        name: '照亮楼上',
        kind: 'parallel',
        start: 4,
        goal: 1,
        prompt: '只点亮上面的小灯，下面要暗。',
        fact: '两条支路各有自己的开关，可以分别开灯。'
    },
    {
        name: '照亮楼下',
        kind: 'parallel',
        start: 2,
        goal: 2,
        prompt: '把亮光从上面换到下面。',
        fact: '下方支路接通了，上方支路仍能保持断开。'
    },
    {
        name: '两盏一起',
        kind: 'master',
        start: 0,
        goal: 3,
        prompt: '合上总开关和两条支路，让两盏都亮。',
        fact: '总开关管着两条支路，支路开关只管自己这盏灯。'
    },
    {
        name: '一键晚安',
        kind: 'master',
        start: 7,
        states: [6],
        goal: 0,
        prompt: '只动总开关，让两盏灯一起熄灭。',
        fact: '即使支路都接通，总开关一断开，两盏灯都会灭。'
    }
];
