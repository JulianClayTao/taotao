import { Box3, Group } from 'three';

import { runWorker } from '../runWorker.js';
import { unpackScene } from '../../utils/editor/scenePacket.js';
import { ThreeMfLoader } from '../../utils/threeMf/ThreeMfLoader.js';
import EditorWorker from '../../workers/editorWorker.js?worker';

export const MODEL_FILE = /\.(?:stl|glb|gltf|obj|3mf|fbx)$/i;

export function releaseModel(root) {
    const resources = new Set();
    const bitmaps = new Set();
    root.traverse(({ geometry, material, skeleton }) => {
        if (geometry) resources.add(geometry);
        if (skeleton) resources.add(skeleton);
        for (const item of Array.isArray(material) ? material : [material]) {
            if (!item) continue;
            resources.add(item);
            for (const value of Object.values(item)) {
                if (!value?.isTexture) continue;
                resources.add(value);
                if (value.image?.close) bitmaps.add(value.image);
            }
        }
    });
    for (const resource of resources) resource.dispose();
    for (const image of bitmaps) image.close();
}

export async function importModel(file, assets, signal, onProgress) {
    let source;
    let dispose;
    if (/\.(3mf|stl)$/i.test(file.name)) {
        const session = await ThreeMfLoader.load(file, { signal, onProgress });
        source = session.model;
        dispose = () => session.dispose();
    } else {
        const viewport = { innerWidth: window.innerWidth, innerHeight: window.innerHeight };
        const packet = await runWorker(
            EditorWorker,
            { file, assets, viewport },
            signal,
            [],
            onProgress
        );
        onProgress?.({ stage: '创建场景对象', percent: null });
        source = unpackScene(packet);
        dispose = () => releaseModel(source);
    }
    try {
        signal.throwIfAborted();
        const box = new Box3().setFromObject(source);
        if (box.isEmpty() || !Number.isFinite(box.min.length() + box.max.length())) {
            throw new Error('模型没有可编辑的几何体');
        }
        // 变换手柄位于模型中心，源文件的局部层级和世界摆放保留在内层。
        const root = new Group();
        root.name = file.name;
        const offset = new Group();
        box.getCenter(root.position);
        offset.position.copy(root.position).negate();
        root.add(offset);
        offset.add(source);
        return { root, dispose };
    } catch (error) {
        dispose();
        throw error;
    }
}
