import * as THREE from 'three';

// 小比例教学模型，单位为场景坐标。朝观察者的一面为正 z 轴。
export function buildBody(layer) {
    const model = new THREE.Group();
    const skin = '#ffbf93';
    const ivory = '#ffefa9';
    const parts = new Map();
    const materials = new Map();
    const ball = new THREE.SphereGeometry(1, 24, 16);

    function paint(color) {
        if (!materials.has(color))
            materials.set(color, new THREE.MeshStandardMaterial({ color, roughness: 0.67 }));
        return materials.get(color);
    }

    function put(obj, id) {
        if (id !== undefined) {
            obj.userData.organ = id;
            if (!parts.has(id)) parts.set(id, []);
            parts.get(id).push(obj);
        }
        model.add(obj);
        return obj;
    }

    function oval(x, y, z, w, h, d, color, id, angle = 0) {
        const mesh = new THREE.Mesh(ball, paint(color));
        mesh.position.set(x, y, z);
        mesh.scale.set(w, h, d);
        mesh.rotation.z = angle;
        return put(mesh, id);
    }

    function tube(points, r, color, id) {
        const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)));
        const mesh = new THREE.Mesh(
            new THREE.TubeGeometry(curve, points.length * 5, r, 8),
            paint(color)
        );
        return put(mesh, id);
    }
    const front = layer === 2;
    const bones = layer === 1;
    const head = front ? 1.35 : 1.63;
    const radius = front ? 1.14 : 0.66;
    oval(
        0,
        head,
        -0.05,
        radius,
        radius,
        radius * 0.91,
        bones ? ivory : skin,
        bones ? 8 : undefined
    );
    if (!bones) oval(0, head + 0.27, -0.22, radius * 1.06, radius * 0.9, radius * 0.9, '#754137');
    if (!front && !bones) {
        for (let i = -2; i <= 2; i++)
            oval(i * 0.19, 1.99 - 0.04 * i * i, 0.32, 0.24, 0.23, 0.28, '#f5828b', 3);
    }
    for (const side of [-1, 1]) {
        const x = side * radius;
        if (!bones) {
            oval(
                x,
                head - 0.05,
                0,
                0.21 * radius,
                0.31 * radius,
                0.21 * radius,
                '#fc886d',
                front ? 5 : undefined
            );
            oval(
                x * 0.39,
                head - 0.04,
                radius * 0.8,
                0.126 * radius,
                0.156 * radius,
                0.09,
                '#293858',
                front ? 4 : undefined
            );
            oval(
                x * 0.39 - 0.03,
                head + 0.01,
                radius * 0.883,
                0.036 * radius,
                0.04 * radius,
                0.02,
                'white',
                front ? 4 : undefined
            );
            oval(
                0.58 * x,
                head - 0.23 * radius,
                radius * 0.69,
                0.14 * radius,
                0.073 * radius,
                0.05,
                '#ff827f'
            );
        } else oval(x * 0.4, head, 0.48, 0.16, 0.165, 0.08, '#755451', 8);
    }
    if (!bones) {
        oval(
            0,
            head - 0.21 * radius,
            radius * 0.89,
            0.105 * radius,
            0.079 * radius,
            0.104 * radius,
            '#f47a5c',
            front ? 6 : undefined
        );
        oval(
            0,
            head - 0.43 * radius,
            radius * 0.798,
            0.185 * radius,
            0.108 * radius,
            0.07,
            '#923b49',
            front ? 7 : undefined
        );
        oval(
            0,
            head - 0.47 * radius,
            radius * 0.837,
            0.12 * radius,
            0.053 * radius,
            0.055,
            '#ff9395',
            front ? 7 : undefined
        );
    }
    if (front) {
        for (const i of [-1, 0, 1])
            oval(i * 0.46, head + 0.89, 0.42, 0.44, 0.31, 0.36, '#784738', undefined, i * 0.32);
        return { model, parts };
    }
    for (const side of [-1, 1]) {
        const x = side;
        if (bones) {
            oval(0.39 * x, -2.02, -0.06, 0.12, 0.32, 0.12, ivory);
            oval(0.37 * x, -1.8, -0.06, 0.15, 0.13, 0.13, '#efc884');
        } else oval(0.36 * x, -1.68, -0.09, 0.2, 0.69, 0.2, '#12949a', undefined, 0.07 * x);
        oval(0.4 * x, -2.28, 0.07, 0.29, 0.18, 0.36, '#1b526d');
        oval(0.91 * x, -0.04, -0.01, 0.15, 0.84, 0.15, bones ? ivory : skin, undefined, x * 0.28);
        oval(1.12 * x, -0.81, 0.02, 0.18, 0.21, 0.18, skin);
    }
    oval(0, -1.13, -0.14, 0.67, 0.26, 0.31, bones ? ivory : '#246b8d');
    if (bones) {
        for (let n = 0; n < 14; n++)
            oval(0, 1.08 - n * 0.167, -0.17, 0.142, 0.081, 0.14, '#ffbd5c', 10);
        for (const side of [-1, 1]) {
            for (let n = 0; n < 6; n++) {
                const y = 0.77 - 0.15 * n;
                tube(
                    [
                        [0.05 * side, y, -0.17],
                        [0.6 * side, y - 0.05, 0],
                        [0.51 * side, y - 0.15, 0.34],
                        [0.14 * side, y - 0.21, 0.4]
                    ],
                    0.048,
                    ivory,
                    9
                );
            }
            oval(0.35 * side, -1.43, 0, 0.15, 0.37, 0.15, ivory, 11);
        }
    } else {
        oval(0, -0.15, -0.19, 0.8, 1.16, 0.34, '#4eb5ba');
        tube(
            [
                [0, 1.12, 0.28],
                [0, 0.66, 0.26],
                [0.26, 0.4, 0.3]
            ],
            0.088,
            '#6fd9e2',
            14
        );
        tube(
            [
                [0, 0.66, 0.26],
                [-0.26, 0.4, 0.3]
            ],
            0.088,
            '#6fd9e2',
            14
        );
        for (const side of [-1, 1])
            oval(0.386 * side, 0.35, 0.21, 0.29, 0.44, 0.235, '#ff9fa9', 1, 0.21 * side);
        oval(0.062, 0.162, 0.49, 0.18, 0.244, 0.19, '#d53156', 0, -0.46);
        oval(0.197, 0.17, 0.49, 0.14, 0.221, 0.175, '#e93c5e', 0, -0.38);
        tube(
            [
                [0.08, 0.26, 0.48],
                [0.04, 0.43, 0.46],
                [0.17, 0.45, 0.42],
                [0.2, 0.3, 0.4]
            ],
            0.051,
            '#d63742',
            0
        );
        oval(-0.234, -0.25, 0.36, 0.432, 0.192, 0.27, '#9b4748', 13, 0.13);
        tube(
            [
                [0.12, -0.05, 0.26],
                [0.21, -0.31, 0.34],
                [0.43, -0.31, 0.34],
                [0.31, -0.481, 0.35],
                [0.11, -0.485, 0.35]
            ],
            0.141,
            '#f58855',
            2
        );
        tube(
            [
                [-0.41, -0.54, 0.25],
                [-0.41, -0.98, 0.23],
                [0.44, -0.98, 0.24],
                [0.48, -0.55, 0.24]
            ],
            0.083,
            '#ed8556'
        );
        tube(
            [
                [-0.26, -0.58, 0.27],
                [0.29, -0.64, 0.27],
                [-0.26, -0.76, 0.27],
                [0.29, -0.87, 0.27],
                [-0.21, -0.905, 0.27]
            ],
            0.064,
            '#ffbc69',
            12
        );
    }
    return { model, parts };
}
