export const ROW_HEIGHT_RATIO = 0.78;

// 一个针目由两股倾斜的线组成。邻行在针脚处搭接，截面和捻线起伏均写入高度场。
export function stitch(u, v) {
    const signedColumn = u - Math.round(u);
    const column = Math.abs(signedColumn);
    const row = v - Math.floor(v);
    let surface = 0;
    for (let neighbor = -1; neighbor <= 1; neighbor++) {
        const x = column - 0.247;
        const y = (row + neighbor - 0.5) * ROW_HEIGHT_RATIO + (signedColumn < 0 ? 0.025 : -0.025);
        const along = (0.43 * x + 0.903 * y) / 0.52;
        if (Math.abs(along) >= 1) continue;
        const across = (0.903 * x - 0.43 * y + 0.028 * (1 - along * along)) / 0.155;
        const shell = 1 - along * along - across * across;
        if (shell <= 0) continue;
        const twist = 0.9 + 0.1 * Math.cos(2 * Math.PI * (1.8 * along + 0.36 * across));
        surface = Math.max(surface, Math.sqrt(shell) * twist);
    }
    return surface;
}

// 用打印空间的毫米坐标投影，按表面朝向混合三组针纹，可直接处理没有 UV 的网格。
export function knitHeight(x, y, z, nx, ny, nz, pitch) {
    const wx = nx ** 8,
        wy = ny ** 8,
        wz = nz ** 8;
    const row = pitch * ROW_HEIGHT_RATIO;
    let height = 0;
    if (wx > 0.00001) height += wx * stitch(y / pitch, z / row);
    if (wy > 0.00001) height += wy * stitch(x / pitch, z / row);
    if (wz > 0.00001) height += wz * stitch(x / pitch, y / row);
    return height / (wx + wy + wz || 1);
}
