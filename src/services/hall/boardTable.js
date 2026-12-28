import * as THREE from 'three';

import { block, object, cylinder, material } from './primitives.js';
import { getToolCover } from '../../utils/toolCover.js';
import { lamps } from '../../config/exhibitBench.js';

// 桌游盒与目录使用同一张封面。棋盘、棋子和骰子仅在展馆中创建。
export function buildBoardTable(root, games, wake) {
    const wood = material('#a36038');
    const ivory = material('#ffedc0');
    const jade = material('#186552');
    const gold = material('#e6ae56', 0.53);
    const trim = new THREE.MeshBasicMaterial({ color: lamps[0].color });
    const lampColor = trim.color.clone();
    const warm = new THREE.Color('#ffe083');
    const table = block(root, 0, 0.25, 0, 3.16, 0.47, 2.1, wood, 0.11);
    block(table, 0, 0, 0, 3.17, 0.09, 2.11, gold, 0.04);
    block(root, 0, 0.49, 0, 3.14, 0.11, 2.06, jade, 0.05);

    // 让交错的木格共用一次绘制。
    const square = new THREE.InstancedMesh(new THREE.BoxGeometry(0.371, 0.02, 0.371), ivory, 20);
    const position = new THREE.Matrix4();
    let cursor = 0;
    for (let row = 0; row < 5; row++) {
        for (let col = row % 2; col < 8; col += 2) {
            square.setMatrixAt(
                cursor++,
                position.makeTranslation((col - 3.5) * 0.37, 0.55, (row - 2) * 0.37)
            );
        }
    }
    square.receiveShadow = true;
    root.add(square);

    const box = new THREE.Group();
    root.add(box);
    box.position.set(0, 1.58, -0.44);
    box.rotation.x = -0.12;
    box.userData.action = 'swap';
    block(box, 0, 0, 0, 2.98, 1.99, 0.49, jade, 0.07);
    block(box, 0, 0, 0.14, 3.02, 2.02, 0.15, gold, 0.05);
    block(box, 0, 0, 0.248, 2.85, 1.8, 0.03, trim, 0.015);
    const cover = object(
        box,
        new THREE.PlaneGeometry(2.78, 1.68),
        new THREE.MeshBasicMaterial({ toneMapped: false }),
        0,
        0,
        0.27
    );
    const title = document.createElement('canvas');
    title.width = 512;
    title.height = 80;
    const ink = title.getContext('2d');
    const nameplate = new THREE.CanvasTexture(title);
    nameplate.colorSpace = THREE.SRGBColorSpace;
    object(
        root,
        new THREE.PlaneGeometry(1.96, 0.31),
        new THREE.MeshBasicMaterial({ map: nameplate, toneMapped: false }),
        0,
        0.26,
        1.062
    );

    const profile = [
        [0, 0],
        [0.29, 0],
        [0.31, 0.045],
        [0.31, 0.12],
        [0.27, 0.16],
        [0.24, 0.18],
        [0.2, 0.27],
        [0.14, 0.44],
        [0.13, 0.57],
        [0.19, 0.59],
        [0.2, 0.65],
        [0.15, 0.69],
        [0, 0.69]
    ].map(([x, y]) => new THREE.Vector2(x, y));
    const base = new THREE.LatheGeometry(profile, 24);
    const head = new THREE.SphereGeometry(0.237, 24, 14);

    function pawn(x, z, size, surface) {
        const piece = new THREE.Group();
        root.add(piece);
        piece.position.set(x, 0.56, z);
        piece.scale.setScalar(size);
        piece.userData.action = 'power';
        object(piece, base, surface);
        cylinder(piece, 0, 0.128, 0, 0.303, 0.31, 0.034, gold, 24);
        object(piece, head, surface, 0, 0.88, 0);
        return piece;
    }

    const first = pawn(1.03, 0.42, 1.2, jade);
    const second = pawn(0.45, 0.72, 0.85, ivory);
    const die = block(root, -0.9, 0.93, 0.51, 0.74, 0.74, 0.74, ivory, 0.098);
    die.rotation.y = 0.29;
    die.userData.action = 'swap';
    const dots = new THREE.InstancedMesh(
        new THREE.CircleGeometry(0.061, 16),
        material('#ae3927'),
        21
    );
    die.add(dots);
    let dot = 0;

    // 三组对面点数之和为七。
    function face(roll, turn, points) {
        const rotate = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(roll, turn, 0));
        for (const [x, y] of points) {
            position.makeTranslation(x * 0.182, y * 0.182, 0.372);
            dots.setMatrixAt(dot++, position.premultiply(rotate));
        }
    }

    const half = Math.PI / 2;
    const pair = [
        [-1, -1],
        [1, 1]
    ];
    const corners = [...pair, [-1, 1], [1, -1]];
    face(0, 0, [...corners, [0, 0]]);
    face(0, Math.PI, pair);
    face(-half, 0, [[0, 0]]);
    face(half, 0, [...corners, [-1, 0], [1, 0]]);
    face(0, -half, [...pair, [0, 0]]);
    face(0, half, corners);

    const textures = new Map();
    const loader = new THREE.TextureLoader();
    let index = 0;
    let age = 1;
    let lit = true;
    let disposed = false;

    function showGame() {
        const game = games[index];
        const url = getToolCover(game);
        if (!textures.has(url)) {
            const image = loader.load(url, () => {
                if (!disposed) wake();
            });
            image.colorSpace = THREE.SRGBColorSpace;
            textures.set(url, image);
        }
        cover.material.map = textures.get(url);
        ink.fillStyle = '#174839';
        ink.fillRect(0, 0, 512, 80);
        ink.fillStyle = '#fff0bd';
        ink.textBaseline = 'middle';
        ink.textAlign = 'center';
        ink.font = 'bold 54px "Microsoft YaHei",sans-serif';
        ink.fillText(game.name, 256, 40, 488);
        nameplate.needsUpdate = true;
    }

    showGame();
    return {
        signalAnchor: die,

        act(action) {
            const lamp = lamps.find((item) => item.id === action);
            if (lamp) lampColor.set(lamp.color);
            if (action === 'swap') {
                index = (index + 1) % games.length;
                age = 0;
                lit = true;
                showGame();
            }
            if (action === 'power') lit = !lit;
            cover.material.color.setScalar(lit ? 1 : 0.42);
        },

        isAnimating() {
            return age < 1;
        },

        frame(time, hover, blend, dt, reduced, signal) {
            age = reduced ? 1 : Math.min(1, age + dt * 2.6);
            const jump = Math.sin(age * Math.PI);
            die.position.y = 0.93 + jump * 0.54;
            die.rotation.x = age * 2 * Math.PI;
            box.position.y = 1.58 + jump * 0.17;
            trim.color
                .copy(lampColor)
                .lerp(warm, signal)
                .multiplyScalar(lit ? 1 : 0.15);
            first.position.y = 0.56 + signal * 0.18;
            second.position.y = 0.56 + signal * 0.08;
        },

        selectedGame() {
            return games[index].path;
        },

        dispose() {
            disposed = true;
            // 当前贴图由展馆统一回收，只在这里释放已换下的封面。
            for (const map of textures.values()) if (map !== cover.material.map) map.dispose();
            textures.clear();
        }
    };
}
