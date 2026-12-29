import { GridHelper, HemisphereLight } from 'three';
import { TransformControls } from 'three/addons/controls/TransformControls.js';

import { ModelLoader, SceneManager } from '../../utils/threeScene.js';

export function createViewport(container, renderer, onFrameRate) {
    const ctx = SceneManager.create(container, renderer);
    const gpu = renderer.isWebGPURenderer;
    ctx.scene.background.set(gpu ? 0x191929 : 0x202938);
    ctx.scene.add(new HemisphereLight(0xffffff, 0x728795, 1.2));
    const grid = new GridHelper(200, 40, gpu ? 0x897ab2 : 0x6486b6, gpu ? 0x38344e : 0x38485c);
    ctx.scene.add(grid);
    ctx.camera.position.set(70, 55, 70);
    ctx.controls.update();

    const gizmo = new TransformControls(ctx.camera, renderer.domElement);
    gizmo.setSize(0.82);
    gizmo.addEventListener('dragging-changed', ({ value }) => {
        ctx.controls.enabled = !value;
    });
    gizmo.addEventListener('change', ctx.invalidate);
    ctx.scene.add(gizmo.getHelper());

    let idleTimer;
    let sampleStart = null;
    let frames = 0;
    ctx.scene.onAfterRender = () => {
        if (document.hidden) return;
        clearTimeout(idleTimer);
        idleTimer = setTimeout(resetFrameRate, 500);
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
            const distance = ModelLoader.fitCamera(ctx, root, 1.65);
            if (distance > 0) {
                grid.scale.setScalar(10 ** Math.floor(Math.log10(distance / 15)));
            }
        },
        dispose() {
            document.removeEventListener('visibilitychange', resetFrameRate);
            clearTimeout(idleTimer);
            gizmo.removeEventListener('change', ctx.invalidate);
            gizmo.detach();
            gizmo.dispose();
            grid.dispose();
            SceneManager.dispose(ctx);
            renderer.forceContextLoss?.();
        }
    };
}
