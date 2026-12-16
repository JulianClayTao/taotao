import * as THREE from 'three';

import { block, label, object, cylinder, material } from './primitives.js';

// 小鸟、花和叶片共用一份圆面几何，材质随展台一起回收。
function sculptor() {
    const sphere = new THREE.SphereGeometry(1, 32, 20);
    const surfaces = new Map();
    return (parent, color, x, y, z, rx, ry, rz, tilt = 0) => {
        if (!surfaces.has(color)) surfaces.set(color, material(color, 0));
        const part = object(parent, sphere, surfaces.get(color), x, y, z);
        part.scale.set(rx, ry, rz);
        part.rotation.z = tilt;
        return part;
    };
}

function pictureBook(root, soft) {
    const cover = material('#167c75', 0);
    const paper = material('#fff1c8', 0);
    const edge = material('#efc984', 0);
    for (const side of [-1, 1]) {
        const page = new THREE.Group();
        page.rotation.z = side * 0.085;
        page.position.set(side * 0.89, 0.1, 0);
        root.add(page);
        block(page, 0, 0, 0, 1.83, 0.16, 2.35, cover, 0.075);
        block(page, 0, 0.16, 0, 1.72, 0.22, 2.21, paper, 0.085);
        block(page, 0, 0.17, 0, 1.74, 0.025, 2.225, edge, 0.012);
        block(page, 0, 0.29, 0, 1.75, 0.08, 2.24, paper, 0.04);
    }
    soft(root, '#237573', 0, 0.14, 0, 0.17, 0.16, 1.22);
    const ribbon = block(root, -0.37, 0.15, 1.14, 0.23, 0.055, 0.59, material('#f07749'), 0.025);
    ribbon.rotation.x = 0.76;
    for (const [x, y, z, rx, ry] of [
        [0.24, 0.49, 0, 0.7, 0.19],
        [0.89, 0.53, -0.05, 0.75, 0.25],
        [1.34, 0.6, -0.28, 0.33, 0.18],
        [-1.07, 0.55, -0.45, 0.62, 0.24]
    ]) {
        soft(root, '#9ccd62', x, y, z, rx, ry, 0.74);
    }
    for (const [x, y, z, shade] of [
        [1.34, 0.98, 0.46, '#ffd15a'],
        [-1.46, 0.82, 0.52, '#f99791'],
        [1.08, 0.72, 0.79, '#fff5c2']
    ]) {
        soft(root, '#548f47', x, y - 0.18, z, 0.027, 0.23, 0.027);
        soft(root, '#6ba949', x - 0.09, y - 0.17, z, 0.13, 0.047, 0.055, -0.5);
        soft(root, '#519f48', x + 0.08, y - 0.21, z, 0.12, 0.044, 0.055, 0.62);
        for (let i = 0; i < 6; i++) {
            const a = (Math.PI * i) / 3;
            soft(
                root,
                shade,
                x + Math.cos(a) * 0.104,
                y + Math.sin(a) * 0.104,
                z,
                0.086,
                0.066,
                0.06,
                a
            );
        }
        soft(root, '#ee8e2d', x, y, z + 0.05, 0.083, 0.083, 0.06);
    }

    const card = new THREE.Group();
    card.position.set(-0.98, 1.12, 0.12);
    card.rotation.x = -0.19;
    card.rotation.z = 0.1;
    root.add(card);
    block(card, 0, 0, 0, 0.94, 1.19, 0.12, material('#ef9e40'), 0.06);
    block(card, 0, 0, 0, 0.845, 1.09, 0.14, paper, 0.07);
    label(card, 0, 0, 0.072, 0.75, 0.85, '鸟', '#fff4d6', '#285c56', 396);
    const back = label(card, 0, 0, -0.072, 0.75, 0.85, 'niǎo', '#fff4d6', '#285c56', 206);
    back.rotation.y = Math.PI;
    card.userData.action = 'word';
    return card;
}

