import { GridHelper, HemisphereLight } from 'three';
import { TransformControls } from 'three/addons/controls/TransformControls.js';

import { ModelLoader, SceneManager } from '../../utils/threeScene.js';

export function fitEditorCamera(ctx, root) {
    ModelLoader.fitCamera(ctx, root, 1.65);
    const distance = ctx.camera.position.distanceTo(ctx.controls.target);
    if (distance > 0) {
        ctx.camera.near = distance / 10000;
        ctx.camera.far = distance * 150;
        ctx.camera.updateProjectionMatrix();
    }
    return distance;
}

export function createViewport(container, renderer, onFrameRate) {
    const ctx = SceneManager.create(container, renderer);
    ctx.scene.background.set(0x101e29);
    ctx.scene.add(new HemisphereLight(0xffffff, 0x728795, 1.2));
    const grid = new GridHelper(200, 40, 0x518e95, 0x2b4350);
    ctx.scene.add(grid);
    ctx.camera.position.set(70, 55, 70);
    ctx.controls.update();

    const gizmo = new TransformControls(ctx.camera, renderer.domElement);
    gizmo.setSize(0.82);
    gizmo.addEventListener('dragging-changed', ({ value }) => {
        ctx.controls.enabled = !value;
    });
    ctx.scene.add(gizmo.getHelper());

    let sampleStart = null;
    let frames = 0;
    ctx.scene.onAfterRender = () => {
        if (document.hidden) return;
        const now = performance.now();
        if (sampleStart === null) {
            sampleStart = now;
            return;
        }
        frames++;
        const elapsed = now - sampleStart;
        if (elapsed < 1000) return;
        onFrameRate(Math.round((frames * 1000) / elapsed));
        sampleStart = now;
        frames = 0;
    };

    // 恢复标签页时重新采样，避免把后台暂停时间算进帧率。
    function resetFrameRate() {
        sampleStart = null;
        frames = 0;
        onFrameRate(null);
    }

    document.addEventListener('visibilitychange', resetFrameRate);
    return {
        ctx,
        gizmo,
        fit(root) {
            const distance = fitEditorCamera(ctx, root);
            if (distance > 0) {
                grid.scale.setScalar(10 ** Math.floor(Math.log10(distance / 15)));
            }
        },
        dispose() {
            document.removeEventListener('visibilitychange', resetFrameRate);
            gizmo.detach();
            gizmo.dispose();
            grid.dispose();
            SceneManager.dispose(ctx);
            renderer.forceContextLoss?.();
        }
    };
}
