// 从地球北极上方看，逆时针运动，屏幕的 y 轴向下。
export function orbitPointAt(turns, radius, cx = 0, cy = 0) {
    const angle = turns * 2 * Math.PI;
    return (
        'translate(' + (cx + Math.cos(angle) * radius) + ' ' + (cy - Math.sin(angle) * radius) + ')'
    );
}

// 亮面边缘为半圆，明暗分界线是投影半椭圆。下半周期由视图左右翻转。
export function phasePath(index) {
    if (!index) return '';
    const cosine = Math.cos((Math.PI * index) / 4);
    const rim = 'M0 -50 A50 50 0 0 1 0 50 ';
    if (Math.abs(cosine) < 1e-6) return rim + 'Z';
    const radius = Math.abs(cosine) * 50;
    return rim + 'A' + radius + ' 50 0 0 ' + (cosine > 0 ? 0 : 1) + ' 0 -50Z';
}
