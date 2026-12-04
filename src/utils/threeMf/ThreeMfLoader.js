import {
    Box3,
    Mesh,
    Group,
    Sphere,
    Vector3,
    DoubleSide,
    BufferGeometry,
    BufferAttribute,
    MeshStandardMaterial
} from 'three';

import ModelWorker from './workers/modelWorker.js?worker';

const mime = 'model/3mf';

function createBatch({ points, shades, normals, rgba, min, max, transparent }) {
    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new BufferAttribute(points, 3));
    geometry.setAttribute('normal', new BufferAttribute(normals, 3));
    if (shades) geometry.setAttribute('color', new BufferAttribute(shades, 4));
    geometry.boundingBox = new Box3(new Vector3(...min), new Vector3(...max));
    geometry.boundingSphere = geometry.boundingBox.getBoundingSphere(new Sphere());
    const material = new MeshStandardMaterial({
        vertexColors: Boolean(shades),
        color: rgba == null ? 0xffffff : rgba >>> 8,
        opacity: rgba == null ? 1 : (rgba & 255) / 255,
        roughness: 0.85,
        side: DoubleSide,
        transparent
    });
    return { geometry, material };
}

function createPreview({ meshes, instances }) {
    const group = new Group();
    group.name = '3MF';
    // 仅预览根节点做 Z-up 到 Y-up 的变换，工程与导出均保留打印坐标。
    group.rotation.x = -Math.PI / 2;
    const resources = meshes.map((batches) => batches.map(createBatch));
    for (const item of instances) {
        const batches = resources[item.mesh];
        const parts = batches.map(({ geometry, material }) => new Mesh(geometry, material));
        const instance = parts.length === 1 ? parts[0] : new Group();
        if (parts.length > 1) {
            for (const part of parts) instance.add(part);
        }
        instance.name = item.name;
        instance.matrixAutoUpdate = false;
        instance.matrix.fromArray(item.matrix);
        group.add(instance);
    }
    // 相机取景发生在首帧之前，先把打印空间的实例摆放同步到世界矩阵。
    group.updateWorldMatrix(true, true, true);
    return { group, resources: resources.flat() };
}

/** 一个加载会话持有其 Worker 和 Three.js 资源，可独立并行使用；完成后调用 dispose()。 */
export class ThreeMfLoader {
    #file;
    #pending = new Map();
    #nextId = 0;
    #worker;
    #resources = [];

    static async load(file, { signal, knit, onProgress } = {}) {
        signal?.throwIfAborted();
        if (!(file instanceof Blob)) throw new TypeError('请选择 3MF 文件');
        const session = new ThreeMfLoader(file);
        const abort = () => session.dispose();
        signal?.addEventListener('abort', abort, { once: true });
        try {
            const data = await session.#request(
                'load',
                { file, knit, trackProgress: Boolean(onProgress) },
                onProgress
            );
            signal?.throwIfAborted();
            onProgress?.({ stage: '创建场景对象', percent: null });
            const preview = createPreview(data);
            session.model = preview.group;
            session.#resources = preview.resources;
            session.stats = data.stats;
            return session;
        } catch (error) {
            session.dispose();
            throw error;
        } finally {
            signal?.removeEventListener('abort', abort);
        }
    }

    constructor(file) {
        this.#file = file;
        this.#worker = new ModelWorker();
        this.#worker.onmessage = ({ data }) => {
            const call = this.#pending.get(data.id);
            if (!call) return;
            if (data.progress) {
                call.onProgress?.(data.progress);
                return;
            }
            this.#pending.delete(data.id);
            if (data.error) call.reject(new Error(data.error));
            else call.resolve(data.result);
        };
        this.#worker.onerror = (event) =>
            this.dispose(new Error(event.message || '模型处理线程异常'));
        this.#worker.onmessageerror = () => this.dispose(new Error('模型处理线程返回了无效数据'));
    }

    #request(type, payload = {}, onProgress) {
        if (!this.#worker) return Promise.reject(new Error('3MF 会话已关闭'));
        const id = ++this.#nextId;
        return new Promise((resolve, reject) => {
            this.#pending.set(id, { resolve, reject, onProgress });
            try {
                this.#worker.postMessage({ id, type, ...payload });
            } catch (error) {
                this.#pending.delete(id);
                reject(error);
            }
        });
    }

    /** 导出本会话的网格、颜色及实例矩阵；针织会话使用生成后的几何。 */
    async exportModel() {
        const bytes = await this.#request('export');
        return new Blob([bytes], { type: mime });
    }

    /** 只读工程另存：保留所有原始部件，包括未知厂商字段和切片附件。 */
    exportProject() {
        if (!this.#file) throw new Error('3MF 会话已关闭');
        return this.#file;
    }

    dispose(reason = new DOMException('已取消模型处理', 'AbortError')) {
        this.#worker?.terminate();
        this.#worker = null;
        for (const call of this.#pending.values()) call.reject(reason);
        this.#pending.clear();
        this.model?.removeFromParent();
        this.model?.clear();
        for (const { geometry, material } of this.#resources) {
            geometry.dispose();
            material.dispose();
        }
        this.#resources = [];
        this.#file = null;
    }
}
