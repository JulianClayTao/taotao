import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

import { buildFox } from './fox.js';
import { buildBird } from './bird.js';
import { buildBoardTable } from './boardTable.js';
import { block, material } from './primitives.js';
import { buildStageLights } from './stageLights.js';
import { createPlaque } from './exhibitPlaque.js';

export function createHall(host, exhibits, games, lost) {
    const renderer = new THREE.WebGLRenderer({
        alpha: true,
        antialias: true,
        powerPreference: 'low-power'
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.65));
    renderer.setClearColor(0, 0);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.03;
    const environment = new RoomEnvironment(),
        pmrem = new THREE.PMREMGenerator(renderer),
        reflection = pmrem.fromScene(environment, 0.04);
    environment.dispose();
    pmrem.dispose();
    host.appendChild(renderer.domElement);
    const ray = new THREE.Raycaster(),
        pointer = new THREE.Vector2();
    ray.params.Line.threshold = 0.025;
    const cleanup = [],
        motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    let frame = 0,
        previous = 0,
        elapsed = 0,
        drawUntil = 0,
        needsDraw = true,
        width = 0,
        height = 0,
        disposed = false;
    function wake() {
        if (disposed || document.hidden) return;
        needsDraw = true;
        drawUntil = performance.now() + 900;
        if (!frame) frame = requestAnimationFrame(draw);
    }
    const views = exhibits.map(({ area, legend, hue }, index) => {
        const scene = new THREE.Scene();
        scene.environment = reflection.texture;
        scene.environmentIntensity = 0.65;
        const camera = new THREE.OrthographicCamera(-2, 2, 2, -2, 0.05, 60);
        camera.position.set([0.85, 0.77, 1.64][index], 3.1, 8.1);
        const orbit = new OrbitControls(camera, area);
        // 控制器连接时写入内联 cursor，展位通过样式按命中的部件切换光标。
        area.style.removeProperty('cursor');
        orbit.target.set(0, 1.53, 0);
        orbit.cursor.copy(orbit.target);
        orbit.maxTargetRadius = 2;
        orbit.minPolarAngle = 0.18;
        orbit.maxPolarAngle = Math.PI * 0.82;
        orbit.enableZoom = false;
        orbit.mouseButtons.LEFT = THREE.MOUSE.PAN;
        orbit.mouseButtons.RIGHT = THREE.MOUSE.ROTATE;
        orbit.update();
        orbit.saveState();
        listen(orbit, 'change', wake);
        const display = new THREE.Group();
        scene.add(display);
        const target = new THREE.Group();
        display.add(target);
        let model;
        if (index === 0) model = buildFox(target);
        if (index === 1) model = buildBird(target);
        if (index === 2) model = buildBoardTable(target, games, wake);
        // 学习展台的书封直接承托立体场景。
        if (index !== 1) {
            const plinth = material(index === 0 ? '#202d47' : '#392f49', 0.52);
            block(display, 0, -0.1, 0, 3.69, 0.2, 2.38, plinth, 0.08);
            block(display, 0, -0.14, 0, 3.53, 0.05, 2.4, material(hue, 0.44), 0.02);
        }
        scene.add(new THREE.HemisphereLight('#f0f4ff', '#627181', 1));
        const key = new THREE.DirectionalLight('#fff1dc', 2.4);
        key.position.set(-3, 6, 4);
        key.castShadow = true;
        key.shadow.mapSize.set(512, 512);
        Object.assign(key.shadow.camera, { left: -3, right: 3, top: 5, bottom: -3 });
        key.shadow.camera.updateProjectionMatrix();
        key.shadow.normalBias = 0.025;
        scene.add(key);
        const rim = new THREE.DirectionalLight(hue, 2);
        rim.position.set(3, 3, -3);
        scene.add(rim);
        return {
            area,
            orbit,
            plaque: createPlaque(legend, reflection.texture, hue),
            legend,
            legendRect: null,
            scene,
            target,
            display,
            lights: buildStageLights(display, hue),
            entranceTurn: [-0.38, 0.24, -0.2][index],
            entranceHeight: [-0.35, -0.52, 0.5][index],
            arrival: 1,
            signalAt: -Infinity,
            zoomTarget: 1,
            camera,
            model,
            rect: null,
            hoverPointer: null,
            hover: 0,
            hot: false
        };
    });
    function listen(el, type, handler, capture = false) {
        el.addEventListener(type, handler, capture);
        cleanup.push(() => el.removeEventListener(type, handler, capture));
    }
    function resize() {
        wake();
        const base = host.getBoundingClientRect();
        if (width !== host.clientWidth || height !== host.clientHeight) {
            width = host.clientWidth;
            height = host.clientHeight;
            renderer.setSize(width, height, false);
        }
        for (const view of views) {
            const rect = view.area.getBoundingClientRect();
            const legend = view.legend.getBoundingClientRect();
            const viewport = (b) => ({
                x: b.left - base.left,
                y: height - (b.bottom - base.top),
                w: b.width,
                h: b.height
            });
            view.rect = viewport(rect);
            view.legendRect = viewport(legend);
            if (!rect.width || !rect.height) continue;
            view.plaque.resize(legend);
            const aspect = rect.width / Math.max(1, rect.height);
            const h = Math.max(4.22, 4.25 / Math.max(0.1, aspect));
            Object.assign(view.camera, {
                top: h / 2,
                bottom: -h / 2,
                left: (-h * aspect) / 2,
                right: (h * aspect) / 2
            });
            view.camera.updateProjectionMatrix();
        }
    }
    function hitPart(view, e) {
        const b = view.area.getBoundingClientRect();
        pointer.set(
            ((e.clientX - b.left) / b.width) * 2 - 1,
            1 - ((e.clientY - b.top) / b.height) * 2
        );
        ray.setFromCamera(pointer, view.camera);
        for (const { object } of ray.intersectObject(view.target, true)) {
            // 忽略已熄灭的灯和隐藏的拼片，实体外壳会挡住背面的按钮。
            let part = object;
            let control = null;
            while (part && part.visible) {
                if (!control && part.userData.action) control = part;
                part = part.parent;
            }
            if (!part) return control;
        }
        return null;
    }
    for (const view of views) {
        const { area, model } = view;
        let tap = null;
        let drag = null;
        function releaseTap() {
            tap?.release?.();
            tap = null;
        }
        function finishDrag() {
            if (!drag) return;
            const { id, handle } = drag;
            drag = null;
            handle.end();
            if (area.hasPointerCapture(id)) area.releasePointerCapture(id);
            area.classList.remove('is-dragging');
            wake();
        }
        function moveHandle(e) {
            const dx = e.clientX - drag.x;
            const dy = e.clientY - drag.y;
            if (!drag.moved && Math.hypot(dx, dy) < 3) return;
            drag.moved = true;
            drag.handle.move(dx, dy);
            wake();
        }
        cleanup.push(finishDrag);
        cleanup.push(releaseTap);
        listen(window, 'blur', releaseTap);
        listen(area, 'pointerenter', (e) => {
            view.hot = true;
            if (e.pointerType === 'mouse' && !e.buttons) view.hoverPointer = e;
            wake();
        });
        listen(area, 'pointerleave', () => {
            view.hot = false;
            view.hoverPointer = null;
            area.classList.remove('can-activate');
            wake();
        });
        for (const event of [
            'pointerover',
            'pointerout',
            'pointerdown',
            'pointerup',
            'click',
            'focusin',
            'focusout',
            'keydown',
            'keyup'
        ])
            listen(view.legend, event, wake);
        // 在 OrbitControls 捕获鼠标前分配本次手势；命中编辑轴时由展品独占到松开。
        listen(
            area,
            'pointerdown',
            (e) => {
                if (drag) {
                    e.stopImmediatePropagation();
                    return;
                }
                if (!model.beginDrag || !e.isPrimary || e.button !== 0 || e.buttons !== 1) return;
                const action = hitPart(view, e)?.userData.action;
                const handle = model.beginDrag(action, view.camera, area.getBoundingClientRect());
                if (!handle) return;
                e.stopImmediatePropagation();
                e.preventDefault();
                releaseTap();
                view.hoverPointer = null;
                drag = {
                    id: e.pointerId,
                    x: e.clientX,
                    y: e.clientY,
                    moved: false,
                    handle,
                    action
                };
                area.setPointerCapture(e.pointerId);
                area.classList.add('is-dragging');
            },
            true
        );
        listen(area, 'pointerdown', (e) => {
            if (e.pointerType === 'mouse') {
                view.hoverPointer = null;
                area.classList.add('is-dragging');
            }
            releaseTap();
            if (!e.isPrimary || e.button !== 0) return;
            const part = model.press ? hitPart(view, e) : null;
            tap = {
                id: e.pointerId,
                x: e.clientX,
                y: e.clientY,
                part,
                release: model.press?.(part)
            };
        });
        listen(area, 'pointermove', (e) => {
            if (drag) {
                if (drag.id === e.pointerId) moveHandle(e);
                return;
            }
            if (e.pointerType === 'mouse' && !e.buttons) {
                view.hoverPointer = e;
                wake();
            }
            if (tap?.id === e.pointerId && Math.hypot(e.clientX - tap.x, e.clientY - tap.y) > 5)
                releaseTap();
        });
        function cancelGesture(e) {
            if (drag && drag.id !== e.pointerId) return;
            finishDrag();
            releaseTap();
            area.classList.remove('is-dragging');
        }
        listen(area, 'pointercancel', cancelGesture);
        listen(area, 'lostpointercapture', cancelGesture);
        listen(area, 'pointerup', (e) => {
            if (e.pointerType === 'mouse' && !e.buttons) {
                area.classList.remove('is-dragging');
                view.hoverPointer = e;
                wake();
            }
            if (drag) {
                if (drag.id !== e.pointerId) return;
                moveHandle(e);
                if (!drag.moved) model.act(drag.action);
                view.lights.pulse();
                finishDrag();
                return;
            }
            if (tap?.id !== e.pointerId) return;
            const distance = Math.hypot(e.clientX - tap.x, e.clientY - tap.y);
            // 按下后的部件可能移出原来的射线，轻点仍作用在按下的那个部件。
            const part = tap.release ? tap.part : hitPart(view, e);
            releaseTap();
            if (distance > 5 || e.button !== 0) return;
            if (part) {
                model.act(part.userData.action);
                view.lights.pulse();
                wake();
            }
        });
    }
    function draw(now) {
        frame = 0;
        if (disposed || document.hidden) return;
        // 展品、键帽和镜头都静止时释放渲染循环；输入或贴图就绪会重新唤醒。
        if (
            !needsDraw &&
            now > drawUntil &&
            (motion.matches ||
                !views.some(
                    (v) =>
                        v.rect?.w &&
                        (v.hot ||
                            v.arrival < 1 ||
                            now - v.signalAt < 640 ||
                            v.lights.isAnimating() ||
                            Math.abs(v.zoomTarget - v.camera.zoom) > 0.001 ||
                            v.model.isAnimating?.())
                ))
        )
            return;
        frame = requestAnimationFrame(draw);
        if (now - previous < 32) return;
        needsDraw = false;
        const dt = Math.min((now - previous) / 1000, 0.08);
        previous = now;
        if (!motion.matches) elapsed += dt;
        renderer.setScissorTest(false);
        renderer.clear();
        renderer.setScissorTest(true);
        for (const view of views) {
            const { rect, camera, plaque, legendRect } = view;
            if (!rect?.w || !rect.h) continue;
            const blend = motion.matches ? 1 : 1 - Math.exp(-dt * 10);
            view.arrival = motion.matches ? 1 : Math.min(1, view.arrival + dt / 0.66);
            const entry = (1 - view.arrival) ** 3;
            view.display.rotation.y = entry * view.entranceTurn;
            view.display.position.y = entry * view.entranceHeight;
            view.lights.frame(dt, motion.matches, view.hover, view.arrival);
            if (camera.zoom !== view.zoomTarget) {
                camera.zoom = THREE.MathUtils.lerp(camera.zoom, view.zoomTarget, blend);
                if (Math.abs(camera.zoom - view.zoomTarget) < 0.001) camera.zoom = view.zoomTarget;
                camera.updateProjectionMatrix();
            }
            view.hover = THREE.MathUtils.lerp(view.hover, Number(view.hot), blend);
            const progress = THREE.MathUtils.clamp((now - view.signalAt) / 640, 0, 1);
            const signal = motion.matches ? 0 : Math.sin(Math.PI * progress);
            view.model.frame(elapsed, view.hover, blend, dt, motion.matches, signal);
            renderer.setViewport(rect.x, rect.y, rect.w, rect.h);
            renderer.setScissor(rect.x, rect.y, rect.w, rect.h);
            renderer.render(view.scene, camera);
            // 动画或镜头移动时，静止的鼠标也按当前画面的可点击部件更新。
            if (view.hoverPointer) {
                view.area.classList.toggle(
                    'can-activate',
                    Boolean(hitPart(view, view.hoverPointer))
                );
            }
            if (legendRect.w && legendRect.h) {
                plaque.frame(blend);
                renderer.setViewport(legendRect.x, legendRect.y, legendRect.w, legendRect.h);
                renderer.setScissor(legendRect.x, legendRect.y, legendRect.w, legendRect.h);
                renderer.render(plaque.scene, plaque.camera);
            }
        }
    }
    const observer = new ResizeObserver(resize);
    observer.observe(host);
    for (const { area, legend } of views) {
        observer.observe(area);
        observer.observe(legend);
    }
    listen(motion, 'change', wake);
    listen(document, 'visibilitychange', () => {
        cancelAnimationFrame(frame);
        frame = 0;
        if (!document.hidden) {
            previous = 0;
            wake();
        }
    });
    listen(renderer.domElement, 'webglcontextlost', (e) => {
        e.preventDefault();
        if (!disposed) lost();
    });
    resize();
    return {
        present(index) {
            views[index].arrival = 0;
            views[index].signalAt = -Infinity;
            views[index].lights.pulse();
            resize();
        },
        signalPort(index) {
            const view = views[index];
            const point = view.model.signalAnchor
                .getWorldPosition(new THREE.Vector3())
                .project(view.camera);
            const b = view.area.getBoundingClientRect();
            return {
                x: b.left + THREE.MathUtils.clamp((point.x + 1) / 2, 0.06, 0.94) * b.width,
                y: b.top + THREE.MathUtils.clamp((1 - point.y) / 2, 0.06, 0.94) * b.height
            };
        },
        receive(index) {
            const view = views[index];
            view.signalAt = performance.now();
            view.lights.pulse();
            wake();
        },
        zoom(index, close) {
            views[index].zoomTarget = close ? 1.25 : 1;
            views[index].lights.pulse();
            wake();
        },
        act(index, action) {
            const view = views[index];
            if (action === 'reset') {
                view.zoomTarget = 1;
                view.orbit.reset();
            } else view.model.act(action);
            view.lights.pulse();
            wake();
        },
        selectedGame() {
            return views.find((view) => view.model.selectedGame)?.model.selectedGame();
        },
        dispose() {
            disposed = true;
            cancelAnimationFrame(frame);
            observer.disconnect();
            cleanup.forEach((fn) => fn());
            const assets = new Set();
            for (const { area, scene, model, orbit, plaque } of views) {
                area.classList.remove('can-activate', 'is-dragging');
                orbit.dispose();
                plaque.dispose();
                model.dispose?.();
                scene.traverse((part) => {
                    if (part.geometry) assets.add(part.geometry);
                    if (part.isInstancedMesh || (part.isLight && part.shadow)) part.dispose?.();
                    if (part.material)
                        for (const mat of [].concat(part.material)) {
                            assets.add(mat);
                            if (mat.map) assets.add(mat.map);
                        }
                });
            }
            for (const asset of assets) asset.dispose();
            reflection.dispose();
            renderer.dispose();
            renderer.forceContextLoss();
            renderer.domElement.remove();
        }
    };
}
