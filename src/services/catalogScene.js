import * as THREE from 'three';

import { TOOL_INSERT_MS } from '@/config/tools';
import { createCartridge, loadCartridgeLabel } from './cartridgeMesh';
import { getToolCover } from '@/utils/toolCover';

const MOTION_PERIOD = 32;
const DEPTH = 8;
const FRONT_X = -0.62;
const SWAP_SECONDS = 0.48;

function createContours() {
    const group = new THREE.Group();
    const paths = [];
    const depths = [-2.8, -0.6, 1.25];
    depths.forEach((z, layer) => {
        const scale = (DEPTH - z) / DEPTH;
        const offset = layer * 0.054;
        const path = new THREE.CatmullRomCurve3(
            [
                new THREE.Vector3(-0.86, -0.34 - offset, z),
                new THREE.Vector3(-0.42, -0.27 - offset, z + 0.14),
                new THREE.Vector3(-0.07, -0.32 - offset, z + 0.28),
                new THREE.Vector3(0.2, -0.27 - offset, z + 0.12),
                new THREE.Vector3(0.42, -0.13 - offset, z - 0.14),
                new THREE.Vector3(0.86, -0.23 - offset, z - 0.28)
            ].map((point) => point.multiply(new THREE.Vector3(scale, scale, 1)))
        );

        // 每道轮廓都有受光的顶面、背光的侧面和独立的空间深度。
        const edge = path.getPoints(96);
        const vertices = [];
        const colors = [];
        const indices = [];
        const top = new THREE.Color([0x17313e, 0x244455, 0x366173][layer]);
        const side = new THREE.Color([0x101e29, 0x152b39, 0x1c3746][layer]);
        const bottom = new THREE.Color(0x0b1822);
        edge.forEach(({ x, y, z: depth }, index) => {
            vertices.push(x, y + 0.014, depth - 0.2, x, y, depth, x, y, depth, x, y - 0.019, depth);
            for (const color of [top, top, side, bottom]) colors.push(color.r, color.g, color.b);
            if (!index) return;
            const i = index * 4;
            indices.push(
                i - 4,
                i - 3,
                i,
                i,
                i - 3,
                i + 1,
                i - 2,
                i - 1,
                i + 2,
                i + 2,
                i - 1,
                i + 3
            );
        });
        const geometry = new THREE.BufferGeometry();
        geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
        geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
        geometry.setIndex(indices);
        group.add(
            new THREE.Mesh(
                geometry,
                new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide })
            ),
            new THREE.Line(
                new THREE.BufferGeometry().setFromPoints(edge),
                new THREE.LineBasicMaterial({ color: [0x315463, 0x447b88, 0x70c4ca][layer] })
            )
        );
        if (layer > 0) paths.push(path);
    });
    return { group, paths };
}

