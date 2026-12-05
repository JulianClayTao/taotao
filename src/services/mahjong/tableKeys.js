import * as THREE from 'three';

// 按键与牌桌共用渲染器。正交投影的单位是 CSS 像素，键面始终对齐原生按钮热区。
export function createTableKeys(controls, keep, theme) {
    const scene = new THREE.Scene();
    const camera = new THREE.OrthographicCamera(0, 1, 1, 0, 0.1, 500);
    camera.position.z = 200;
    scene.add(new THREE.HemisphereLight(0xffffff, 0x667989, 1.8));
    const light = new THREE.DirectionalLight(0xfff6e5, 2.6);
    light.position.set(-2, 4, 5);
    scene.add(light);

    const material = (color, metalness) =>
        keep(new THREE.MeshStandardMaterial({ color, metalness, roughness: 0.32 }));
    const socket = material(theme.raised, 0.48);
    const rim = material(theme.muted, 0.55);
    const finishes = new Map();
    const socketShape = keep(new THREE.CylinderGeometry(0.5, 0.47, 0.12, 48));
    const ringShape = keep(new THREE.CylinderGeometry(0.465, 0.48, 0.055, 48));
    // 旋转剖面形成圆弧倒角，键帽下压时仍可见独立的金属座圈。
    const profile = [
        [0, 0],
        [0.397, 0],
        [0.413, 0.025],
        [0.413, 0.13],
        [0.4, 0.155],
        [0.36, 0.17],
        [0.22, 0.18],
        [0, 0.182]
    ].map(([r, y]) => new THREE.Vector2(r, y));
    const capShape = keep(new THREE.LatheGeometry(profile, 48));
    const keys = [];

    function makeKey() {
        const group = new THREE.Group();
        group.rotation.x = 0.92;
        group.add(new THREE.Mesh(socketShape, socket));
        const ring = new THREE.Mesh(ringShape, rim);
        ring.position.y = 0.075;
        const cap = new THREE.Mesh(capShape, socket);
        group.add(ring, cap);
        scene.add(group);
        return { group, cap };
    }

    return function renderKeys(renderer) {
        const buttons = controls.querySelectorAll('button');
        if (!buttons.length) return;
        const rect = controls.getBoundingClientRect();
        camera.right = rect.width;
        camera.top = rect.height;
        camera.updateProjectionMatrix();
        while (keys.length < buttons.length) keys.push(makeKey());
        keys.forEach(({ group, cap }, i) => {
            const button = buttons[i];
            group.visible = !!button;
            if (!button) return;
            const box = button.getBoundingClientRect();
            group.scale.setScalar(box.width);
            group.position.set(
                box.left - rect.left + box.width / 2,
                rect.bottom - box.bottom + box.height / 2 - box.width * 0.1,
                0
            );
            cap.position.y = button.matches(':active, [data-pressed]') ? 0.015 : 0.12;
            const color = getComputedStyle(button).getPropertyValue('--finish').trim();
            if (!finishes.has(color)) finishes.set(color, material(color, 0.1));
            cap.material = finishes.get(color);
        });
        renderer.autoClear = false;
        renderer.clearDepth();
        renderer.render(scene, camera);
        renderer.autoClear = true;
    };
}
