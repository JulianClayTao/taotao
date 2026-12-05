import * as THREE from 'three';
import { ConvexGeometry } from 'three/addons/geometries/ConvexGeometry.js';

import { block, label, object, outline, cylinder, material } from './primitives.js';
import { finishes } from '../../config/exhibitBench.js';

const coats = ['#7085fc', '#a481e7', '#60c2c6', '#e39b69'];

export function buildFox(root) {
    const casing = material('#162a44', 0.52),
        trim = material('#63ccf5', 0.48);
    block(root, 0, 1.7, -0.58, 3.1, 2.88, 0.13, casing, 0.11);
    block(root, 0, 1.7, -0.49, 2.99, 2.78, 0.04, material('#0e2339'), 0.05);
    label(
        root,
        0,
        2.91,
        -0.455,
        2.78,
        0.22,
        'FOX.glb                         ◇',
        '#1c3449',
        '#a0d8ed',
        28
    );
    for (let i = 0; i < 11; i++) {
        const x = -1.38 + i * 0.275;
        outline(
            root,
            [
                [x, 0.39, -0.45],
                [x, 2.72, -0.45]
            ],
            '#244253'
        );
    }
    for (let i = 0; i < 9; i++) {
        const y = 0.39 + i * 0.28;
        outline(
            root,
            [
                [-1.38, y, -0.45],
                [1.38, y, -0.45]
            ],
            '#244253'
        );
    }
    for (let i = 0; i < 3; i++)
        label(
            root,
            -1.25,
            2.52 - i * 0.27,
            -0.405,
            0.23,
            0.23,
            ['↖', '✥', '⟳'][i],
            i ? '#253b54' : '#29748c',
            '#e0f4ff',
            325
        );
    block(root, 0, 0.13, 0, 3.32, 0.18, 2.04, casing, 0.075);
    block(root, 0, 0.225, 0.02, 3.09, 0.035, 1.89, trim, 0.015);
    const fox = new THREE.Group();
    fox.position.set(-0.13, 0.32, 0.23);
    fox.rotation.y = -0.28;
    root.add(fox);
    const coat = material(coats[0], 0.2),
        cream = material('#e5ebff'),
        shade = material('#394d9f'),
        black = material('#131e39'),
        pink = material('#caaaff');
    for (const mat of [coat, cream, shade, pink]) mat.flatShading = true;
    function hull(parent, vertices, mat) {
        return object(
            parent,
            new ConvexGeometry(vertices.map((v) => new THREE.Vector3(...v))),
            mat
        );
    }
    function faceted(parent, x, y, z, sx, sy, sz, mat) {
        const part = object(parent, new THREE.IcosahedronGeometry(1, 0), mat, x, y, z);
        part.scale.set(sx, sy, sz);
        return part;
    }
    const body = faceted(fox, 0, 0.78, 0, 0.57, 0.86, 0.49, coat);
    body.rotation.x = -0.14;
    faceted(fox, 0, 1.0, 0.31, 0.43, 0.64, 0.26, cream);
    for (const side of [-1, 1]) {
        faceted(fox, side * 0.35, 0.4, -0.04, 0.36, 0.48, 0.39, coat);
        faceted(fox, side * 0.22, 0.32, 0.33, 0.13, 0.39, 0.14, shade);
        faceted(fox, side * 0.23, 0.1, 0.39, 0.14, 0.11, 0.21, black);
    }
    const head = new THREE.Group();
    head.position.set(0, 1.56, 0.06);
    head.rotation.z = -0.07;
    fox.add(head);
    faceted(head, 0, 0, 0, 0.63, 0.52, 0.46, coat);
    for (const side of [-1, 1]) {
        hull(
            head,
            [
                [side * 0.64, 0.06, 0],
                [side * 0.41, -0.23, 0.08],
                [side * 0.13, -0.16, 0.6],
                [side * 0.28, 0.09, 0.37],
                [0, -0.25, 0.24]
            ],
            cream
        );
        const eye = faceted(head, side * 0.255, 0.105, 0.355, 0.095, 0.045, 0.053, black);
        eye.rotation.z = side * 0.26;
    }
    faceted(head, 0, -0.11, 0.59, 0.088, 0.064, 0.07, black);
    function makeEar(side) {
        const ear = new THREE.Group();
        ear.position.set(side * 0.29, 0.21, 0);
        head.add(ear);
        hull(
            ear,
            [
                [-0.25, 0, 0.16],
                [0.25, 0, 0.16],
                [side * 0.18, 0.78, -0.07],
                [0, 0, -0.23]
            ],
            coat
        );
        hull(
            ear,
            [
                [-0.14, 0.07, 0.174],
                [0.14, 0.07, 0.174],
                [side * 0.15, 0.62, -0.012],
                [0, 0.12, 0.175]
            ],
            pink
        );
        return ear;
    }
    makeEar(-1);
    const ear = makeEar(1);
    ear.userData.action = 'reshape';
    outline(
        ear,
        [
            [-0.25, 0, 0.18],
            [0.18, 0.79, -0.05],
            [0.25, 0, 0.18],
            [-0.25, 0, 0.18]
        ],
        '#8cffff'
    );
    const axis = new THREE.Group();
    const tip = new THREE.Vector3(0.18, 0.78, -0.07);
    head.add(axis);
    ear.matrixAutoUpdate = false;
    const pickSurface = new THREE.MeshBasicMaterial({ visible: false });
    for (const [direction, col, action] of [
        [new THREE.Vector3(1, 0, 0), '#ff857d', 'earX'],
        [new THREE.Vector3(0, 1, 0), '#71f0ad', 'earY']
    ]) {
        const arrow = new THREE.ArrowHelper(direction, new THREE.Vector3(), 0.36, col, 0.1, 0.06);
        arrow.userData.action = action;
        // 整根细箭头都可抓取，且仍由展品自身的几何体处理遮挡。
        const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.34, 8), pickSurface);
        grip.position.y = 0.19;
        arrow.add(grip);
        axis.add(arrow);
    }
    // 一组渐收的截面构成连续蓬松的尾巴和浅色尾尖。
    const rings = [
        [0.25, 0.29, -0.19, 0.16],
        [0.68, 0.36, -0.22, 0.31],
        [0.98, 0.61, -0.21, 0.34],
        [1.13, 0.94, -0.22, 0.27],
        [1.13, 1.16, -0.22, 0.21],
        [1.05, 1.48, -0.2, 0.015]
    ];
    for (let i = 1; i < rings.length; i++) {
        const vertices = [];
        for (const [x, y, z, r] of rings.slice(i - 1, i + 1))
            for (let n = 0; n < 7; n++) {
                const a = (n * Math.PI * 2) / 7;
                vertices.push([
                    x + r * Math.cos(a),
                    y - r * 0.32 * Math.cos(a),
                    z + r * Math.sin(a)
                ]);
            }
        hull(fox, vertices, i >= 4 ? cream : coat);
    }
    // 共用实体几何体，略微外扩线框，让面片轮廓在模型旋转和耳尖变形后仍贴合。
    const wire = new THREE.MeshBasicMaterial({
        color: '#8dfff0',
        wireframe: true,
        toneMapped: false,
        transparent: true,
        opacity: 0.72,
        depthWrite: false
    });
    const shells = [];
    fox.traverse((part) => {
        if (part.isMesh && [coat, cream, shade, black, pink].includes(part.material))
            shells.push(part);
    });
    const overlays = shells.map((part) => {
        const edges = new THREE.Mesh(part.geometry, wire);
        edges.scale.setScalar(1.006);
        edges.visible = false;
        part.add(edges);
        return edges;
    });
    fox.userData.action = 'color';
    let wireEnabled = false,
        stretch = 1,
        lean = 0,
        dragging = false,
        colorIndex = 0;
    const swatches = coats.map((t, i) => {
        const ball = cylinder(root, -0.62 + i * 0.41, 0.315, 0.8, 0.143, 0.155, 0.075, material(t));
        ball.userData.action = 'color' + i;
        return ball;
    });
    return {
        signalAnchor: head,
        beginDrag(action, camera, bounds) {
            if (action !== 'earX' && action !== 'earY') return null;
            const horizontal = action === 'earX';
            const unit = horizontal ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0);
            const start = axis.getWorldPosition(new THREE.Vector3()).project(camera);
            const end = axis.localToWorld(unit).project(camera);
            // 把鼠标位移投影到当前视角下的轴向，转过镜头后拖动方向仍与箭头一致。
            const px = ((end.x - start.x) * bounds.width) / 2;
            const py = ((start.y - end.y) * bounds.height) / 2;
            const lengthSquared = Math.max(px * px + py * py, 64);
            const initialLean = lean;
            const initialStretch = stretch;
            dragging = true;
            return {
                move(dx, dy) {
                    const distance = (dx * px + dy * py) / lengthSquared;
                    if (horizontal)
                        lean = THREE.MathUtils.clamp(initialLean + distance, -0.38, 0.42);
                    else
                        stretch = THREE.MathUtils.clamp(
                            initialStretch + distance / tip.y,
                            0.6,
                            1.55
                        );
                },
                end() {
                    dragging = false;
                }
            };
        },
        act(action) {
            const finish = finishes.find((sample) => sample.id === action);
            if (finish) {
                for (const surface of [coat, shade, cream]) {
                    surface.metalness = finish.metalness;
                    surface.roughness = finish.roughness;
                }
            }
            if (action.startsWith('color')) {
                colorIndex =
                    action === 'color' ? (colorIndex + 1) % coats.length : Number(action.slice(5));
                coat.color.set(coats[colorIndex]);
            }
            if (action === 'reshape' || action === 'earY') stretch = stretch > 1.05 ? 0.78 : 1.28;
            if (action === 'wire') wireEnabled = !wireEnabled;
            if (action === 'earX') lean = lean > 0.05 ? -0.14 : 0.2;
        },
        frame(time, hover, blend, dt, reduced, signal) {
            for (const edges of overlays) edges.visible = wireEnabled || signal > 0.02;
            wire.opacity = wireEnabled ? 0.72 + 0.24 * signal : 0.92 * signal;
            if (!dragging) fox.rotation.y = -0.28 + Math.sin(time * 0.45) * 0.045 * hover;
            // 保持耳根固定，只有越靠近尖端的顶点才有越大的偏移。
            ear.matrix.makeScale(1, stretch, 1);
            ear.matrix.elements[4] = lean / tip.y;
            ear.matrix.setPosition(ear.position);
            ear.matrixWorldNeedsUpdate = true;
            axis.position.copy(tip).applyMatrix4(ear.matrix);
            swatches.forEach((s, i) => (s.position.y = i === colorIndex ? 0.35 : 0.31));
        }
    };
}
