function visitNeighbors(cell, width, size, visit) {
    const column = cell % width;
    if (column > 0) visit(cell - 1);
    if (column + 1 < width) visit(cell + 1);
    if (cell >= width) visit(cell - width);
    if (cell + width < size) visit(cell + width);
}

function partition(labels, width) {
    const owner = new Int32Array(labels.length).fill(-1);
    const groups = [];
    for (let seed = 0; seed < labels.length; seed++) {
        if (owner[seed] !== -1) continue;
        const id = groups.length;
        const label = labels[seed];
        const cells = [seed];
        owner[seed] = id;
        for (let cursor = 0; cursor < cells.length; cursor++) {
            visitNeighbors(cells[cursor], width, labels.length, (next) => {
                if (owner[next] !== -1 || labels[next] !== label) return;
                owner[next] = id;
                cells.push(next);
            });
        }
        groups.push({ id, label, cells });
    }
    return { owner, groups };
}

function mergeSmall(labels, width, palette, minimum, { owner, groups }) {
    const ordered = [...groups].sort((left, right) => left.cells.length - right.cells.length);
    for (const group of ordered) {
        if (!group.cells.length || group.cells.length >= minimum) continue;
        const borders = new Map();
        for (const cell of group.cells) {
            visitNeighbors(cell, width, labels.length, (next) => {
                const id = owner[next];
                if (id !== group.id) borders.set(id, (borders.get(id) || 0) + 1);
            });
        }

        // 只并入接壤的区域；先保留最长公共边，再按色差决定归属。
        let target = null;
        let longest = 0;
        let closest = Infinity;
        for (const [id, length] of borders) {
            const neighbor = groups[id];
            const rgb = palette[neighbor.label];
            const distance = palette[group.label].reduce(
                (sum, channel, index) => sum + (channel - rgb[index]) ** 2,
                0
            );
            if (length > longest || (length === longest && distance < closest)) {
                target = neighbor;
                longest = length;
                closest = distance;
            }
        }
        if (!target) continue;
        for (const cell of group.cells) {
            owner[cell] = target.id;
            labels[cell] = target.label;
            target.cells.push(cell);
        }
        group.cells.length = 0;
    }
}

function outline(group, owner, width) {
    const stride = width + 1;
    const edges = new Map();
    const paths = [];
    function edge(start, end) {
        if (!edges.has(start)) edges.set(start, []);
        edges.get(start).push(end);
    }

    // 只收集外露的格边，统一方向绕行；洞的绕向自然相反。
    for (const cell of group.cells) {
        const column = cell % width;
        const corner = cell + Math.floor(cell / width);
        if (owner[cell - width] !== group.id) edge(corner, corner + 1);
        if (column === width - 1 || owner[cell + 1] !== group.id)
            edge(corner + 1, corner + stride + 1);
        if (owner[cell + width] !== group.id) edge(corner + stride + 1, corner + stride);
        if (!column || owner[cell - 1] !== group.id) edge(corner + stride, corner);
    }
    while (edges.size) {
        const start = edges.keys().next().value;
        let vertex = start;
        let direction = 0;
        const corners = [start];
        do {
            const exits = edges.get(vertex);
            const next = exits.pop();
            if (!exits.length) edges.delete(vertex);
            if (vertex !== start && next - vertex !== direction) corners.push(vertex);
            direction = next - vertex;
            vertex = next;
        } while (vertex !== start);
        paths.push(
            'M' +
                corners
                    .map((point) => `${point % stride} ${Math.floor(point / stride)}`)
                    .join('L') +
                'Z'
        );
    }
    return paths.join('');
}

export function coloringRegions(labels, width, palette, level = 'standard') {
    const minimum = {
        detail: 1,
        standard: Math.ceil(labels.length / 180),
        large: Math.ceil(labels.length / 70)
    }[level];
    let partitioned = partition(labels, width);
    if (minimum > 1) {
        mergeSmall(labels, width, palette, minimum, partitioned);
        partitioned = partition(labels, width);
    }
    const colors = palette.map(
        (rgb) => '#' + rgb.map((channel) => channel.toString(16).padStart(2, '0')).join('')
    );
    const regions = partitioned.groups.map((group, index) => [
        `色块 ${index + 1}`,
        outline(group, partitioned.owner, width),
        colors[group.label]
    ]);
    const used = new Set(regions.map(([, , tint]) => tint));
    return {
        regions,
        colors: colors.filter((tint) => used.has(tint)),
        detail: regions.map(([, path]) => path).join('')
    };
}
