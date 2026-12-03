import {
    Mesh,
    LineSegments,
    LineBasicMaterial,
    TorusKnotGeometry,
    MeshStandardMaterial
} from 'three';

// 沿管道的经纬线取样，展示建模网格。示例仅属于预览场景。
export function createSampleKnot() {
    const rings = 96;
    const sides = 14;
    const surface = new TorusKnotGeometry(1, 0.33, rings, sides);
    const sample = new Mesh(
        surface,
        new MeshStandardMaterial({
            color: 0x16616a,
            roughness: 0.65,
            polygonOffset: true,
            polygonOffsetFactor: 1,
            polygonOffsetUnits: 1
        })
    );
    const edges = [];
    for (let ring = 0; ring < rings; ring++) {
        for (let side = 0; side < sides; side++) {
            const vertex = ring * (sides + 1) + side;
            edges.push(vertex, vertex + sides + 1);
            if (ring % 2 === 0) edges.push(vertex, vertex + 1);
        }
    }
    const lattice = surface.clone();
    lattice.setIndex(edges);
    sample.add(new LineSegments(lattice, new LineBasicMaterial({ color: 0x88f6da })));
    sample.rotation.set(-0.65, 0.48, 0.25);
    return sample;
}
