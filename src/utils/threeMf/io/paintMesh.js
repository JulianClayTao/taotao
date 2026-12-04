// 切片器按逆序保存细分树。叶节点是从 1 开始的耗材号，0 继承原面的颜色。
function visitPaint(code, triangle, midpoint, emit) {
    let cursor = code.length;

    function nibble() {
        if (!cursor) throw new Error('逐面涂色编码不完整');
        return parseInt(code[--cursor], 16);
    }

    if (!/^[0-9a-f]+$/i.test(code)) throw new Error('逐面涂色编码含非法字符');
    const stack = [triangle];
    while (stack.length) {
        let [a, b, c] = stack.pop();
        const value = nibble();
        const sides = value & 3;
        const side = value >> 2;
        if (!sides) {
            let slot = side;
            if (slot === 3) {
                let extra;
                do {
                    extra = nibble();
                    slot += extra;
                } while (extra === 15);
            }
            emit(a, b, c, slot);
            continue;
        }
        if (side > 2 || (sides === 3 && side)) throw new Error('逐面涂色的细分边无效');
        if (side === 1) [a, b, c] = [b, c, a];
        if (side === 2) [a, b, c] = [c, a, b];
        if (sides === 1) {
            const bc = midpoint(b, c);
            stack.push([a, b, bc], [bc, c, a]);
        } else if (sides === 2) {
            const ab = midpoint(a, b),
                ca = midpoint(c, a);
            stack.push([a, ab, ca], [ab, b, ca], [b, c, ca]);
        } else {
            const ab = midpoint(a, b),
                bc = midpoint(b, c),
                ca = midpoint(c, a);
            stack.push([a, ab, ca], [ab, b, bc], [bc, c, ca], [ab, bc, ca]);
        }
    }
    if (cursor) throw new Error('逐面涂色编码含多余数据');
}

export function rgba(value) {
    const hex = typeof value === 'string' ? value.trim().replace(/^#/, '') : '';
    if (!/^(?:[\da-f]{6}|[\da-f]{8})$/i.test(hex)) throw new Error('无效的 3MF 颜色：' + value);
    return parseInt(hex.length === 6 ? hex + 'ff' : hex, 16);
}

function averageColor(a, b) {
    if (a === b) return a;
    let color = 0;
    for (const shift of [24, 16, 8, 0]) {
        color = color * 256 + Math.round((((a >>> shift) & 255) + ((b >>> shift) & 255)) / 2);
    }
    return color;
}

export function buildMesh(object, resources, colorAt, defaultSlot) {
    const { positions: source, indices: faces, paint, styles } = object.mesh;
    if (!faces.length) throw new Error('模型网格没有三角面');
    const fallback = colorAt(defaultSlot) ?? rgba('#bfc4cc');
    const parsed = new Map();
    // 整件同色时直接生成导出数据，避免同时保留数百万个面的临时索引和色值。
    if (!paint.size && !styles.size) {
        const vertexCount = source.length / 3;
        if (faces.some((id) => id >= vertexCount)) throw new Error('三角面引用了不存在的顶点');
        const color = object.pid ? propertyColor(object.pid, object.pindex ?? 0) : fallback;
        return {
            positions: Float64Array.from(source),
            indices: Uint32Array.from(faces),
            colors: new Uint32Array(faces.length).fill(color),
            sourceFaces: faces.length / 3
        };
    }
    const positions = source.slice();
    const midpoints = new Map();
    const leaves = [],
        shades = [];
    const edge = (a, b) => (a < b ? a + '/' + b : b + '/' + a);

    function midpoint(a, b) {
        const key = edge(a, b);
        if (midpoints.has(key)) return midpoints.get(key);
        const id = positions.length / 3;
        for (let axis = 0; axis < 3; axis++)
            positions.push((positions[a * 3 + axis] + positions[b * 3 + axis]) / 2);
        midpoints.set(key, id);
        return id;
    }

    function propertyColor(pid, index) {
        const entries = resources.get(pid);
        if (!entries) throw new Error('不支持或缺失的材质资源（如纹理）：' + pid);
        const value = entries[index];
        if (!parsed.has(value)) parsed.set(value, rgba(value));
        return parsed.get(value);
    }

    for (let offset = 0; offset < faces.length; offset += 3) {
        const face = offset / 3,
            triangle = faces.slice(offset, offset + 3);
        if (triangle.some((id) => id >= source.length / 3))
            throw new Error('三角面引用了不存在的顶点');
        const [pid = object.pid, p1 = object.pindex ?? 0, p2 = p1, p3 = p1] =
            styles.get(face) ?? [];
        const colors = pid
            ? [p1, p2, p3].map((p) => propertyColor(pid, p))
            : [fallback, fallback, fallback];
        const code = paint.get(face);
        if (!code) {
            leaves.push(...triangle);
            shades.push(...colors);
            continue;
        }
        // 同一顶点可在不同面有不同颜色；渐变只在本面内部插值。
        const local =
            colors[0] === colors[1] && colors[1] === colors[2]
                ? null
                : new Map(triangle.map((v, i) => [v, colors[i]]));
        const split = local
            ? (a, b) => {
                  const id = midpoint(a, b);
                  local.set(id, averageColor(local.get(a), local.get(b)));
                  return id;
              }
            : midpoint;
        visitPaint(code, triangle, split, (a, b, c, slot) => {
            leaves.push(a, b, c);
            if (!slot && local) {
                shades.push(local.get(a), local.get(b), local.get(c));
                return;
            }
            const color = slot ? colorAt(slot) : colors[0];
            if (color === undefined) throw new Error('工程缺少涂色使用的耗材颜色：' + slot);
            shades.push(color, color, color);
        });
    }
    if (!leaves.length) throw new Error('模型网格没有三角面');
    if (!midpoints.size) return pack(positions, leaves, shades, faces.length / 3);

    // 将相邻面沿同一中点拆开，保持可导出网格的边连接，避免色块边缘出现 T 接点。
    const indices = [],
        colors = [];

    function conform(a, b, c, ca, cb, cc) {
        const stack = [[a, b, c, ca, cb, cc]];
        while (stack.length) {
            let [x, y, z, cx, cy, cz] = stack.pop();
            let split = false;
            for (let side = 0; side < 3; side++) {
                const mid = midpoints.get(edge(x, y));
                if (mid !== undefined) {
                    const shade = averageColor(cx, cy);
                    stack.push([x, mid, z, cx, shade, cz], [mid, y, z, shade, cy, cz]);
                    split = true;
                    break;
                }
                [x, y, z] = [y, z, x];
                [cx, cy, cz] = [cy, cz, cx];
            }
            if (!split) {
                indices.push(x, y, z);
                colors.push(cx, cy, cz);
            }
        }
    }

    for (let i = 0; i < leaves.length; i += 3)
        conform(leaves[i], leaves[i + 1], leaves[i + 2], shades[i], shades[i + 1], shades[i + 2]);
    return pack(positions, indices, colors, faces.length / 3);
}

function pack(positions, indices, colors, sourceFaces) {
    return {
        // 导出保留 XML 数值精度，仅在生成 WebGL 属性时转为 Float32。
        positions: Float64Array.from(positions),
        indices: Uint32Array.from(indices),
        colors: Uint32Array.from(colors),
        sourceFaces
    };
}
