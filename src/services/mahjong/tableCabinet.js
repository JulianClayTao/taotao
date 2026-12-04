import * as THREE from 'three';

import { cabinetSize } from '../../config/mahjongTable.js';

function cutCorners(width, length, cut) {
    const x = width / 2;
    const z = length / 2;
    return [
        new THREE.Vector2(-x + cut, -z),
        new THREE.Vector2(x - cut, -z),
        new THREE.Vector2(x, -z + cut),
        new THREE.Vector2(x, z - cut),
        new THREE.Vector2(x - cut, z),
        new THREE.Vector2(-x + cut, z),
        new THREE.Vector2(-x, z - cut),
        new THREE.Vector2(-x, -z + cut)
    ];
}

function rimGeometry(width, length) {
    // 从毡面到外壳共用一条截面：内坡缓升、肩部收圆，外壁落到饰条上。
    const rings = [
        [0.96, -0.02],
        [0.88, 0.012],
        [0.72, 0.077],
        [0.56, 0.13],
        [0.44, 0.145],
        [0.31, 0.14],
        [0.18, 0.105],
        [0.085, 0.04],
        [0.031, -0.045],
        [0.014, -0.14],
        [0.014, -0.335]
    ].map(([inset, height]) => ({
        corners: cutCorners(width - 2 * inset, length - 2 * inset, 0.55 - 0.34 * inset),
        height
    }));
    const positions = [];
    const indices = [];
    const sides = rings[0].corners.length;
    for (let side = 0; side < sides; side++) {
        const next = (side + 1) % sides;
        const start = positions.length / 3;
        for (const { corners, height } of rings) {
            for (const point of [corners[side], corners[next]]) {
                positions.push(point.x, height, point.y);
            }
        }
        for (let row = 0; row < rings.length - 1; row++) {
            const i = start + row * 2;
            indices.push(i, i + 1, i + 2, i + 1, i + 3, i + 2);
        }
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geometry.setIndex(indices);
    geometry.computeVertexNormals();
    return geometry;
}

export function addTableCabinet(scene, theme, keep, { dial = true, floorShadow = true } = {}) {
    function layer(width, length, bottom, height, cut, color, metalness) {
        const shape = new THREE.Shape(cutCorners(width, length, cut));
        const geometry = keep(
            new THREE.ExtrudeGeometry(shape, {
                depth: height,
                bevelThickness: 0.025,
                bevelSize: 0.025,
                bevelSegments: 1
            })
        );
        geometry.rotateX(-Math.PI / 2);
        const mesh = new THREE.Mesh(
            geometry,
            keep(
                new THREE.MeshStandardMaterial({
                    color,
                    metalness,
                    roughness: 0.5
                })
            )
        );
        mesh.position.y = bottom;
        scene.add(mesh);
        return mesh;
    }

    const { width, length, bottom } = cabinetSize;
    const shell = layer(width, length, bottom, 0.53, 0.55, theme.raised, 0.46);
    shell.castShadow = true;
    layer(20.94, 17.84, -0.4, 0.08, 0.54, theme.accent, 0.35);
    if (dial) layer(3.28, 2.07, 0.008, 0.04, 0.08, theme.line, 0.36);

    const enamel = new THREE.Color(theme.line).lerp(new THREE.Color(theme.accent), 0.04);
    const rail = new THREE.Mesh(
        keep(rimGeometry(width, length)),
        keep(new THREE.MeshStandardMaterial({ color: enamel, metalness: 0.22, roughness: 0.46 }))
    );
    rail.castShadow = rail.receiveShadow = true;
    scene.add(rail);

    const contacts = new THREE.InstancedMesh(
        keep(new THREE.BoxGeometry(0.18, 0.22, 0.025)),
        keep(
            new THREE.MeshStandardMaterial({
                color: theme.contact,
                metalness: 0.45,
                roughness: 0.37
            })
        ),
        10
    );
    const matrix = new THREE.Matrix4();
    for (let i = 0; i < contacts.count; i++) {
        contacts.setMatrixAt(i, matrix.makeTranslation((i - 4.5) * 0.27, -0.67, length / 2 + 0.03));
    }
    scene.add(keep(contacts));

    if (!floorShadow) return rail;
    const floor = new THREE.Mesh(
        keep(new THREE.PlaneGeometry(130, 130)),
        keep(new THREE.ShadowMaterial({ opacity: 0.28, depthWrite: false }))
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = bottom - 0.06;
    floor.receiveShadow = true;
    scene.add(floor);
    return rail;
}
