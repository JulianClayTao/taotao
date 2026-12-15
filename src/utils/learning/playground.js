// 同一映射也用于从画布反查样图上对应的格子。
export function mirrorIndex(rows, horizontal, i) {
    const width = rows[0].length;
    const x = i % width;
    const y = Math.floor(i / width);
    if (horizontal) return (rows.length - 1 - y) * width + x;
    return y * width + width - 1 - x;
}
