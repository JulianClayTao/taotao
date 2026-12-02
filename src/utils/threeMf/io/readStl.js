import { Matrix4 } from 'three';
import { STLLoader } from 'three/addons/loaders/STLLoader.js';

// STL 没有单位，按打印工作流使用毫米；焊接共享顶点以便生成闭合的 3MF 网格。
export function readStl(buffer, name) {
    const geometry = new STLLoader().parse(buffer);
    const attribute = geometry.getAttribute('position');
    if (!attribute?.count || attribute.count % 3) throw new Error('STL 中没有有效的三角面');
    const positions = [],
        vertices = new Map();
    const indices = new Uint32Array(attribute.count),
        colors = new Uint32Array(attribute.count);
    const shade = geometry.getAttribute('color');
    for (let i = 0; i < indices.length; i++) {
        const x = attribute.getX(i),
            y = attribute.getY(i),
            z = attribute.getZ(i);
        if (![x, y, z].every(Number.isFinite)) throw new Error('STL 顶点中含有无效坐标');
        const key = x + ',' + y + ',' + z;
        if (!vertices.has(key)) {
            vertices.set(key, positions.length / 3);
            positions.push(x, y, z);
        }
        indices[i] = vertices.get(key);
        colors[i] = 0xb6bcc4ff;
        if (shade) {
            const rgb = shade.array.subarray(i * 3, i * 3 + 3);
            let packed = 0;
            for (const linear of rgb) {
                const srgb =
                    linear <= 0.0031308 ? 12.92 * linear : 1.055 * linear ** (1 / 2.4) - 0.055;
                packed = packed * 256 + Math.round(255 * Math.min(1, Math.max(0, srgb)));
            }
            colors[i] = packed * 256 + 255;
        }
    }
    return {
        meshes: [
            {
                positions: Float64Array.from(positions),
                indices,
                colors,
                sourceFaces: indices.length / 3
            }
        ],
        instances: [{ name, mesh: 0, matrix: new Matrix4().toArray() }]
    };
}
