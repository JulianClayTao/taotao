// 两人图与四国图共用半场坐标。每个半场从军旗底线向前编号 0–29，空角不属于棋盘。
export function armyLayout(four) {
    const cols = four ? 17 : 5;
    const rows = four ? 17 : 12;
    const sides = four ? 4 : 2;
    const index = (x, y) => y * cols + x;
    const homes = [],
        edges = [],
        hubs = [],
        camps = new Set(),
        bases = new Set();
    const roads = new Map(),
        rails = new Map(),
        routes = new Map();
    const known = new Map();

    function station(at) {
        roads.set(at, new Set());
        rails.set(at, new Set());
        routes.set(at, []);
        return at;
    }

    function connect(a, b, rail = false, curve = false) {
        const key = Math.min(a, b) * cols * rows + Math.max(a, b);
        if (!known.has(key)) {
            const edge = { a, b, rail, curve };
            edges.push(edge);
            known.set(key, edge);
            roads.get(a).add(b);
            roads.get(b).add(a);
        }
        if (rail) {
            known.get(key).rail = true;
            rails.get(a).add(b);
            rails.get(b).add(a);
        }
    }

    function track(path) {
        path.forEach((at, i) => {
            routes.get(at).push(path);
            if (!i) return;
            const prev = path[i - 1];
            const curve =
                prev % cols !== at % cols && Math.floor(prev / cols) !== Math.floor(at / cols);
            connect(prev, at, true, curve);
        });
    }

    function home(side, slot) {
        const row = Math.floor(slot / 5),
            file = slot % 5;
        if (!four) return side ? index(4 - file, row) : index(file, 11 - row);
        let x = 6 + file,
            y = 16 - row;
        for (let r = 0; r < side; r++) [x, y] = [16 - y, x];
        return index(x, y);
    }

    for (let side = 0; side < sides; side++) {
        const cells = Array.from({ length: 30 }, (_, i) => station(home(side, i)));
        homes.push(cells);
        for (const slot of [11, 13, 17, 21, 23]) camps.add(cells[slot]);
        bases.add(cells[1]);
        bases.add(cells[3]);
        for (let i = 0; i < 30; i++) {
            if (i % 5) connect(cells[i], cells[i - 1]);
            if (i >= 5) connect(cells[i], cells[i - 5]);
            if (camps.has(cells[i])) {
                for (const step of [-6, -4, 4, 6]) connect(cells[i], cells[i + step]);
            }
        }
        track(cells.slice(5, 10));
        track(cells.slice(25, 30));
    }
    const wing = (side, file) => [5, 10, 15, 20, 25].map((i) => homes[side][i + file]);

    if (four) {
        for (const y of [6, 8, 10]) {
            for (const x of [6, 8, 10]) hubs.push(station(index(x, y)));
        }
        for (const off of [0, 2, 4]) {
            const path = [6, 8, 10].map((y) => index(6 + off, y));
            const across = [6, 8, 10].map((x) => index(x, 6 + off));
            if (off === 2) {
                track([homes[2][27], ...path, homes[0][27]]);
                track([homes[1][27], ...across, homes[3][27]]);
            } else {
                track([...wing(2, 4 - off), ...path, ...wing(0, off).reverse()]);
                track([...wing(1, off), ...across, ...wing(3, 4 - off).reverse()]);
            }
        }
        for (let side = 0; side < 4; side++)
            track([...wing(side, 0), ...wing((side + 1) % 4, 4).reverse()]);
    } else {
        for (const file of [0, 4]) track([...wing(0, file), ...wing(1, 4 - file).reverse()]);
        track([homes[0][27], homes[1][27]]);
    }
    return { cols, rows, homes, bases, camps, edges, hubs, roads, rails, routes };
}
