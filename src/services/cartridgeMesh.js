import * as THREE from 'three';

export function loadCartridgeLabel(url, loader, onReady) {
    const label = loader.load(url, (texture) => {
        // 按封签宽高比居中裁图，保留原像素比例。
        const aspect = texture.image.width / texture.image.height;
        const labelAspect = 2.12 / 0.93;
        texture.repeat.set(Math.min(1, labelAspect / aspect), Math.min(1, aspect / labelAspect));
        texture.offset.set((1 - texture.repeat.x) / 2, (1 - texture.repeat.y) / 2);
        onReady();
    });
    label.colorSpace = THREE.SRGBColorSpace;
    label.magFilter = THREE.NearestFilter;
    return label;
}

export function createCartridge(contactColor) {
    const cartridge = new THREE.Group();
    const outline = new THREE.Shape();
    outline.moveTo(-1.25, -0.63);
    outline.lineTo(-1.25, 0.65);
    outline.lineTo(-1.17, 0.73);
    outline.lineTo(0.88, 0.73);
    outline.lineTo(0.88, 0.58);
    outline.lineTo(1.22, 0.58);
    outline.lineTo(1.22, -0.64);
    outline.lineTo(1.14, -0.72);
    outline.lineTo(-1.16, -0.72);
    outline.closePath();

    const shell = new THREE.Mesh(
        new THREE.ExtrudeGeometry(outline, {
            depth: 0.32,
            bevelThickness: 0.045,
            bevelSize: 0.035,
            bevelSegments: 1
        }),
        new THREE.MeshStandardMaterial({
            roughness: 0.46,
            metalness: 0.24
        })
    );
    shell.position.z = -0.18;
    cartridge.add(shell);

    const frame = new THREE.Mesh(
        new THREE.BoxGeometry(2.22, 1.03, 0.09),
        new THREE.MeshStandardMaterial({ color: 0x142738, roughness: 0.58 })
    );
    frame.position.set(-0.015, 0, 0.2);
    const artwork = new THREE.Mesh(
        new THREE.PlaneGeometry(2.12, 0.93),
        new THREE.MeshBasicMaterial()
    );
    artwork.position.z = 0.047;
    frame.add(artwork);
    cartridge.add(frame);

    const contacts = new THREE.InstancedMesh(
        new THREE.BoxGeometry(0.07, 0.15, 0.1),
        new THREE.MeshStandardMaterial({ color: 0xeac579, metalness: 0.4, roughness: 0.38 }),
        10
    );
    const matrix = new THREE.Matrix4();
    const lights = new THREE.InstancedMesh(
        new THREE.PlaneGeometry(0.07, 0.15),
        new THREE.MeshBasicMaterial({
            color: contactColor,
            blending: THREE.AdditiveBlending,
            transparent: true,
            depthWrite: false,
            fog: false,
            toneMapped: false
        }),
        contacts.count
    );
    for (let i = 0; i < contacts.count; i++) {
        const x = (i - (contacts.count - 1) / 2) * 0.105;
        contacts.setMatrixAt(i, matrix.makeTranslation(x, -0.66, 0.17));
        lights.setMatrixAt(i, matrix.makeTranslation(x, -0.66, 0.221));
    }
    lights.visible = false;
    const intensity = new THREE.Color();
    cartridge.add(contacts, lights);
    cartridge.visible = false;
    return {
        group: cartridge,
        shell: shell.material,
        label: artwork.material,
        lightContacts(age) {
            const interval = 0.035;
            const fade = 0.19;
            lights.visible = age >= 0 && age < (contacts.count - 1) * interval + fade;
            if (!lights.visible) return;
            for (let i = 0; i < lights.count; i++) {
                const local = age - i * interval;
                const strength = local < 0 ? 0 : 1 - THREE.MathUtils.smoothstep(local, 0.045, fade);
                lights.setColorAt(i, intensity.setScalar(strength));
            }
            lights.instanceColor.needsUpdate = true;
        }
    };
}
