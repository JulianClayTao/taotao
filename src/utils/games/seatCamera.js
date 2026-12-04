import { Vector3, MathUtils } from 'three';

// 从玩家一侧观察。用桌沿和最高一排棋子的包围点取景，转头或窄屏时仍保留前桌沿。
export function frameTable(camera, width, height, aspect, elevation, yaw, top) {
    const pitch = MathUtils.degToRad(elevation);
    const direction = new Vector3(
        Math.sin(yaw) * Math.cos(pitch),
        Math.sin(pitch),
        Math.cos(yaw) * Math.cos(pitch)
    );
    const right = new Vector3(Math.cos(yaw), 0, -Math.sin(yaw));
    const up = new Vector3().crossVectors(direction, right);
    const target = new Vector3(0, 0.32, height * 0.055);
    const tan = Math.tan(MathUtils.degToRad(camera.fov / 2));
    let distance = 0;
    for (const x of [-width / 2, width / 2]) {
        for (const z of [-height / 2, height / 2]) {
            for (const y of [-0.7, top]) {
                const p = new Vector3(x, y, z).sub(target);
                const horizontal = Math.abs(p.dot(right)) / (aspect * 0.965);
                const vertical = Math.abs(p.dot(up)) / 0.85;
                distance = Math.max(
                    distance,
                    p.dot(direction) + Math.max(horizontal, vertical) / tan
                );
            }
        }
    }
    camera.aspect = aspect;
    camera.position.copy(target).addScaledVector(direction, distance);
    camera.lookAt(target);
    // 把桌子放在画面下部，为后墙、灯具和桌外空间留出视线。
    camera.updateProjectionMatrix();
    camera.projectionMatrix.elements[9] += 0.075;
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
    camera.updateMatrixWorld();
}
