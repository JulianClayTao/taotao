import { runWorker } from '../runWorker.js';
import { packScene } from '../../utils/editor/scenePacket.js';
import ExportWorker from '../../workers/exportScene.js?worker';

export async function exportScene(roots, signal) {
    // 编辑器只修改对象变换，几何包围盒可以复用。传输副本，保留视口使用的数组与位图。
    const snapshots = roots.map((root) => structuredClone(packScene(root, true)));
    const bytes = await runWorker(
        ExportWorker,
        snapshots.map((packet) => packet.result),
        signal,
        snapshots.flatMap((packet) => packet.transfer)
    );
    signal.throwIfAborted();
    const url = URL.createObjectURL(new Blob([bytes], { type: 'model/gltf-binary' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = '模型场景.glb';
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
}