export function createCatalogScene(canvas, onArtworkReady, onSettled) {
    const renderer = new THREE.WebGLRenderer({
        canvas,
        antialias: true,
        alpha: true,
        powerPreference: 'low-power'
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x09131e, 0.048);
    const camera = new THREE.PerspectiveCamera(48, 1, 0.1, 90);
    const restPosition = new THREE.Vector3(0, 4.2, 13);
    camera.position.copy(restPosition);
    camera.lookAt(0, 0.4, -6);
    camera.updateMatrixWorld();

    const contours = createContours();
    const pulses = new THREE.InstancedMesh(
        new THREE.OctahedronGeometry(0.022),
        new THREE.MeshBasicMaterial({ color: 0x70bcb9 }),
        contours.paths.length
    );
    pulses.frustumCulled = false;
    scene.add(contours.group, pulses);
    const matrix = new THREE.Matrix4();
    const point = new THREE.Vector3();
    let disposed = false;
    const loader = new THREE.TextureLoader();
    const textures = new Map();
    const display = new THREE.Group();
    const contactColor = getComputedStyle(canvas).getPropertyValue('--ui-contact').trim();
    const cartridges = [createCartridge(contactColor), createCartridge(contactColor)];
    display.add(...cartridges.map(({ group }) => group));
    const light = new THREE.DirectionalLight(0xb4f7ff, 2.2);
    light.position.set(-3, 7, 8);
    const rim = new THREE.DirectionalLight(0x82d6ed, 1.8);
    rim.position.set(4, 2, -3);
    scene.add(light, rim, new THREE.AmbientLight(0xa0b8da, 1.0), display);
    let worldPerPixel = 1;
    let covers = [];
    let animate = false;
    let sceneTime = 0;
    let swapStart = null;
    let powerStart = null;
    let insertPath = '';
    let insertStart = 0;

    function artworkLoaded() {
        if (disposed) return;
        applyCovers();
        onArtworkReady();
    }

    function paint(cartridge, tool) {
        if (!tool) {
            cartridge.path = null;
            cartridge.group.visible = false;
            return false;
        }
        const texture = textures.get(getToolCover(tool));
        if (!texture?.image) return false;
        if (!cartridge.label.map) cartridge.label.needsUpdate = true;
        cartridge.label.map = texture;
        cartridge.shell.color.set(tool.posterColor ?? 0xb3b8cd);
        cartridge.path = tool.path;
        cartridge.group.visible = true;
        return true;
    }

    function applyCovers() {
        const [front, rear] = cartridges;
        const [next, alternate] = covers;
        if (!animate || insertPath || !next || !alternate || !front.group.visible) {
            swapStart = null;
            powerStart = null;
            paint(front, next);
            paint(rear, alternate);
            return;
        }
        // 飞行中的两张保留原封面，落位后只处理最近一次选择。
        if (swapStart !== null) return;
        if (front.path === next.path) {
            paint(rear, alternate);
            return;
        }
        if (paint(rear, next)) {
            powerStart = null;
            cartridges.reverse();
            swapStart = sceneTime;
        }
    }

    return {
        setCovers(tools) {
            if (tools[0]?.path !== covers[0]?.path) powerStart = null;
            covers = tools;
            for (const tool of tools) {
                const url = getToolCover(tool);
                if (!textures.has(url))
                    textures.set(url, loadCartridgeLabel(url, loader, artworkLoaded));
            }
            applyCovers();
            onArtworkReady();
        },

        setMotion(enabled) {
            animate = enabled;
            if (!enabled) applyCovers();
        },

        setInsertion(path) {
            insertPath = path;
            insertStart = performance.now();
            if (path) {
                applyCovers();
                powerStart = sceneTime;
            }
        },

        getLaunchPoint() {
            if (!display.visible || !cartridges[0].group.visible) return null;
            // 使用前排卡带的落位中心，换卡途中点击也能指向最终位置。
            const target = display.localToWorld(new THREE.Vector3(FRONT_X, 0, 0.2)).project(camera);
            const bounds = canvas.getBoundingClientRect();
            return {
                x: bounds.left + ((target.x + 1) * bounds.width) / 2,
                y: bounds.top + ((1 - target.y) * bounds.height) / 2
            };
        },

        resize(width, height) {
            renderer.setSize(width, height, false);
            camera.aspect = width / height;
            camera.updateProjectionMatrix();
            camera.position.copy(restPosition);
            const viewHeight = 2 * DEPTH * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
            const viewWidth = viewHeight * camera.aspect;
            contours.group.position.set(0, 0, -DEPTH);
            camera.localToWorld(contours.group.position);
            contours.group.quaternion.copy(camera.quaternion);
            contours.group.scale.set(viewWidth, viewHeight, 1);
            contours.group.updateMatrixWorld();

            worldPerPixel = viewHeight / height;
            display.quaternion.copy(camera.quaternion);
        },

        placeCartridges(x, y, width, height) {
            display.visible = width > 0 && y + height >= 0 && y < canvas.clientHeight;
            if (!display.visible) return;
            display.position.set(
                (x + width * 0.52 - canvas.clientWidth / 2) * worldPerPixel,
                (canvas.clientHeight / 2 - y - height / 2) * worldPerPixel,
                -DEPTH
            );
            display.position.applyQuaternion(camera.quaternion).add(restPosition);
            display.scale.setScalar(Math.min(height * 0.57, width * 0.235) * worldPerPixel);
        },

        render(time, pointerX, pointerY) {
            sceneTime = time;
            if (swapStart !== null && time - swapStart >= SWAP_SECONDS) {
                swapStart = null;
                applyCovers();
                const front = cartridges[0];
                if (swapStart === null && front.path === covers[0]?.path && front.group.visible) {
                    powerStart = time;
                    onSettled(front.path);
                }
            }
            camera.position.x = pointerX * 0.12;
            camera.position.y = restPosition.y + pointerY * 0.05;
            const cycle = time / MOTION_PERIOD;
            const angle = cycle * Math.PI * 2;
            const progress = swapStart === null ? 1 : (time - swapStart) / SWAP_SECONDS;
            const eased = THREE.MathUtils.smoothstep(progress, 0, 1);
            const arc = Math.sin(eased * Math.PI);
            cartridges.forEach(({ group, path, lightContacts }, i) => {
                lightContacts(i === 0 && powerStart !== null ? time - powerStart : -1);
                const depth = i === 0 ? 1 - eased : eased;
                const swing = i === 0 ? arc : -arc;
                const phase = angle + depth * 1.6;
                group.position.set(
                    depth * 1.36 + FRONT_X + swing * 1.12,
                    0.09 * Math.sin(phase) + depth * 0.16 + swing * 0.08,
                    -depth * 0.85 + swing * 0.42
                );
                group.rotation.set(
                    0.16 + Math.sin(phase) * 0.09,
                    -0.58 + Math.cos(phase) * 0.14 + pointerX * 0.12 - swing * 0.64,
                    0.08 - depth * 0.19 + swing * 0.1
                );
                if (animate && i === 0 && insertPath && path === insertPath) {
                    const press = THREE.MathUtils.smootherstep(
                        performance.now() - insertStart,
                        0,
                        TOOL_INSERT_MS
                    );
                    group.position.y -= press * 0.42;
                    group.position.z -= press * 0.5;
                    group.rotation.x += press * 0.12;
                }
            });
            contours.paths.forEach((path, i) => {
                path.getPointAt((cycle / 2 + 0.35 + i * 0.37) % 1, point);
                point.applyMatrix4(contours.group.matrixWorld);
                matrix.makeTranslation(point.x, point.y + 0.008, point.z + 0.025);
                pulses.setMatrixAt(i, matrix);
            });
            pulses.instanceMatrix.needsUpdate = true;
            renderer.render(scene, camera);
        },

        dispose() {
            disposed = true;
            scene.traverse((object) => {
                object.geometry?.dispose();
                object.material?.dispose();
                if (object.isInstancedMesh) object.dispose();
            });
            for (const texture of textures.values()) texture.dispose();
            textures.clear();
            renderer.dispose();
            renderer.forceContextLoss();
        }
    };
}
