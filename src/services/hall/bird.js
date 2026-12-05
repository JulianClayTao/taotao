import * as THREE from 'three';

import { block, label, outline, cylinder, material } from './primitives.js';

export function buildBird(root) {
    const wood = material('#966544'),
        paper = material('#f5e6b9');
    block(root, 0, 0.15, 0, 3.18, 0.25, 2.02, wood, 0.08);
    const board = new THREE.Group();
    board.rotation.x = -0.4;
    board.position.set(0, 0.85, -0.17);
    root.add(board);
    block(board, 0, 0, 0, 3.03, 1.65, 0.11, wood, 0.05);
    block(board, 0, 0, 0.078, 2.91, 1.53, 0.04, paper, 0.025);
    for (let n = -6; n <= 6; n++)
        outline(
            board,
            [
                [n * 0.21, -0.72, 0.104],
                [n * 0.21, 0.72, 0.104]
            ],
            '#c2bba0'
        );
    for (let n = -3; n <= 3; n++)
        outline(
            board,
            [
                [-1.4, n * 0.21, 0.104],
                [1.4, n * 0.21, 0.104]
            ],
            '#c2bba0'
        );
    const card = new THREE.Group();
    card.position.set(-0.96, -0.04, 0.17);
    board.add(card);
    block(card, 0, 0, 0, 0.61, 0.79, 0.065, material('#c98a57'), 0.032);
    label(card, 0, 0, 0.035, 0.56, 0.73, '鸟', '#fff0cc', '#344a40', 340);
    const back = label(card, 0, 0, -0.035, 0.56, 0.73, 'niǎo', '#f3e2b7', '#344a40', 185);
    back.rotation.y = Math.PI;
    card.userData.action = 'word';
    const pencil = cylinder(board, 0.89, -0.17, 0.15, 0.038, 0.038, 1.03, material('#ad552e'), 6);
    pencil.rotation.z = -0.63;
    for (const side of [-1, 1]) {
        const compass = cylinder(
            board,
            0.9 + side * 0.1,
            0.34,
            0.14,
            0.023,
            0.021,
            0.62,
            material('#ccaa63', 0.7),
            8
        );
        compass.rotation.z = side * 0.39;
    }
    const bird = new THREE.Group();
    bird.position.set(-0.08, 1.78, 0.18);
    root.add(bird);
    const wing = new THREE.Group(),
        socket = new THREE.Group();
    bird.add(wing, socket);
    const palette = {
        b: '#234a7d',
        i: '#467fb1',
        s: '#89cad0',
        w: '#fff1cc',
        r: '#d95a42',
        g: '#f2ad52'
    };
    const pattern = [
        '...b....................i',
        '...ib..................ii',
        '....ib...............iiib',
        '....sii............iiibb.',
        '.....siib........iiibb...',
        '......siib.....iiibbb....',
        '.......siibbbbiibbb......',
        '........bbiibbibbb.......',
        '.........biswwbbrg.......',
        '.......biiwwwwrg.........',
        '.....bbbswwwrr...........',
        '...bb..bbrrr.............',
        '.bb...bb.................',
        '.....b...................'
    ];
    const cells = new Map();
    const unit = 0.097;
    for (let row = 0; row < pattern.length; row++) {
        for (let col = 0; col < pattern[row].length; col++) {
            const key = pattern[row][col];
            if (key === '.') continue;
            const loose = row < 7 && col < 12;
            const id = key + (loose ? 'wing' : 'body');
            if (!cells.has(id)) cells.set(id, { key, loose, points: [] });
            const x = (col - 12) * unit,
                y = (7 - row) * unit;
            cells.get(id).points.push([x, y, 0.05 * Math.abs(x)]);
        }
    }
    const geo = new THREE.BoxGeometry(unit, unit, unit * 1.4);
    for (const { key, loose, points } of cells.values()) {
        const batch = new THREE.InstancedMesh(geo, material(palette[key]), points.length);
        points.forEach(([x, y, z], i) =>
            batch.setMatrixAt(i, new THREE.Matrix4().makeTranslation(x, y, z))
        );
        batch.castShadow = true;
        batch.receiveShadow = true;
        (loose ? wing : bird).add(batch);
        if (loose) {
            const ghost = new THREE.InstancedMesh(
                geo,
                new THREE.MeshBasicMaterial({
                    color: '#eed9a5',
                    wireframe: true,
                    transparent: true,
                    opacity: 0.18
                }),
                points.length
            );
            ghost.instanceMatrix.copy(batch.instanceMatrix);
            socket.add(ghost);
        }
    }
    bird.userData.action = 'puzzle';
    let flipped = false,
        placed = false;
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
            card.rotation.y = THREE.MathUtils.lerp(card.rotation.y, flipped ? Math.PI : 0, blend);
            wing.position.x = THREE.MathUtils.lerp(wing.position.x, placed ? 0 : -0.29, blend);
            wing.position.y = THREE.MathUtils.lerp(wing.position.y, placed ? 0 : -0.22, blend);
            socket.visible = !placed;
            bird.position.y = THREE.MathUtils.lerp(
                bird.position.y,
                1.83 + signal * 0.24 + (placed ? 0.32 : 0) + Math.sin(time * 1.6) * 0.045 * hover,
                blend
            );
            bird.rotation.z = placed ? Math.sin(time * 1.8) * 0.07 : 0;
            wing.rotation.y = (placed ? Math.sin(time * 3.1) * 0.33 : 0) + signal * 0.65;
        }
    };
}
