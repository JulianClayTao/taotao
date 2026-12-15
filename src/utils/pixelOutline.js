// 以一个画纸像素为步长连接拐点。沿长轴采样，缓坡只产生细小台阶。
export function pixelOutline(points) {
    const vertices = points.split(' ').map((point) => point.split(',').map(Number));
    const [firstColumn, firstRow] = vertices[0];
    const commands = [`M${firstColumn} ${firstRow}`];
    let column = firstColumn;
    let row = firstRow;
    let axis = '';

    function move(nextAxis, coordinate) {
        if (axis === nextAxis) commands.pop();
        commands.push(nextAxis + coordinate);
        axis = nextAxis;
    }

    for (const [endColumn, endRow] of [...vertices.slice(1), vertices[0]]) {
        const startColumn = column;
        const startRow = row;
        const across = endColumn - column;
        const down = endRow - row;
        const steps = Math.max(Math.abs(across), Math.abs(down));
        for (let step = 1; step <= steps; step++) {
            const nextColumn = Math.round(startColumn + (across * step) / steps);
            const nextRow = Math.round(startRow + (down * step) / steps);
            if (column !== nextColumn) move('H', nextColumn);
            if (row !== nextRow) move('V', nextRow);
            column = nextColumn;
            row = nextRow;
        }
    }
    return commands.join('') + 'Z';
}

// 手绘和像素轮廓使用同一组拐点，切换风格时区域编号不变。
// 短线段用平滑曲线衔接，屋顶、船帆等长边保留直线。
export function drawingOutline(points) {
    const nodes = points.split(' ').map((point) => point.split(',').map(Number));
    let path = '';
    for (const [i, [x, y]] of nodes.entries()) {
        const [ax, ay] = nodes[(i + nodes.length - 1) % nodes.length];
        const [bx, by] = nodes[(i + 1) % nodes.length];
        const radius = Math.min(Math.hypot(x - ax, y - ay), Math.hypot(x - bx, y - by));
        const amount = radius > 15 ? 0.05 : 0.3;
        path += (i === 0 ? 'M' : 'L') + (x + (ax - x) * amount) + ' ' + (y + (ay - y) * amount);
        path += `Q${x} ${y} ${x + (bx - x) * amount} ${y + (by - y) * amount}`;
    }
    return path + 'Z';
}
