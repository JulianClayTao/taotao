import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';

import { releaseModel } from './releaseModel.js';

/**
 * Three.js 场景管理工具
 * 用对象包裹方法，分类调用
 */
export const SceneManager = {
    /**
     * 创建一个完整的 Three.js 场景实例
     * @param {HTMLElement} container - 挂载容器
     * @returns {object} 场景上下文对象
     */
    create(container, renderer = new THREE.WebGLRenderer({ antialias: true })) {
        const scene = new THREE.Scene();
        scene.background = new THREE.Color(0xe9edf3);

        const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 1000);
        camera.position.set(3, 3, 3);

        renderer.outputColorSpace = THREE.SRGBColorSpace;
        container.appendChild(renderer.domElement);

        const controls = new OrbitControls(camera, renderer.domElement);
        controls.enableDamping = true;
        controls.dampingFactor = 0.05;

        // 灯光
        const ambientLight = new THREE.AmbientLight(0xffffff, 0.6);
        scene.add(ambientLight);

        const directionalLight = new THREE.DirectionalLight(0xffffff, 0.8);
        directionalLight.position.set(5, 10, 7);
        scene.add(directionalLight);

        // 多个事件合并为一次绘制。阻尼尚未结束时，update 会继续发出 change。
        const ctx = {
            scene,
            camera,
            renderer,
            controls,
            container,
            model: null,
            frame: null,
            disposed: false,
            observer: new ResizeObserver(() => SceneManager.resize(ctx)),
            invalidate() {
                if (ctx.disposed || ctx.frame !== null) return;
                ctx.frame = requestAnimationFrame(() => {
                    ctx.frame = null;
                    controls.update();
                    renderer.render(scene, camera);
                });
            }
        };

        controls.addEventListener('change', ctx.invalidate);
        scene.addEventListener('childadded', ctx.invalidate);
        scene.addEventListener('childremoved', ctx.invalidate);
        renderer.domElement.addEventListener('webglcontextrestored', ctx.invalidate);
        ctx.observer.observe(container);
        SceneManager.resize(ctx);
        return ctx;
    },

    /**
     * 销毁场景并清理资源
     */
    dispose(ctx) {
        if (!ctx || ctx.disposed) return;
        ctx.disposed = true;
        ctx.observer.disconnect();
        if (ctx.frame !== null) cancelAnimationFrame(ctx.frame);
        ctx.controls.removeEventListener('change', ctx.invalidate);
        ctx.scene.removeEventListener('childadded', ctx.invalidate);
        ctx.scene.removeEventListener('childremoved', ctx.invalidate);
        ctx.renderer.domElement.removeEventListener('webglcontextrestored', ctx.invalidate);
        ctx.controls.dispose();
        ctx.renderer.dispose();
        if (ctx.container && ctx.renderer.domElement) {
            ctx.container.removeChild(ctx.renderer.domElement);
        }
    },

    /**
     * 调整渲染器大小
     */
    resize(ctx) {
        if (!ctx || ctx.disposed) return;
        const width = ctx.container.clientWidth;
        const height = ctx.container.clientHeight;
        if (!width || !height) return;
        // 限制高分屏的超采样开销，始终保留至少一倍逻辑分辨率。
        const scale = Math.sqrt(4_000_000 / (width * height));
        const ratio = Math.min(window.devicePixelRatio || 1, 2, Math.max(1, scale));
        if (ctx.width === width && ctx.height === height && ctx.ratio === ratio) return;
        ctx.width = width;
        ctx.height = height;
        ctx.ratio = ratio;
        if (ctx.renderer.getPixelRatio() !== ratio) ctx.renderer.setPixelRatio(ratio);
        ctx.camera.aspect = width / height;
        ctx.camera.updateProjectionMatrix();
        ctx.renderer.setSize(width, height);
        ctx.onResize?.();
        ctx.invalidate();
    },

    /**
     * 清除场景中的模型
     */
    clearModel(ctx) {
        if (ctx?.model) {
            ctx.scene.remove(ctx.model);
            releaseModel(ctx.model);
            ctx.model = null;
        }
    }
};

/**
 * GLB 模型加载工具
 */
export const ModelLoader = {
    loader: new GLTFLoader(),

    /**
     * 从 File 对象加载 GLB 模型
     * @param {File} file - GLB 文件
     * @returns {Promise<THREE.Group>} 模型根节点
     */
    loadFromFile(file) {
        return new Promise((resolve, reject) => {
            const url = URL.createObjectURL(file);
            this.loader.load(
                url,
                (gltf) => {
                    URL.revokeObjectURL(url);
                    resolve(gltf.scene);
                },
                undefined,
                (error) => {
                    URL.revokeObjectURL(url);
                    reject(error);
                }
            );
        });
    },

    /**
     * 将模型添加到场景并自动适配相机
     */
    addToScene(ctx, model, { fit = true } = {}) {
        SceneManager.clearModel(ctx);
        ctx.model = model;
        ctx.scene.add(model);

        if (fit) ModelLoader.fitCamera(ctx, model);
    },

    fitCamera(ctx, model, scale = 1.5, direction = [1, 0.6, 1]) {
        const box = new THREE.Box3().setFromObject(model);
        const center = box.getCenter(new THREE.Vector3());
        const size = box.getSize(new THREE.Vector3());
        const distance = Math.max(size.x, size.y, size.z, 0.0001) * scale;
        ctx.camera.position.copy(center).addScaledVector(new THREE.Vector3(...direction), distance);
        const radius = ctx.camera.position.distanceTo(center);
        ctx.camera.near = radius / 10000;
        ctx.camera.far = radius * 150;
        ctx.camera.updateProjectionMatrix();
        ctx.controls.target.copy(center);
        ctx.controls.update();
        ctx.controls.saveState();
        ctx.invalidate();
        return radius;
    },

    /**
     * 深拷贝模型（用于量化后预览）
     */
    cloneModel(model) {
        return model.clone(true);
    }
};
