import { Color, BufferGeometry, BufferAttribute } from 'three';

function linearColor(rgba, palette) {
    if (!palette.has(rgba)) {
        const rgb = new Color(rgba >>> 8);
        palette.set(rgba, [rgb.r, rgb.g, rgb.b, (rgba & 255) / 255]);
    }
    return palette.get(rgba);
}

// 每批最多一百万个完整三角面，最大的 Float32 RGBA 属性占 48 MB。
export function meshBatches(
    { positions, indices, colors },
    palette,
    knit,
    faceLimit = 1_000_000,
    onBatch
) {
    if (!Number.isSafeInteger(faceLimit) || faceLimit < 1)
        throw new RangeError('无效的预览分块面数');
    let sharedNormals;
    if (knit) {
        const surface = new BufferGeometry();
        surface.setAttribute('position', new BufferAttribute(positions, 3));
        surface.setIndex(new BufferAttribute(indices, 1));
        surface.computeVertexNormals();
        sharedNormals = surface.attributes.normal.array;
    }

    const batches = [];
    for (let start = 0; start < indices.length; start += faceLimit * 3) {
        const count = Math.min(indices.length - start, faceLimit * 3);
        const points = new Float32Array(count * 3);
        const geometry = new BufferGeometry();
        geometry.setAttribute('position', new BufferAttribute(points, 3));
        const normals = sharedNormals ? new Float32Array(points.length) : null;
        const first = colors[start];
        const uniform = colors.subarray(start, start + count).every((color) => color === first);
        const shades = uniform ? null : new Float32Array(count * 4);
        let transparent = false;
        for (let i = 0; i < count; i++) {
            const vertex = indices[start + i] * 3;
            for (let axis = 0; axis < 3; axis++) {
                points[i * 3 + axis] = positions[vertex + axis];
                if (normals) normals[i * 3 + axis] = sharedNormals[vertex + axis];
            }
            if (!shades) continue;
            const rgba = colors[start + i];
            shades.set(linearColor(rgba, palette), i * 4);
            transparent ||= (rgba & 255) < 255;
        }
        // 单色批次用材质表达 RGBA，省去逐顶点重复的颜色缓冲。
        if (uniform) {
            linearColor(first, palette);
            transparent = (first & 255) < 255;
        }
        if (!normals) geometry.computeVertexNormals();
        geometry.computeBoundingBox();
        batches.push({
            points,
            normals: normals ?? geometry.attributes.normal.array,
            shades,
            rgba: uniform ? first : null,
            transparent,
            min: geometry.boundingBox.min.toArray(),
            max: geometry.boundingBox.max.toArray()
        });
        onBatch?.(count / 3);
    }
    return batches;
}
