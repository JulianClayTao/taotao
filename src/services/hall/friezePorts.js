// 纵轨以画布左缘为原点，右轨在绘制和接线时均作水平镜像。
export function railPort(width, kind) {
    const scale = Math.min(1, width / 42);
    const mid = width < 42 ? 21 : width * 0.23;
    return (mid - (kind === 'learn' ? 0 : 10)) * scale;
}

const ports = {
    tools: { top: [15, 10], bottom: [60, 60] },
    learn: { top: [20, 9], bottom: [58, 58] },
    games: { top: [25, 8], bottom: [42, 42] }
};

export function portHeight(kind, bottom, right) {
    return ports[kind][bottom ? 'bottom' : 'top'][Number(right)] / (bottom ? 64 : 32);
}
