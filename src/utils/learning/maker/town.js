import { beam, shift, expose, imageScale } from './optics.js';
import { depart, connection, endStation, wheelPoint } from './transit.js';

export function townGoal(kind, d) {
    switch (kind) {
        case 'pinhole':
            return '倒像放到 ' + Number(imageScale([d.distance, d.screen]).toFixed(2)) + ' 倍';
        case 'bend':
            return '照到 ' + beam([d.angle, d.depth, d.glass]).offset.toFixed(1) + ' 格处';
        case 'gel':
            return '配出 ' + d.target.length + ' 道目标光';
        case 'vista':
            return '树和山错开 ' + shift([d.depth, d.travel]).gap + ' 格';
        case 'reel':
            return '接星跳栏 · 每步差 ≤ ' + d.step;
        case 'spokes':
            return '滚到 ' + wheelPoint([d.diameter, d.half]).distance.toFixed(1) + ' 格';
        case 'rail':
            return '依次到 ' + d.order.join('、') + ' 站';
        case 'cross':
            return '清空 · 每队拍末 ≤ ' + d.cap;
        case 'bus':
            return '用 ' + d.cap + ' 座送 ' + d.goal + ' 人';
        case 'metro':
            return (d.via ? '经 ' + (d.via + 1) + ' 站 · ' : '') + d.limit + ' 分内到终点';
    }
}

export function townControls(kind, d, state) {
    const [x, y, glass] = state.values;
    const keys = [];
    const pair = (index, label, value, min, max) => {
        keys.push(
            { id: -index, label: label + '−', disabled: value <= min },
            { id: index, label: label + '+', disabled: value >= max }
        );
    };
    const unlocked = state.free || !d.locked;
    switch (kind) {
        case 'pinhole':
            if (unlocked) pair(1, '物距', x, 2, 5);
            pair(2, '屏距', y, 1, 5);
            break;
        case 'bend':
            pair(1, '角', x, 0, 4);
            if (d.level >= 2 || state.free) pair(2, '深', y, 2, 5);
            if (d.level >= 3 || state.free) keys.push({ id: 3, label: glass ? '换水' : '换玻璃' });
            break;
        case 'vista':
            if (unlocked) pair(1, '树距', x, 1, 3);
            pair(2, '横移', y, 1, 4);
            break;
        case 'spokes':
            if (unlocked) pair(1, '直径', x, 2, 5);
            pair(2, '半圈', y, 1, 6);
            break;
        case 'rail':
            if (state.show && !!d.auto !== !!state.invert)
                keys.push({ id: 'edit', label: '调起点' });
            if (state.free)
                keys.push({
                    id: 'switch',
                    label: !!d.auto !== !!state.invert ? '改固定' : '改翻转'
                });
            break;
        default:
            keys.push({ id: 'clear', label: kind === 'metro' ? '回起点' : '清空' });
    }
    return keys;
}

export function adjustTown(kind, d, state, at) {
    const v = state.values;
    // 进入编辑时上层已经收起回放，保留发车前的道岔，避免改错方向。
    if (kind === 'rail' && at === 'edit') return;
    if (typeof at === 'string' || ['pinhole', 'bend', 'vista', 'spokes'].includes(kind)) {
        const key = townControls(kind, d, state).find((button) => button.id === at);
        if (!key || key.disabled) return '请选择可用的调节按钮。';
        if (at === 'clear') {
            state.values = d.start.slice();
        } else if (at === 'switch') {
            state.invert = !state.invert;
        } else if (at === 3) {
            v[2] = 1 - v[2];
        } else {
            v[Math.abs(at) - 1] += Math.sign(at);
        }
        return;
    }
    if (!Number.isInteger(at) || at < 0) return '点一下画面上的位置。';
    if (kind === 'metro') {
        const index = v.indexOf(at);
        if (index >= 0) v.splice(index + 1);
        else if (v.at(-1) === endStation(d)) return '已经到终点，点旧站退回。';
        else if (!connection(d, v.at(-1), at)) return '这两站之间没连线，先选相邻的一站。';
        else v.push(at);
        return;
    }
    if (kind === 'reel') {
        const i = Math.floor(at / 4);
        if (i >= v.length) return '点画面上的格子。';
        if (!state.free && (i === 0 || i === v.length - 1)) return '小兔从地面出发，最后要落地。';
        v[i] = at % 4;
        return;
    }
    if (at >= v.length) return '请点画面上的按钮。';
    if (kind === 'bus') v[at] = (v[at] + 1) % (d.waiting[at] + 1);
    else v[at] = 1 - v[at];
}

export function testTown(kind, d, v, state) {
    if (kind === 'rail' && state.free && state.invert) d = { ...d, auto: !d.auto };
    return expose(kind, d, v, state.free) || depart(kind, d, v, state.free);
}
