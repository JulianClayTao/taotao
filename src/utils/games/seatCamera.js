import { Matrix4, Vector3, MathUtils } from 'three';

// 从玩家一侧观察。用桌沿和最高一排棋子的包围点取景，转头或窄屏时仍保留前桌沿。
export function frameTable(
    camera,
    width,
    height,
    aspect,
    elevation,
    yaw,
    top,
    crop,
    round = false
) {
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
    // 圆桌按椭圆边缘取景，避免把不存在的四个桌角也框进镜头。
    const outline = round ? 32 : 4;
    for (let i = 0; i < outline; i++) {
        const angle = (i * 2 * Math.PI) / outline;
        let x = i % 2 ? width / 2 : -width / 2;
        let z = i < 2 ? height / 2 : -height / 2;
        if (round) {
            x = (Math.sin(angle) * width) / 2;
            z = (Math.cos(angle) * height) / 2;
        }
        for (const y of [-0.7, top]) {
            const p = new Vector3(x, y, z).sub(target);
            const horizontal = Math.abs(p.dot(right)) / (aspect * 0.965);
            const vertical = Math.abs(p.dot(up)) / 0.85;
            distance = Math.max(distance, p.dot(direction) + Math.max(horizontal, vertical) / tan);
        }
    }
    camera.aspect = aspect;
    camera.position.copy(target).addScaledVector(direction, distance);
    camera.lookAt(target);
    // 把桌子放在画面下部，为后墙、灯具和桌外空间留出视线。
    camera.updateProjectionMatrix();
    camera.projectionMatrix.elements[9] += 0.075;
    if (crop) {
        // 在相机裁剪空间放大同一个桌面。同步更新逆矩阵，点按命中与提示投影保持一致。
        const { scale } = crop;
        const limit = 1 - 1 / scale;
        crop.x = MathUtils.clamp(crop.x, -limit, limit);
        crop.y = MathUtils.clamp(crop.y, -limit, limit);
        const transform = new Matrix4().makeScale(scale, scale, 1);
        transform.setPosition(-crop.x * scale, -crop.y * scale, 0);
        camera.projectionMatrix.premultiply(transform);
    }
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
    camera.updateMatrixWorld();
}

// 席牌随投影位置收窄。旋转后同一行只保留不与邻座相交的宽度。
export function villageLabels(camera, seats, width, height) {
    const points = seats.map(([x, z, rise]) => {
        // 姓名锚在立绘底端，以屏幕像素作为显示和点按的共同坐标。
        const p = new Vector3(x, rise + 0.32, z + 0.18).project(camera);
        return { x: ((1 + p.x) * width) / 2, y: ((1 - p.y) * height) / 2 };
    });
    const maximum = Math.min(60, width / points.length + 4);
    return points.map(({ x, y }, i) => {
        let room = Math.min(maximum, 2 * Math.min(x, width - x));
        let detailed = true;
        for (const [j, other] of points.entries()) {
            if (i === j) continue;
            const dx = Math.abs(x - other.x);
            const dy = Math.abs(y - other.y);
            if (dx < 60 && dy < 34) detailed = false;
            if (dy < 20) room = Math.min(room, dx);
        }
        const space = Math.max(24, Math.floor(room - 2));
        return { x, y, space, detailed: detailed && space >= 40 };
    });
}

export function labelAt(labels, board, x, y) {
    return labels.findIndex((label, i) => {
        if (Math.abs(x - label.x) > label.space / 2) return false;
        const secondLine = label.detailed && board[i].sub !== '在场';
        return Math.abs(y - label.y) <= (secondLine ? 16 : 9);
    });
}
