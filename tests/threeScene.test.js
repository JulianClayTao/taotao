import { Mesh, BoxGeometry, MeshBasicMaterial } from 'three';
import test from 'node:test';
import assert from 'node:assert/strict';

import { ModelLoader, SceneManager } from '../src/utils/threeScene.js';

// 用真实的 OrbitControls 和场景树，替换浏览器帧调度和显卡。
function viewport(t) {
    const frames = new Map();
    let serial = 0;
    let onResize;
    const globals = {
        window: { devicePixelRatio: 3 },
        ResizeObserver: class {
            constructor(resize) {
                onResize = resize;
            }
            observe() {}
            disconnect() {
                onResize = null;
            }
        },
        requestAnimationFrame(draw) {
            frames.set(++serial, draw);
            return serial;
        },
        cancelAnimationFrame(id) {
            frames.delete(id);
        }
    };
    for (const [name, value] of Object.entries(globals)) {
        const before = Object.getOwnPropertyDescriptor(globalThis, name);
        Object.defineProperty(globalThis, name, { value, configurable: true });
        t.after(() => {
            if (before) Object.defineProperty(globalThis, name, before);
            else delete globalThis[name];
        });
    }

    const renderer = {
        domElement: Object.assign(new EventTarget(), {
            style: {},
            ownerDocument: new EventTarget()
        }),
        ratio: 1,
        getPixelRatio() {
            return this.ratio;
        },
        setPixelRatio(value) {
            this.ratio = value;
        },
        setSize: t.mock.fn(),
        render: t.mock.fn(),
        dispose: t.mock.fn()
    };
    const container = {
        clientWidth: 800,
        clientHeight: 600,
        appendChild: t.mock.fn(),
        removeChild: t.mock.fn()
    };
    const ctx = SceneManager.create(container, renderer);
    t.after(() => SceneManager.dispose(ctx));

    function flush() {
        assert.equal(frames.size, 1);
        const [id, draw] = frames.entries().next().value;
        frames.delete(id);
        draw();
    }
    return { ctx, renderer, container, frames, flush, resize: () => onResize?.() };
}

test('同一帧只绘制一次，静止时停绘，销毁时撤销等待中的帧和监听', (t) => {
    const { ctx, renderer, container, frames, flush, resize } = viewport(t);
    flush();
    assert.equal(frames.size, 0);
    ctx.controls.dispatchEvent({ type: 'change' });
    ctx.invalidate();
    ctx.invalidate();
    flush();
    assert.equal(renderer.render.mock.callCount(), 2);
    assert.equal(frames.size, 0);
    renderer.domElement.dispatchEvent(new Event('webglcontextrestored'));
    assert.equal(frames.size, 1);
    SceneManager.dispose(ctx);
    ctx.invalidate();
    ctx.controls.dispatchEvent({ type: 'change' });
    container.clientWidth = 1024;
    resize();
    assert.equal(frames.size, 0);
    assert.equal(renderer.dispose.mock.callCount(), 1);
    assert.equal(container.removeChild.mock.callCount(), 1);
});

test('调整工作区只在尺寸改变时更新画布，高分屏限制额外采样', (t) => {
    const { ctx, container, renderer, resize, frames, flush } = viewport(t);
    assert.equal(renderer.ratio, 2);
    flush();
    resize();
    assert.equal(renderer.setSize.mock.callCount(), 1);
    assert.equal(frames.size, 0);
    container.clientWidth = 2000;
    container.clientHeight = 1500;
    resize();
    assert.equal(ctx.camera.aspect, 4 / 3);
    assert.ok(renderer.ratio > 1 && renderer.ratio < 1.16);
    flush();
    container.clientHeight = 0;
    resize();
    assert.equal(frames.size, 0);
    assert.equal(renderer.setSize.mock.callCount(), 2);
});

test('加载与清除模型触发更新，替换配色保留相机并释放旧模型', (t) => {
    const { ctx, frames, flush } = viewport(t);
    flush();
    const mesh = new Mesh(new BoxGeometry(), new MeshBasicMaterial());
    const dispose = t.mock.method(mesh.geometry, 'dispose');
    ModelLoader.addToScene(ctx, mesh);
    flush();
    const position = ctx.camera.position.clone();
    const next = new Mesh(new BoxGeometry(10, 10, 10), new MeshBasicMaterial());
    ModelLoader.addToScene(ctx, next, { fit: false });
    flush();
    assert.equal(dispose.mock.callCount(), 1);
    assert.ok(ctx.camera.position.distanceTo(position) < 1e-6);
    SceneManager.clearModel(ctx);
    flush();
    assert.equal(ctx.model, null);
    assert.equal(frames.size, 0);
});
