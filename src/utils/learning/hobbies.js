// 固定从 12° 释放，忽略摩擦和空气阻力，采用小角度近似。
export function period(length) {
    return 2 * Math.PI * Math.sqrt(length / 100 / 9.81);
}

export function gearTurns([driver, driven, turns]) {
    return (-turns * driver) / driven;
}

// 以节圆半径为齿数的两倍，齿顶与齿根交错。每次只计算十几个到几十个齿。
export function gearOutline(count) {
    const path = [];
    const radius = count * 2;
    for (let i = 0; i < count; i++) {
        for (const [offset, depth] of [
            [-0.33, -3.5],
            [-0.16, 3],
            [0.16, 3],
            [0.33, -3.5]
        ]) {
            const angle = ((i + offset) * 2 * Math.PI) / count;
            path.push(
                ((radius + depth) * Math.cos(angle)).toFixed(2) +
                    ',' +
                    ((radius + depth) * Math.sin(angle)).toFixed(2)
            );
        }
    }
    return path.join(' ');
}

export function trialLabel(kind, settings) {
    const [a, b, n] = settings;
    if (kind === 'swing') return a + ' 厘米 · ' + (b === 1 ? '轻球' : '重球');
    return a + ' 齿带 ' + b + ' 齿 · ' + (n < 0 ? '逆' : '顺') + '转 ' + Math.abs(n) + ' 圈';
}

export function trialResult(kind, settings) {
    if (kind === 'swing') return '每趟约 ' + period(settings[0]).toFixed(2) + ' 秒';
    const turns = gearTurns(settings);
    const count = Number(Math.abs(turns).toFixed(2));
    const sign = turns < 0 ? '逆' : '顺';
    const approx = Math.abs(turns) === count ? '' : '约 ';
    return '橙轮' + sign + '转 ' + approx + count + ' 圈';
}

export function weaveRows(code, grade) {
    const rows = [];
    for (let r = 0; r < code.length; r++) {
        let shift = 0;
        if (grade >= 4) shift = grade === 5 ? Math.min(r, code.length - 1 - r) : r;
        const row = [...code].map((_, column) => {
            const bit = Number(code[(column + code.length - shift) % code.length]);
            return grade < 4 && r % 2 ? 1 - bit : bit;
        });
        rows.push(row);
    }
    return rows;
}

export function validDraft(unit, work) {
    if (!unit?.pattern || !work || typeof work.code !== 'string') return false;
    if (work.code.length !== unit.pattern.length) return false;
    if (unit.kind === 'loom') return /^[01]+$/.test(work.code);
    return /^[0-4]+$/.test(work.code);
}
