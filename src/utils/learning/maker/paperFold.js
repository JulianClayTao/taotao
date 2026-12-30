// 对六个格点作四次旋转和镜像，每次移到左上角，用最小的编号串代表同一纸样。
export function netKey(faces) {
    let points = faces.map(({ pos }) => [pos % 5, Math.floor(pos / 5)]);
    const keys = [];
    for (let turn = 0; turn < 4; turn++) {
        const xs = points.map(([x]) => x);
        const top = Math.min(...points.map(([, y]) => y));
        const left = Math.min(...xs);
        const right = Math.max(...xs);
        for (const flip of [false, true]) {
            const cells = points.map(([x, y]) => (y - top) * 5 + (flip ? right - x : x - left));
            keys.push(cells.sort((a, b) => a - b).join('.'));
        }
        points = points.map(([x, y]) => [-y, x]);
    }
    return keys.sort()[0];
}

// 每一面绕父面的公共边转动。根面中心在原点，单位为一个格宽。
function combine(center, one, a, two, b) {
    return center.map((v, i) => v + one[i] * a + two[i] * b);
}

export function paperFaces(faces, angle) {
    const c = Math.cos((angle * Math.PI) / 180);
    const s = Math.sin((angle * Math.PI) / 180);
    const result = [];
    for (const face of faces) {
        const parent = result[face.parent];
        let [r, b, n] = face.axes;
        let center = [0, 0, 0];
        if (parent) {
            const horizontal = face.dir % 2 === 0;
            const sign = face.dir < 2 ? 1 : -1;
            const axis = horizontal ? parent.r : parent.b;
            const moved = combine(center, axis, c, parent.n, -s * sign);
            n = combine(center, axis, s * sign, parent.n, c);
            r = horizontal ? moved : parent.r;
            b = horizontal ? parent.b : moved;
            center = combine(parent.center, axis, sign / 2, moved, sign / 2);
        }
        result.push({ ...face, r, b, n, center });
    }
    return result;
}

export function projectPaper(faces, angle, side) {
    const model = paperFaces(faces, angle);
    // 上方四个视角后换到下方，底面编号也能看到。
    const yaw = (((side % 4) * 90 + 32) * Math.PI) / 180;
    const pitch = side < 4 ? 0.5 : -0.5;
    const c = Math.cos(yaw),
        s = Math.sin(yaw);
    function project([x, y, z]) {
        const depth = x * s + z * c;
        return [x * c - z * s, 0.87 * y + pitch * depth, 0.87 * depth - pitch * y];
    }
    const flat = model.map(({ pos, r, b, center, duplicate }, index) => {
        const outline = [
            [-1, -1],
            [1, -1],
            [1, 1],
            [-1, 1]
        ].map(([a, d]) => project(combine(center, r, a * 0.5, b, d * 0.5)));
        const [x, y, depth] = project(center);
        return { pos, index, duplicate, outline, x, y, depth };
    });
    const all = flat.flatMap((face) => face.outline);
    if (!all.length) return { view: '0 0 1 1', faces: [] };
    const xs = all.map((p) => p[0]),
        ys = all.map((p) => p[1]);
    const x = Math.min(...xs),
        y = Math.min(...ys);
    const view = [x - 0.12, y - 0.12, Math.max(...xs) - x + 0.24, Math.max(...ys) - y + 0.24].join(
        ' '
    );
    return {
        view,
        faces: flat
            .sort((a, b) => a.depth - b.depth)
            .map((f) => ({ ...f, points: f.outline.map(([a, d]) => a + ',' + d).join(' ') }))
    };
}
