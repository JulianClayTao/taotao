import { Matrix4, Vector3, Triangle } from 'three';

import { stitch, knitHeight, ROW_HEIGHT_RATIO } from './pattern.js';
import { contourSampler } from './contours.js';

const IDENTITY = new Matrix4();
const FACE_BUDGET = 4000000;

function validateSolid(solid) {
    if (solid.status() !== 'NoError' || solid.isEmpty() || solid.volume() <= 0) {
        throw new Error('针织转换需要闭合且朝向正确的实体，请先修复模型的破面或法线。');
    }
}

// 只烘焙旋转、镜像和缩放，让针距在最终打印空间保持一致。平移仍由实例持有。
function physicalMesh(kernel, input, linear) {
    const xyz = new Float32Array(input.positions.length);
    const point = new Vector3();
    for (let i = 0; i < xyz.length; i += 3) {
        point.fromArray(input.positions, i).applyMatrix4(linear).toArray(xyz, i);
    }
    const indices = input.indices.slice();
    if (linear.determinant() < 0) {
        for (let i = 0; i < indices.length; i += 3) {
            [indices[i + 1], indices[i + 2]] = [indices[i + 2], indices[i + 1]];
        }
    }
    const faceID = Uint32Array.from({ length: indices.length / 3 }, (_, i) => i);
    const mesh = new kernel.Mesh({ numProp: 3, vertProperties: xyz, triVerts: indices, faceID });
    mesh.merge();
    return { mesh, xyz };
}

function interpolatedColors(input, xyz, refined) {
    const colors = new Uint32Array(refined.triVerts.length);
    const triangle = new Triangle(),
        vertex = new Vector3(),
        weights = new Vector3();
    for (let face = 0; face < refined.numTri; face++) {
        const source = refined.faceID[face] * 3;
        const [a, b, c] = input.colors.subarray(source, source + 3);
        const start = face * 3;
        if (a === b && b === c) {
            colors.fill(a, start, start + 3);
            continue;
        }
        triangle.a.fromArray(xyz, input.indices[source] * 3);
        triangle.b.fromArray(xyz, input.indices[source + 1] * 3);
        triangle.c.fromArray(xyz, input.indices[source + 2] * 3);
        for (let j = 0; j < 3; j++) {
            vertex.fromArray(refined.vertProperties, refined.triVerts[start + j] * refined.numProp);
            triangle.getBarycoord(vertex, weights);
            let color = 0;
            for (const shift of [24, 16, 8, 0]) {
                const channel =
                    ((a >>> shift) & 255) * weights.x +
                    ((b >>> shift) & 255) * weights.y +
                    ((c >>> shift) & 255) * weights.z;
                color = color * 256 + Math.max(0, Math.min(255, Math.round(channel)));
            }
            colors[start + j] = color;
        }
    }
    return colors;
}

function convertMesh(kernel, input, linear, pitch, relief, budget) {
    const { mesh, xyz } = physicalMesh(kernel, input, linear);
    const owned = [];
    try {
        const solid = new kernel.Manifold(mesh);
        owned.push(solid);
        validateSolid(solid);
        const step = pitch / 18;
        if ((solid.surfaceArea() * 2) / (step * step) > budget) {
            throw new Error('当前针距会生成过多三角面，请增大针距或分件转换。');
        }
        const fine = solid.refineToLength(step);
        owned.push(fine);
        if (fine.numTri() > budget)
            throw new Error('网格超过本次转换的内存预算，请增大针距或简化源模型。');
        const withNormals = fine.calculateNormals(0, 180);
        owned.push(withNormals);
        const refined = withNormals.getMesh();
        const colors = interpolatedColors(input, xyz, refined);
        const positions = new Float64Array(refined.numVert * 3);
        const { min, max } = solid.boundingBox();
        const columnAt = contourSampler(solid, min[2], max[2], pitch);
        const rowHeight = pitch * ROW_HEIGHT_RATIO;
        const cx = (min[0] + max[0]) / 2,
            cy = (min[1] + max[1]) / 2;
        for (let id = 0; id < refined.numVert; id++) {
            const offset = id * refined.numProp;
            const [x, y, z, nx, ny, nz] = refined.vertProperties.subarray(offset, offset + 6);
            const fromBed = Math.max(0, z - min[2]);
            // 首层完全保留，随后逐步增加纹深；底边不会被推出打印平面。
            const fade = Math.min(1, fromBed / Math.max(relief, pitch * 0.2));
            const flat = Math.min(1, Math.max(0, (Math.abs(nz) - 0.52) / 0.4));
            const column = flat < 1 ? columnAt(x, y, z) : undefined;
            let surface;
            if (column === undefined) {
                surface = knitHeight(x - cx, y - cy, fromBed, nx, ny, nz, pitch);
            } else {
                const side = stitch(column, fromBed / rowHeight);
                const top = flat ? stitch((x - cx) / pitch, (y - cy) / rowHeight) : 0;
                surface = side + flat * flat * (3 - 2 * flat) * (top - side);
            }
            const height = relief * fade * surface;
            positions[id * 3] = x + nx * height;
            positions[id * 3 + 1] = y + ny * height;
            positions[id * 3 + 2] = Math.max(min[2], z + nz * height);
        }
        const indices = refined.triVerts.slice();
        const welded = Uint32Array.from({ length: refined.numVert }, (_, i) => i);
        for (let i = 0; i < refined.mergeFromVert.length; i++)
            welded[refined.mergeFromVert[i]] = refined.mergeToVert[i];
        for (let i = 0; i < indices.length; i++) indices[i] = welded[indices[i]];
        // 验证实际位移后的网格，而非只检查细分前的输入。
        const output = new kernel.Manifold(
            new kernel.Mesh({
                numProp: 3,
                vertProperties: Float32Array.from(positions),
                triVerts: indices
            })
        );
        owned.push(output);
        validateSolid(output);
        return { positions, indices, colors, sourceFaces: input.sourceFaces };
    } catch (error) {
        if (error.name === 'ManifoldError' && error.message === 'Not manifold') {
            throw new Error('网格无法构成闭合实体，请先修复开口、重叠面或法线朝向。', {
                cause: error
            });
        }
        throw error;
    } finally {
        for (const solid of owned.reverse()) solid.delete();
    }
}

export function knitDocument(kernel, source, { pitch, relief }) {
    const validPitch = Number.isFinite(pitch) && pitch > 0;
    const validRelief = Number.isFinite(relief) && relief > 0;
    if (!validPitch || !validRelief || relief > pitch * 0.45) {
        throw new Error('针距和凸起高度须大于零，凸起高度最多为针距的 45%。');
    }
    const meshes = [],
        instances = [],
        variants = new Map();
    let budget = FACE_BUDGET;
    for (const item of source.instances) {
        const linear = new Matrix4().fromArray(item.matrix);
        linear.setPosition(0, 0, 0);
        const key = item.mesh + '|' + linear.elements.join(',');
        if (!variants.has(key)) {
            const mesh = convertMesh(
                kernel,
                source.meshes[item.mesh],
                linear,
                pitch,
                relief,
                budget
            );
            budget -= mesh.indices.length / 3;
            variants.set(key, meshes.length);
            meshes.push(mesh);
        }
        const matrix = IDENTITY.toArray();
        matrix.splice(12, 3, ...item.matrix.slice(12, 15));
        instances.push({ ...item, mesh: variants.get(key), matrix });
    }
    return { meshes, instances };
}
