import createKernel from 'manifold-3d';
import wasmUrl from 'manifold-3d/manifold.wasm?url';

import { readStl } from '../io/readStl.js';
import { knitDocument } from '../knit/geometry.js';
import { readPackage } from '../io/readPackage.js';
import { writePackage } from '../io/writePackage.js';
import { meshBatches } from '../preview/meshBatches.js';
import { readModelFile } from '../../../workers/readModelFile.js';

let document;

self.onmessage = async ({ data }) => {
    try {
        if (data.type === 'load') {
            const report = data.trackProgress
                ? (stage, percent = null) =>
                      self.postMessage({ id: data.id, progress: { stage, percent } })
                : null;
            const buffer = await readModelFile(data.file, false, report);
            const isStl = /\.stl$/i.test(data.file.name);
            report?.(isStl ? '解析 STL 模型' : '解压 3MF 工程');
            const source = isStl
                ? readStl(buffer, data.file.name)
                : readPackage(new Uint8Array(buffer), report);
            if (data.knit) {
                const kernel = await createKernel({ locateFile: () => wasmUrl });
                kernel.setup();
                document = knitDocument(kernel, source, data.knit);
            } else {
                document = source;
            }
            const palette = new Map();
            const totalFaces = document.meshes.reduce(
                (sum, mesh) => sum + mesh.indices.length / 3,
                0
            );
            let completed = 0;
            let percent = 0;
            report?.('生成渲染网格', percent);
            function batchReady(faces) {
                completed += faces;
                const next = Math.floor((completed * 100) / totalFaces);
                if (next !== percent) report('生成渲染网格', next);
                percent = next;
            }
            const meshes = document.meshes.map((mesh) =>
                meshBatches(mesh, palette, data.knit, undefined, report && batchReady)
            );
            const stats = {
                instances: document.instances.length,
                colors: palette.size,
                faces: 0,
                sourceFaces: 0
            };
            for (const item of document.instances) {
                const mesh = document.meshes[item.mesh];
                stats.faces += mesh.indices.length / 3;
                stats.sourceFaces += mesh.sourceFaces;
            }
            const buffers = [];
            for (const batch of meshes.flat()) {
                buffers.push(batch.points.buffer, batch.normals.buffer);
                if (batch.shades) buffers.push(batch.shades.buffer);
            }
            self.postMessage(
                { id: data.id, result: { meshes, instances: document.instances, stats } },
                buffers
            );
        } else if (data.type === 'export') {
            const bytes = writePackage(document);
            self.postMessage({ id: data.id, result: bytes }, [bytes.buffer]);
        }
    } catch (error) {
        self.postMessage({ id: data.id, error: error.message || String(error) });
    }
};
