import * as THREE from 'three';

import { block, object, material } from './primitives.js';

const keyColors = { tools: '#1a353d', learn: '#207966', games: '#352a40' };

function legendType(node, width, height, ink) {
    const canvas = document.createElement('canvas');
    const scale = 2;
    canvas.width = Math.ceil(width * scale);
    canvas.height = Math.ceil(height * scale);
    const pen = canvas.getContext('2d');
    const style = getComputedStyle(node);
    pen.scale(scale, scale);
    pen.font = style.fontWeight + ' ' + style.fontSize + ' ' + style.fontFamily;
    if (Array.isArray(ink)) {
        const gradient = pen.createLinearGradient(0, 0, width, 0);
        gradient.addColorStop(0, ink[0]);
        gradient.addColorStop(0.44, ink[0]);
        gradient.addColorStop(1, ink[1]);
        pen.fillStyle = gradient;
    } else pen.fillStyle = ink;
    pen.textBaseline = 'middle';
    const lines = [];
    let line = '';
    for (const c of node.textContent.trim()) {
        if (line && pen.measureText(line + c).width > width + 1) {
            lines.push(line);
            line = '';
        }
        line += c;
    }
    lines.push(line);
    const spacing = parseFloat(style.lineHeight) || parseFloat(style.fontSize) * 1.4;
    lines.forEach((text, i) =>
        pen.fillText(text, 0, height / 2 + (i - (lines.length - 1) / 2) * spacing)
    );
    return canvas;
}

function print(parent, node, box, ink, depth = 0) {
    const { x, y, w, h } = box;
    const canvas = legendType(node, w, h, ink);
    if (depth) {
        // 依字形轮廓逐行合并实心笔画，为标题生成有侧壁的凸字。
        const pixels = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height).data;
        const spans = [];
        for (let row = 0; row < canvas.height; row++) {
            let start = -1;
            for (let col = 0; col <= canvas.width; col++) {
                const filled =
                    col < canvas.width && pixels[(row * canvas.width + col) * 4 + 3] >= 128;
                if (filled && start === -1) start = col;
                if (!filled && start !== -1) {
                    spans.push([start, col, row]);
                    start = -1;
                }
            }
        }
        const sides = new THREE.InstancedMesh(
            new THREE.BoxGeometry(1, 1, 1),
            material('#8e9da9', 0.36),
            spans.length
        );
        const matrix = new THREE.Matrix4();
        spans.forEach(([left, right, row], i) => {
            matrix.makeScale((right - left) / 2, 0.5, depth);
            matrix.setPosition(
                x - w / 2 + (left + right) / 4,
                y + h / 2 - (row + 0.5) / 2,
                depth / 2
            );
            sides.setMatrixAt(i, matrix);
        });
        parent.add(sides);
    }
    const map = new THREE.CanvasTexture(canvas);
    map.colorSpace = THREE.SRGBColorSpace;
    const face = new THREE.MeshBasicMaterial({
        map,
        transparent: true,
        depthWrite: false,
        toneMapped: false
    });
    object(parent, new THREE.PlaneGeometry(w, h), face, x, y, depth + 0.08);
}

function arrow(parent, color) {
    const path = new THREE.Shape();
    const points = [
        [-7, -5],
        [-5, -7],
        [5, 3],
        [5, -3],
        [8, -3],
        [8, 8],
        [-3, 8],
        [-3, 5],
        [3, 5]
    ];
    points.forEach(([x, y], i) => (i ? path.lineTo(x, y) : path.moveTo(x, y)));
    path.closePath();
    object(
        parent,
        new THREE.ExtrudeGeometry(path, { depth: 1.6, bevelEnabled: false }),
        material(color),
        0,
        0,
        3
    );
}

