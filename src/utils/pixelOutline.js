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
