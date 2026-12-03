import { GridHelper, HemisphereLight } from 'three';
import { TransformControls } from 'three/addons/controls/TransformControls.js';

import { ModelLoader, SceneManager } from '../../utils/threeScene.js';

export function createViewport(container, renderer) {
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
    return {
        ctx,
        gizmo,
        fit(root) {
            ModelLoader.fitCamera(ctx, root, 1.65);
            const distance = ctx.camera.position.distanceTo(ctx.controls.target);
            if (distance > 0) {
                ctx.camera.near = distance / 10000;
                ctx.camera.far = distance * 150;
                ctx.camera.updateProjectionMatrix();
                grid.scale.setScalar(10 ** Math.floor(Math.log10(distance / 15)));
            }
        },
        dispose() {
            gizmo.detach();
            gizmo.dispose();
            grid.dispose();
            SceneManager.dispose(ctx);
            renderer.forceContextLoss?.();
        }
    };
}
