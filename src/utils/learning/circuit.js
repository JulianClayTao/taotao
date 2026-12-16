// 返回亮灯状态。第一位是单灯或上灯，第二位是下灯。
export function litBulbs(kind, switches) {
    if (kind === 'single') return switches & 1;
    if (kind === 'series') return (switches & 3) === 3 ? 1 : 0;
    if (kind === 'master' && !(switches & 1)) return 0;
    return (switches >> 1) & 3;
}
