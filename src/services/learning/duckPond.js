import * as THREE from 'three';

import { block, object, cylinder, material } from '../hall/primitives.js';

export function createDuckPond(host, placeTargets) {
    const renderer = new THREE.WebGLRenderer({
        alpha: true,
        antialias: true,
        powerPreference: 'low-power'
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.7));
    renderer.setClearColor(0, 0);
    const scene = new THREE.Scene();
    const camera = new THREE.OrthographicCamera(-6, 6, 4, -4, 0.1, 60);
    camera.position.set(0, 11, 13);
    camera.lookAt(0, 0.3, 0);
    scene.add(new THREE.HemisphereLight('#fff8db', '#92baac', 2));
    const sun = new THREE.DirectionalLight('#fff2cc', 2.3);
    sun.position.set(-4, 8, 5);
    scene.add(sun);

    const surfaces = new Map();
    const sphere = new THREE.SphereGeometry(1, 20, 16);
    function paint(color) {
        if (!surfaces.has(color)) surfaces.set(color, material(color, 0));
        return surfaces.get(color);
    }

    function oval(parent, color, left, up, depth, width, height, length) {
        const shape = object(parent, sphere, paint(color), left, up, depth);
        shape.scale.set(width, height, length);
        return shape;
    }

    function layer(color, up, width, height, depth) {
        const disc = cylinder(scene, 0, up, 0, 1, 0.96, height, paint(color), 80);
        disc.scale.set(width, 1, depth);
    }

    layer('#ba8355', -0.48, 5.15, 0.48, 3.5);
    layer('#94b865', -0.18, 5.2, 0.22, 3.56);
    layer('#ffdf9f', -0.075, 4.88, 0.12, 3.22);
    layer('#65c5b3', -0.005, 4.7, 0.08, 3.03);
    layer('#59c9de', 0.03, 4.54, 0.024, 2.89);

    // 沿岸摆放水面高光，避开两排可点数的小鸭。
    for (let i = 0; i < 22; i++) {
        const angle = i * 2.4;
        const x = 4.02 * Math.cos(angle);
        const z = 2.54 * Math.sin(angle);
        oval(scene, '#9ce4e4', x, 0.047, z, 0.08 + (i % 3) * 0.045, 0.005, 0.025);
    }

    // 岸边的小景留在后方，池心的两排位置只用于点数。
    for (const [left, depth, height] of [
        [-3.25, -2.44, 1.7],
        [-4.05, -1.75, 1.12],
        [3.45, -2.3, 1.45]
    ]) {
        cylinder(scene, left, 0.3, depth, 0.11, 0.13, 0.8, paint('#975b3f'));
        oval(
            scene,
            '#57956c',
            left,
            height * 0.72,
            depth,
            height * 0.36,
            height * 0.56,
            height * 0.36
        );
        oval(
            scene,
            '#8fbd70',
            left - 0.2,
            height * 0.8,
            depth + 0.12,
            height * 0.24,
            height * 0.4,
            height * 0.23
        );
    }
    for (let plank = 0; plank < 5; plank++) {
        block(scene, 3.76, 0.14, -1.95 + plank * 0.25, 0.92, 0.14, 0.23, paint('#cb9766'), 0.04);
    }
    for (const left of [3.36, 4.15])
        cylinder(scene, left, 0.2, -0.92, 0.07, 0.07, 0.55, paint('#976943'));
    for (const [left, depth] of [
        [-3.8, 0.8],
        [-3.45, 1.08],
        [3.52, 1.14]
    ]) {
        oval(scene, '#80ac64', left, 0.07, depth, 0.32, 0.04, 0.24);
        for (let petal = 0; petal < 5; petal++) {
            const angle = petal * Math.PI * 0.4;
            oval(
                scene,
                '#ffd2bb',
                left + Math.cos(angle) * 0.09,
                0.14,
                depth + Math.sin(angle) * 0.09,
                0.1,
                0.07,
                0.1
            );
        }
        oval(scene, '#ffc253', left, 0.2, depth, 0.07, 0.06, 0.07);
    }

    const ducks = Array.from({ length: 10 }, () => {
        const duck = new THREE.Group();
        scene.add(duck);
        const ripple = object(
            duck,
            new THREE.TorusGeometry(0.49, 0.018, 6, 44),
            paint('#c2f1de'),
            0,
            0.07
        );
        ripple.rotation.x = Math.PI / 2;
        ripple.scale.y = 1.22;
        oval(duck, '#40afbe', 0, 0.053, 0.025, 0.43, 0.012, 0.52);
        const body = oval(duck, '#ffbf47', 0, 0.33, 0, 0.38, 0.31, 0.49);
        oval(duck, '#ffcb58', 0, 0.72, 0.17, 0.34, 0.34, 0.32);
        oval(duck, '#ff813a', 0, 0.66, 0.48, 0.16, 0.078, 0.19);
        oval(duck, '#ffbf47', 0, 0.47, -0.37, 0.17, 0.19, 0.19);
        for (const side of [-1, 1]) {
            oval(duck, '#43392e', side * 0.185, 0.78, 0.425, 0.04, 0.05, 0.037);
            oval(duck, '#fff9e6', side * 0.185 - 0.009, 0.807, 0.452, 0.012, 0.012, 0.012);
            oval(duck, '#ff9759', side * 0.233, 0.703, 0.405, 0.042, 0.022, 0.015);
            oval(duck, '#ffe088', side * 0.32, 0.4, -0.04, 0.12, 0.17, 0.27);
        }
        return { duck, body, ripple };
    });
    const observer = new ResizeObserver(resize);
    host.appendChild(renderer.domElement);
    observer.observe(host);
    resize();

    function projectTargets() {
        const positions = [];
        const unit = host.clientWidth / (camera.right - camera.left);
        for (const { duck } of ducks) {
            if (!duck.visible) continue;
            const point = duck.position.clone();
            point.y += 0.5 * duck.scale.y;
            point.project(camera);
            positions.push({
                left: `${(point.x + 1) * 50}%`,
                top: `${(1 - point.y) * 50}%`,
                width: `${unit * duck.scale.x}px`,
                height: `${unit * duck.scale.y * 1.16}px`
            });
        }
        placeTargets(positions);
    }

    function resize() {
        const width = host.clientWidth || 1;
        const height = host.clientHeight || 1;
        const aspect = width / height;
        const halfWidth = Math.max(4.7, 3.12 * aspect);
        Object.assign(camera, {
            left: -halfWidth,
            right: halfWidth,
            top: halfWidth / aspect,
            bottom: -halfWidth / aspect
        });
        camera.updateProjectionMatrix();
        renderer.setSize(width, height, false);
        renderer.render(scene, camera);
        projectTargets();
    }

    return {
        draw({ start, adding, change, counted, phase, tap }, progress, greeting, bounce) {
            const capacity = adding ? start + change : start;
            const columns = Math.min(5, capacity);
            ducks.forEach(({ duck, body, ripple }, index) => {
                const presence = THREE.MathUtils.clamp(
                    start + (adding ? progress : -progress) - index,
                    0,
                    1
                );
                duck.visible = presence > 0;
                if (!duck.visible) return;
                const travel = 1 - presence;
                const selected = counted.includes(index + 1);
                const left = ((index % 5) - (columns - 1) / 2) * (capacity <= 5 ? 1.5 : 1.36);
                const depth = (capacity <= 5 ? 0.35 : -0.84) + Math.floor(index / 5) * 1.95;
                const hop = tap?.slot === index + 1 ? bounce : 0;
                const nod = Math.sin(
                    Math.PI * THREE.MathUtils.clamp(greeting - index * 0.15, 0, 1)
                );
                duck.position.set(
                    left + travel * (3.75 - left),
                    hop * 0.24,
                    depth - travel * (depth + 1.05)
                );
                const size = capacity <= 5 ? 1.28 : 1;
                duck.scale.setScalar(Math.min(1, presence * 3) * size * (selected ? 1.12 : 1));
                duck.rotation.set(
                    -nod * 0.16 - hop * 0.2,
                    -0.42 + travel * (adding ? -0.9 : 2.15),
                    Math.sin(travel * Math.PI * 4) * 0.08 + nod * 0.15
                );
                body.material = paint(adding && index >= start ? '#ffa258' : '#ffbf47');
                ripple.material = paint(selected ? '#d15321' : '#c2f1de');
                ripple.scale.x = (selected ? 1.28 : 1) + hop * 0.28;
                ripple.position.y = 0.07 - (hop * 0.24) / duck.scale.y;
            });
            renderer.render(scene, camera);
            if (!greeting && !bounce && phase !== 'swim') projectTargets();
        },

        dispose() {
            observer.disconnect();
            const geometries = new Set();
            scene.traverse((item) => {
                if (item.geometry) geometries.add(item.geometry);
            });
            geometries.forEach((geometry) => geometry.dispose());
            surfaces.forEach((surface) => surface.dispose());
            renderer.dispose();
            renderer.domElement.remove();
        }
    };
}