export function createPlaque(legend, environment, hue) {
    const scene = new THREE.Scene();
    scene.environment = environment;
    scene.environmentIntensity = 0.22;
    const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 1000);
    camera.position.z = 500;
    scene.add(new THREE.HemisphereLight('#ffffff', '#8291a8', 1.7));
    const keyLight = new THREE.DirectionalLight('#ffeed6', 2.1);
    keyLight.position.set(-2, 4, 5);
    scene.add(keyLight);
    const root = new THREE.Group();
    // 斜投影让厚度可见，同时使面板正面的文字和点击区域对齐。
    root.matrixAutoUpdate = false;
    root.matrix.makeShear(0, 0, 0, 0, -0.26, 0.48);
    scene.add(root);
    const learning = legend.dataset.finish === 'learn';
    const keyColor = keyColors[legend.dataset.finish];
    const keys = [];
    let layoutKey = '';

    function clear() {
        const resources = new Set();
        root.traverse((part) => {
            if (part.isInstancedMesh) part.dispose();
            if (part.geometry) resources.add(part.geometry);
            if (part.material) {
                resources.add(part.material);
                if (part.material.map) resources.add(part.material.map);
            }
        });
        resources.forEach((asset) => asset.dispose());
        root.clear();
        keys.length = 0;
    }
    // 学习区使用圆形端头，正面仍与链接的点击范围对齐。
    function keyPlate(parent, x, y, z, w, h, d, paint, radius) {
        if (!learning) return block(parent, x, y, z, w, h, d, paint, radius);
        const r = h / 2;
        const edge = w / 2 - r;
        const shape = new THREE.Shape();
        shape.absarc(edge, 0, r, -Math.PI / 2, Math.PI / 2, false);
        shape.absarc(-edge, 0, r, Math.PI / 2, Math.PI * 1.5, false);
        shape.closePath();
        const geometry = new THREE.ExtrudeGeometry(shape, {
            depth: d,
            bevelEnabled: false,
            curveSegments: 16
        });
        return object(parent, geometry, paint, x, y, z - d / 2);
    }

    function makeKey(node, box, isArrow) {
        const group = new THREE.Group();
        group.position.set(box.x, box.y, 2);
        root.add(group);
        const cap = material(isArrow ? hue : keyColor, 0.12);
        const base = learning ? '#427768' : '#101a25';
        keyPlate(root, box.x, box.y - 1, -1, box.w, box.h, 4, material(base), 4);
        keyPlate(group, 0, 0, 0, box.w - 2, box.h - 3, 6, cap, 3);
        // 键帽和箭头使用实体模型，键面文字由同一热区的浏览器字体排版。
        let marker;
        if (isArrow) {
            marker = new THREE.Group();
            marker.position.x = box.w / 2 - 24;
            group.add(marker);
            arrow(marker, '#102931');
        }
        keys.push({ node, group, cap, marker, width: box.w });
    }
    return {
        scene,
        camera,
        resize(bounds) {
            const w = bounds.width,
                h = bounds.height;
            if (!w || !h) return;
            const title = legend.querySelector('h2');
            const marker = legend.querySelector('.entrance');
            const description = legend.querySelector('p');
            const buttons = [...legend.querySelectorAll('.controls button')];
            const boxes = [title, marker, description, ...buttons].map((node) => {
                const b = node.getBoundingClientRect();
                return {
                    x: b.left - bounds.left - w / 2 + b.width / 2,
                    y: h / 2 - b.top + bounds.top - b.height / 2,
                    w: b.width,
                    h: b.height
                };
            });
            const signature = JSON.stringify([w, h, boxes]);
            if (signature === layoutKey) return;
            layoutKey = signature;
            clear();
            Object.assign(camera, { left: -w / 2, right: w / 2, top: h / 2, bottom: -h / 2 });
            camera.updateProjectionMatrix();
            if (!learning) {
                // 一条分段金属灯带与凸字共面，给展品留出完整的暗色背景。
                const rail = material(hue);
                const left = boxes[0].x - boxes[0].w / 2;
                for (let i = 0; i < 3; i++)
                    block(
                        root,
                        left + 5 + i * 12,
                        boxes[0].y + boxes[0].h / 2 + 9,
                        1,
                        i === 2 ? 5 : 10,
                        2.3,
                        2,
                        rail,
                        0.5
                    );
            }
            const colors = learning ? ['#214a52', '#167465'] : ['#f2f5ed', hue];
            print(root, title, boxes[0], colors, learning ? 1.6 : 3.5);
            makeKey(marker, boxes[1], true);
            print(root, description, boxes[2], learning ? '#345653' : '#d3dbe1');
            buttons.forEach((node, index) => makeKey(node, boxes[index + 3], false));
        },
        frame(blend) {
            for (const { node, group, cap, marker, width } of keys) {
                const hot = node.matches(":hover, :focus-visible, [aria-pressed='true']");
                let z = hot ? 4 : 2;
                const pressed = node.matches(':active, .launching');
                if (pressed) z = -0.4;
                group.position.z = THREE.MathUtils.lerp(group.position.z, z, blend);
                cap.emissive.set(hot || pressed ? hue : 0);
                cap.emissiveIntensity = pressed ? 0.38 : 0.22;
                if (marker) {
                    const offset = pressed ? 4 : Number(hot) * 2;
                    marker.position.x = THREE.MathUtils.lerp(
                        marker.position.x,
                        width / 2 - 24 + offset,
                        blend
                    );
                    marker.position.y = THREE.MathUtils.lerp(marker.position.y, offset, blend);
                }
            }
        },
        dispose: clear
    };
}
