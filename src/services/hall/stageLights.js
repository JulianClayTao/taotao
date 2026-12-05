import * as THREE from 'three';

// 环形灯带围绕展台，中心留给模型和操作手柄。所有光效复用同一组几何体。
export function buildStageLights(display, color) {
    const group = new THREE.Group();
    group.position.y = -0.22;
    display.add(group);
    const surface = new THREE.MeshBasicMaterial({
        color,
        transparent: true,
        opacity: 0.48,
        depthWrite: false,
        toneMapped: false,
        side: THREE.DoubleSide
    });
    const rail = new THREE.Group();
    rail.rotation.x = -Math.PI / 2;
    group.add(rail);
    for (const angle of [0, Math.PI]) {
        const arc = new THREE.Mesh(
            new THREE.RingGeometry(2.12, 2.135, 80, 1, angle, Math.PI * 0.82),
            surface
        );
        rail.add(arc);
    }
    const glints = new THREE.BufferGeometry();
    const points = [];
    for (let i = 0; i < 52; i++) {
        const angle = (i * Math.PI * 2) / 52;
        for (const r of [2.18, i % 4 === 0 ? 2.26 : 2.205])
            points.push(r * Math.cos(angle), r * Math.sin(angle), 0);
    }
    glints.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
    rail.add(
        new THREE.LineSegments(
            glints,
            new THREE.LineBasicMaterial({ color, transparent: true, opacity: 0.48 })
        )
    );
    const glow = surface.clone();
    const wave = new THREE.Mesh(new THREE.RingGeometry(2.04, 2.065, 96), glow);
    wave.rotation.x = -Math.PI / 2;
    group.add(wave);
    let phase = 1;
    return {
        pulse() {
            phase = 0;
        },
        isAnimating() {
            return phase < 1;
        },
        frame(dt, reduced, hover, arrival) {
            phase = reduced ? 1 : Math.min(1, phase + dt / 0.76);
            const intensity = Math.sin(Math.PI * phase);
            wave.visible = phase < 1;
            wave.position.y = 0.025;
            wave.scale.setScalar(1 + phase * 0.23);
            glow.opacity = intensity * 0.85;
            rail.rotation.z = 0.28 * (1 - arrival) + 0.1 * phase;
            surface.opacity = 0.35 + 0.17 * hover + 0.4 * intensity;
        }
    };
}
