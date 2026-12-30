import { lift, pour, roll, settle, irrigate, jetDistance } from './hydraulics.js';
import {
    shade,
    shake,
    sight,
    foldBox,
    checkWall,
    measureShade,
    inspectStreet
} from './structures.js';

export function startSite(kind, d) {
    if (kind === 'vessel') return Array(d.fill.length - 1).fill(0);
    if (kind === 'noria') return Array.from(d.initial, Number);
    if (kind === 'garden') return d.rain.map(() => 0);
    if (kind === 'brace')
        return Array.from({ length: d.cols * d.rows }, (_, i) => Number(d.locked.includes(i)));
    if (kind === 'cube') return Array.from({ length: 25 }, (_, i) => Number(d.base.includes(i)));
    return d.start?.slice() || [];
}

export function siteGoal(kind, d) {
    switch (kind) {
        case 'jet':
            return '接住 ' + jetDistance(d.water, d.h).toFixed(1) + ' 格处的水';
        case 'vessel':
            return '让每杯到红线';
        case 'noria':
            return '按订单送水';
        case 'dew':
            return d.limit + ' 步内聚到小花';
        case 'garden':
            return '最多补 ' + d.limit + ' 天，天天够用';
        case 'mason':
            return '相邻两层都错缝';
        case 'brace':
            return '用 ' + (d.cols + d.rows - 1) + ' 根撑稳住';
        case 'awning': {
            const [low, high] = shade(d.reach, d.gap);
            return '低遮 ' + low + ' 格 · 高遮 ' + high + ' 格';
        }
        case 'cube':
            return '选六格折方盒';
        case 'skyline':
            return '左见 ' + sight(d.plan, false).length + ' · 右见 ' + sight(d.plan, true).length;
    }
}

export function siteControls(kind, d, state) {
    if (kind === 'awning') {
        const [reach, gap] = state.values;
        return [
            { id: -1, label: '缩短', disabled: reach <= 1 },
            { id: 1, label: '伸长', disabled: reach >= 5 },
            { id: -2, label: '降低', disabled: gap <= 0 },
            { id: 2, label: '抬高', disabled: gap >= 4 }
        ];
    }
    if (kind === 'jet') {
        const [water, hole] = state.values;
        const buttons = [
            { id: -1, label: '孔 ↓', disabled: hole <= 1 },
            { id: 1, label: '孔 ↑', disabled: hole >= water - 1 }
        ];
        if (!d.locked || state.free)
            buttons.push(
                { id: -2, label: '水 −', disabled: water <= Math.max(3, hole + 1) },
                { id: 2, label: '水 +', disabled: water >= 10 }
            );
        return buttons;
    }
    if (kind === 'cube' || kind === 'brace') return [{ id: 'clear', label: '清空' }];
    if (kind === 'noria' && state.free) return [{ id: 'clear', label: '全拆下' }];
}

export function adjustSite(kind, d, next, at) {
    const v = next.values;
    if (at === 'clear') {
        if (!siteControls(kind, d, next)?.some((button) => button.id === 'clear'))
            return '这里不能清空。';
        next.values = next.free ? v.map(() => 0) : startSite(kind, d);
        return;
    }
    if (!Number.isInteger(at)) return '请点画面中的位置。';
    if (kind === 'dew') {
        if (at > 3 || at < -v.length) return '请选择方向或已有的指令。';
        if (at < 0) v.splice(-at - 1, 1);
        else if (v.length >= d.limit) return '指令已满，点上面的小箭头删掉一步。';
        else v.push(at);
        return;
    }
    if (kind === 'jet' || kind === 'awning') {
        const button = siteControls(kind, d, next).find((item) => item.id === at);
        if (!button) return '请选择可用的调节按钮。';
        if (button.disabled) return '已经到边界啦。';
        // 水箱按孔高、水位调节，雨棚按伸出长度、安装高度调节。
        const control = Math.abs(at);
        const index = kind === 'jet' ? 2 - control : control - 1;
        v[index] += Math.sign(at);
        return;
    }
    if (at < 0 || at >= v.length) return '请点画面中的位置。';
    if (d.blocked?.includes(at)) return '这里要留出窗户。';
    const fixed = d.fixed || d.locked || d.base;
    if (!next.free && Array.isArray(fixed) && fixed.includes(at)) return '这里已经固定了。';
    switch (kind) {
        case 'mason':
            v[at] = (v[at] + 1) % 3;
            return;
        case 'skyline': {
            const other = next.selected;
            if (other == null) next.selected = at;
            else {
                [v[at], v[other]] = [v[other], v[at]];
                next.selected = null;
            }
            return;
        }
        case 'cube':
            if (!v[at] && v.filter(Boolean).length >= 6) return '已经有六格，先点一格取消。';
            break;
        case 'brace':
            if (!next.free && !v[at] && v.filter(Boolean).length >= d.cols + d.rows - 1)
                return '斜撑用完了，点一根取下来换位置。';
            break;
        case 'garden':
            if (!next.free && !v[at] && v.filter(Boolean).length >= d.limit)
                return '补水次数够了。再点一下能取消这天。';
            break;
    }
    v[at] = 1 - v[at];
}

export function runSite(kind, d, v) {
    switch (kind) {
        case 'jet':
            return pour(d, v);
        case 'vessel':
            return settle(d, v);
        case 'noria':
            return lift(d, v);
        case 'dew':
            return roll(d, v);
        case 'garden':
            return irrigate(d, v);
        case 'mason':
            return checkWall(v);
        case 'brace':
            return shake(d, v);
        case 'awning':
            return measureShade(d, v);
        case 'cube':
            return foldBox(v);
        case 'skyline':
            return inspectStreet(d, v);
    }
}
