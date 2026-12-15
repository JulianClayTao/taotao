// 移动时只采摘脚下的胡萝卜。同一格往返经过也只计一次。
export function walk(garden, steps) {
    const cells = garden.join('');
    const width = garden[0].length;
    let position = cells.indexOf('S');
    const route = [position];
    const collected = new Set();
    for (const { dx, dy } of steps) {
        const x = (position % width) + dx;
        const y = Math.floor(position / width) + dy;
        if (x < 0 || x >= width || y < 0 || y >= garden.length) {
            return { route, collected, error: '走出草地啦' };
        }
        if (garden[y][x] === '~') return { route, collected, error: '小溪挡住啦' };
        position = y * width + x;
        if (cells[position] === 'C') collected.add(position);
        route.push(position);
    }
    return { route, collected, home: cells[position] === 'H' };
}

// 同一映射也用于从画布反查样图上对应的格子。
export function mirrorIndex(rows, horizontal, i) {
    const width = rows[0].length;
    const x = i % width;
    const y = Math.floor(i / width);
    if (horizontal) return (rows.length - 1 - y) * width + x;
    return y * width + width - 1 - x;
}
