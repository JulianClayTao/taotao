import { lamps, lightNames } from '../../../config/lightLab.js';

export function imageScale([distance, screen]) {
    return screen / distance;
}

// 在空气中入射，角度从法线量起，轨迹坐标与水下横尺用相同的单位。
export function beam([angle, depth, glass]) {
    const degrees = angle * 15;
    const incident = (degrees * Math.PI) / 180;
    const index = glass ? 1.5 : 4 / 3;
    const refracted = Math.asin(Math.sin(incident) / index);
    return {
        degrees,
        angle: Math.round((refracted * 180) / Math.PI),
        offset: depth * Math.tan(refracted)
    };
}

// 固定焦距，镜头平移后，前景和远景在画面中移动的距离之差。
export function shift([depth, travel]) {
    const near = (12 * travel) / depth;
    const far = (12 * travel) / 6;
    return { near, far, gap: near - far };
}

export function lightMix(v, i) {
    return lamps.reduce((color, bit, channel) => color + (v[3 * i + channel] ? bit : 0), 0);
}

function capture(d, v) {
    const scale = imageScale(v);
    const goal = imageScale([d.distance, d.screen]);
    const label = '倒像 ' + Number(scale.toFixed(2)) + ' 倍';
    const hit = scale === goal;
    const frames = [
        '先看花朵和叶尖',
        '花顶发出的光穿过小孔',
        '叶尖的光也穿过小孔',
        '两束光交叉，上下换位',
        label
    ].map((text, step) => ({ step, text }));
    return {
        frames,
        hit,
        label,
        setup: '物距 ' + v[0] + ' · 屏距 ' + v[1],
        advice:
            scale < goal
                ? '像有些小，把屏往右拉远，或让花靠近小孔。'
                : '像太大了，把屏向小孔挪近一点。',
        discovery: '花和屏到孔的距离都加倍，像的大小会变吗？'
    };
}

function refract(d, v) {
    const result = beam(v);
    const goal = beam([d.angle, d.depth, d.glass]);
    const label = '落点 ' + result.offset.toFixed(1) + ' 格';
    // 判定与尺子读数保持同一精度，允许不同的材料、角度组合。
    const hit = result.offset.toFixed(1) === goal.offset.toFixed(1);
    const medium = v[2] ? '玻璃' : '水';
    const frames = [
        '沿虚线看竖直方向',
        '入射角 ' + result.degrees + '°',
        '进入' + medium + '，折射角 ' + result.angle + '°',
        label
    ].map((text, step) => ({ step, text }));
    return {
        frames,
        hit,
        label,
        setup: medium + '深 ' + v[1] + ' 格',
        advice:
            result.offset < goal.offset
                ? '偏左，增大入射角。也可以试着加深透明层。'
                : '偏右，减小入射角。换成玻璃也会更靠近竖线。',
        discovery: '锁住角度和深度，只换透明材料。哪条光线离虚线更近？'
    };
}

function lightShow(d, v, free) {
    const frames = [];
    const result = d.target.map((_, i) => lightMix(v, i));
    const wrong = result.findIndex((value, i) => value !== d.target[i]);
    for (let i = 0; i < result.length; i++) {
        const color = result[i];
        const names = lamps.filter((bit) => color & bit).map((bit) => lightNames[bit][0]);
        frames.push({
            i,
            text: i + 1 + ' 号 · ' + (names.join(' + ') || '没有光') + ' → ' + lightNames[color],
            error: !free && d.target[i] !== color
        });
    }
    const label = result.map((v) => lightNames[v].replace('光', '')).join(' · ');
    return {
        frames,
        label,
        hit: wrong < 0,
        setup: '开了 ' + v.filter(Boolean).length + ' 盏灯',
        advice: '再看 ' + (wrong + 1) + ' 号幕。黄是红加绿，青是绿加蓝，品红是红加蓝。',
        discovery: '试试看，在白光里关掉一盏灯，会留下哪两种色光？'
    };
}

function panorama(d, v) {
    const { gap } = shift(v);
    const goal = shift([d.depth, d.travel]);
    const frames = Array.from({ length: 7 }, (_, i) => {
        const offset = shift([v[0], (v[1] * i) / 6]);
        return {
            ...offset,
            text: i ? '树和山峰相差 ' + Number(offset.gap.toFixed(1)) + ' 格' : '先把树尖对准山峰'
        };
    });
    return {
        frames,
        hit: gap === goal.gap,
        setup: '树距 ' + v[0] + ' · 横移 ' + v[1],
        label: '相差 ' + gap + ' 格',
        advice:
            gap < goal.gap
                ? '试着多移一点，或让树离镜头近一点。'
                : '树跑得太远了，少移一点，或让树离镜头远一点。',
        discovery: '同样向右移镜头，近处的树和远山谁向左跑得快？'
    };
}

export function reelClue(d, i) {
    if (i === 0 || i === d.start.length - 1) return 0;
    return d.stars[i];
}

export function playReel(d, v, free) {
    const frames = v.map((height, i) => {
        const clue = reelClue(d, i);
        const reach = Math.abs(height - (v[i - 1] ?? 0));
        let reason = '';
        if (!free) {
            if (clue !== null && height !== clue) reason = clue ? '没碰到星星' : '小兔要落地';
            else if (d.fence.includes(i) && height < 2) reason = '要跳过木栏';
            else if (reach > d.step) reason = '和前一格差得太多';
        }
        const number = '第 ' + (i + 1) + ' 格';
        return { i, height, error: !!reason, text: number + ' · ' + (reason || '高度 ' + height) };
    });
    const miss = frames.find((f) => f.error);
    const highest = Math.max(...v);
    return {
        frames,
        hit: !miss,
        setup: v.length + ' 帧',
        label: '最高 ' + highest + ' 格',
        advice: miss ? miss.text + '。点这一列的格子改高度。' : '',
        discovery: '让小兔在高处多停一格，再放映。哪一段显得慢了？'
    };
}

export function expose(kind, d, v, free) {
    switch (kind) {
        case 'pinhole':
            return capture(d, v);
        case 'bend':
            return refract(d, v);
        case 'gel':
            return lightShow(d, v, free);
        case 'vista':
            return panorama(d, v);
        case 'reel':
            return playReel(d, v, free);
    }
}
