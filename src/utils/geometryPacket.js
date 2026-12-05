import { Box3, Sphere, BufferGeometry, BufferAttribute } from 'three';

// STL 和 FCOL 的最终几何由当前 Worker 独占，可以直接移交缓冲区。
export function packGeometry(geometry, reuseBounds = false) {
    if (!reuseBounds || !geometry.boundingBox) geometry.computeBoundingBox();
    if (!reuseBounds || !geometry.boundingSphere) geometry.computeBoundingSphere();
    const attributes = {};
    const buffers = new Set();
    for (const [name, { array, itemSize, normalized }] of Object.entries(geometry.attributes)) {
        attributes[name] = { array, itemSize, normalized };
        buffers.add(array.buffer);
    }
    const indices = geometry.index?.array;
    if (indices) buffers.add(indices.buffer);
    const { min, max } = geometry.boundingBox;
    const { center, radius } = geometry.boundingSphere;
    return {
        result: {
            attributes,
            indices,
            groups: geometry.groups,
            min: min.toArray(),
            max: max.toArray(),
            center: center.toArray(),
            radius
        },
        transfer: [...buffers]
    };
}

export function unpackGeometry(packet) {
    const geometry = new BufferGeometry();
    for (const [name, { array, itemSize, normalized }] of Object.entries(packet.attributes)) {
        geometry.setAttribute(name, new BufferAttribute(array, itemSize, normalized));
    }
    if (packet.indices) geometry.setIndex(new BufferAttribute(packet.indices, 1));
    geometry.groups = packet.groups;
    geometry.boundingBox = new Box3();
    geometry.boundingBox.min.fromArray(packet.min);
    geometry.boundingBox.max.fromArray(packet.max);
    geometry.boundingSphere = new Sphere();
    geometry.boundingSphere.center.fromArray(packet.center);
    geometry.boundingSphere.radius = packet.radius;
    return geometry;
}
