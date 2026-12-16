export const capacity = 12;

// 模型按恒定流量连续进出水，水箱空了只能供应当时的进水，满了则多余的水溢出。
export function waterLevel({ start, inlet, outlet }, time) {
    const available = start + inlet * time;
    const used = Math.min(available, outlet * time);
    const overflow = Math.max(0, available - used - capacity);
    const level = Math.min(capacity, available - used);
    return { level, used, overflow };
}

export function describeFlow({ start, inlet, outlet, beats }) {
    return '原有 ' + start + ' 格，每拍进 ' + inlet + ' 出 ' + outlet + '，共 ' + beats + ' 拍';
}

export function trialNote(settings) {
    const { level, used, overflow } = waterLevel(settings, settings.beats);
    return (
        describeFlow(settings) + ' → 余 ' + level + '，浇花 ' + used + '，溢出 ' + overflow + ' 格'
    );
}
