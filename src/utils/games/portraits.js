export function portraitStyle(index) {
    if (!Number.isInteger(index) || index < 0) return null;
    // 武将图集为四列七行，百分比按可移动的背景宽高计算。
    return {
        backgroundPosition: ((index % 4) / 3) * 100 + '% ' + (Math.floor(index / 4) / 6) * 100 + '%'
    };
}
