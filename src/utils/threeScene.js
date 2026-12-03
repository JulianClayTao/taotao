import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';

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
    create(container) {
        const width = container.clientWidth;
        const height = container.clientHeight;

        const scene = new THREE.Scene();
        scene.background = new THREE.Color(0xf0f0f0);

        const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 1000);
        camera.position.set(3, 3, 3);

        const renderer = new THREE.WebGLRenderer({ antialias: true });
        renderer.setSize(width, height);
        renderer.setPixelRatio(window.devicePixelRatio);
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

        let animationId = null;

        const ctx = {
            scene,
            camera,
            renderer,
            controls,
            container,
            animationId,
            model: null
        };

        // 动画循环
        const animate = () => {
            ctx.animationId = requestAnimationFrame(animate);
            controls.update();
            renderer.render(scene, camera);
        };
        animate();

        return ctx;
    },

    /**
     * 销毁场景并清理资源
     */
    dispose(ctx) {
        if (!ctx) return;
        if (ctx.animationId) {
            cancelAnimationFrame(ctx.animationId);
        }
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
        if (!ctx || !ctx.container) return;
        const width = ctx.container.clientWidth;
        const height = ctx.container.clientHeight;
        ctx.camera.aspect = width / height;
        ctx.camera.updateProjectionMatrix();
        ctx.renderer.setSize(width, height);
    },

    /**
     * 清除场景中的模型
     */
    clearModel(ctx) {
        if (ctx.model) {
            ctx.scene.remove(ctx.model);
            ctx.model.traverse((child) => {
                if (child.isMesh) {
                    child.geometry.dispose();
                    if (child.material) {
                        if (Array.isArray(child.material)) {
                            child.material.forEach((m) => m.dispose());
                        } else {
                            child.material.dispose();
                        }
                    }
                }
            });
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
    addToScene(ctx, model) {
        SceneManager.clearModel(ctx);
        ctx.model = model;
        ctx.scene.add(model);

        ModelLoader.fitCamera(ctx, model);
    },

    fitCamera(ctx, model, scale = 2, direction = [1, 0.6, 1]) {
        const box = new THREE.Box3().setFromObject(model);
        const center = box.getCenter(new THREE.Vector3());
        const size = box.getSize(new THREE.Vector3());
        const distance = Math.max(size.x, size.y, size.z) * scale;
        ctx.camera.position.copy(center).addScaledVector(new THREE.Vector3(...direction), distance);
        ctx.controls.target.copy(center);
        ctx.controls.update();
    },

    /**
     * 深拷贝模型（用于量化后预览）
     */
    cloneModel(model) {
        return model.clone(true);
    }
};