export function buildBird(root) {
    const soft = sculptor();
    const card = pictureBook(root, soft);
    const bird = new THREE.Group();
    bird.position.set(0.43, 1.57, 0.12);
    bird.rotation.y = -0.22;
    root.add(bird);
    bird.userData.action = 'puzzle';

    // 身体、围兜、头顶绒毛和脚掌
    soft(bird, '#368cca', 0, -0.17, 0, 0.65, 0.62, 0.54);
    soft(bird, '#fdf2cd', 0, -0.23, 0.22, 0.54, 0.51, 0.41);
    soft(bird, '#49afe0', 0, 0.41, 0, 0.728, 0.67, 0.635);
    soft(bird, '#fdf2cd', 0, 0.295, 0.257, 0.642, 0.467, 0.48);
    soft(bird, '#2583c8', -0.07, 1.053, 0, 0.1, 0.23, 0.086, 0.52);
    soft(bird, '#62bfdf', 0.1, 1.04, 0, 0.092, 0.175, 0.075, -0.7);
    for (const side of [-1, 1]) {
        soft(bird, '#263846', side * 0.292, 0.445, 0.659, 0.079, 0.101, 0.062);
        soft(bird, '#fffefa', side * 0.292 - 0.019, 0.483, 0.713, 0.023, 0.026, 0.015);
        soft(bird, '#f69c80', side * 0.414, 0.253, 0.621, 0.108, 0.052, 0.026);
        soft(bird, '#f5a037', side * 0.24, -0.81, 0.18, 0.177, 0.093, 0.24);
    }
    const beak = cylinder(bird, 0, 0.315, 0.8, 0.025, 0.117, 0.21, material('#fb9821', 0), 24);
    beak.rotation.x = Math.PI / 2;
    beak.scale.z = 0.7;
    soft(bird, '#dc6143', 0, -0.055, 0.14, 0.628, 0.11, 0.49);
    soft(bird, '#f06a46', 0.43, -0.184, 0.59, 0.117, 0.24, 0.063, 0.57);

    // 左翼在字卡上方等孩子接回，淡色羽片标出拼合位置。
    const wings = [];
    const socket = soft(bird, '#a8dfea', -0.75, -0.045, -0.09, 0.42, 0.203, 0.15, -0.45);
    for (const side of [-1, 1]) {
        const wing = new THREE.Group();
        wing.position.set(side * 0.49, -0.13, -0.025);
        bird.add(wing);
        wings.push(wing);
        soft(wing, '#2878bd', side * 0.26, 0.07, 0, 0.42, 0.24, 0.19, side * 0.38);
        soft(wing, '#489fd8', side * 0.47, 0.23, 0.065, 0.4, 0.14, 0.133, side * 0.56);
        soft(wing, '#338dcc', side * 0.448, 0.043, 0.097, 0.353, 0.121, 0.12, side * 0.28);
        soft(wing, '#286cb4', side * 0.367, -0.092, 0.084, 0.257, 0.104, 0.12, side * 0.06);
    }
    const [loose] = wings;
    let flipped = false;
    let placed = false;
    return {
        signalAnchor: bird,
        act(action) {
            if (action === 'word') flipped = !flipped;
            if (action === 'puzzle') placed = !placed;
        },

        isAnimating() {
            return placed;
        },

        frame(time, hover, blend, dt, reduced, signal) {
            const lerp = THREE.MathUtils.lerp;
            card.rotation.y = lerp(card.rotation.y, flipped ? Math.PI : 0, blend);
            loose.position.x = lerp(loose.position.x, placed ? -0.49 : -1.025, blend);
            loose.position.y = lerp(loose.position.y, placed ? -0.13 : 0.64, blend);
            socket.visible = !placed;
            const soaring = placed && !reduced;
            const rise = soaring ? 0.37 + Math.sin(time * 3.2) * 0.065 : 0;
            bird.position.y = lerp(bird.position.y, 1.55 + rise + signal * 0.16, blend);
            bird.rotation.z = lerp(
                bird.rotation.z,
                soaring ? Math.sin(time * 2) * 0.082 : hover * 0.055,
                blend
            );
            const flutter = soaring ? Math.sin(time * 6) * 0.48 : 0;
            wings.forEach((wing, i) => {
                const direction = i === 0 ? -1 : 1;
                wing.rotation.z = lerp(
                    wing.rotation.z,
                    direction * (flutter + signal * 0.45),
                    blend
                );
            });
        }
    };
}
