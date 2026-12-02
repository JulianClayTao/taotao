import { Color, BufferGeometry, BufferAttribute } from 'three';
import createKernel from 'manifold-3d';
import wasmUrl from 'manifold-3d/manifold.wasm?url';

import { readStl } from '../io/readStl.js';
import { knitDocument } from '../knit/geometry.js';
import { readPackage } from '../io/readPackage.js';
import { writePackage } from '../io/writePackage.js';

let document;

function renderMesh({ positions, indices, colors }, palette, knit) {
    const points = new Float32Array(indices.length * 3);
    const shades = new Float32Array(indices.length * 4);
    let sharedNormals;
    let normals;
    if (knit) {
        const surface = new BufferGeometry();
        surface.setAttribute('position', new BufferAttribute(positions, 3));
        surface.setIndex(new BufferAttribute(indices, 1));
        surface.computeVertexNormals();
        sharedNormals = surface.attributes.normal.array;
        normals = new Float32Array(points.length);
    }
    let transparent = false;
    for (let i = 0; i < indices.length; i++) {
        const start = indices[i] * 3;
        points[i * 3] = positions[start];
        points[i * 3 + 1] = positions[start + 1];
        points[i * 3 + 2] = positions[start + 2];
        if (sharedNormals) {
            normals[i * 3] = sharedNormals[start];
            normals[i * 3 + 1] = sharedNormals[start + 1];
            normals[i * 3 + 2] = sharedNormals[start + 2];
        }
        const rgba = colors[i];
        if (!palette.has(rgba)) {
            const rgb = new Color(rgba >>> 8);
            palette.set(rgba, [rgb.r, rgb.g, rgb.b, (rgba & 255) / 255]);
        }
        shades.set(palette.get(rgba), i * 4);
        transparent ||= (rgba & 255) < 255;
    }
    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new BufferAttribute(points, 3));
    if (!normals) {
        geometry.computeVertexNormals();
        normals = geometry.attributes.normal.array;
    }
    geometry.computeBoundingBox();
    const box = geometry.boundingBox;
    return {
        points,
        shades,
        normals,
        transparent,
        min: box.min.toArray(),
        max: box.max.toArray()
    };
}

self.onmessage = async ({ data }) => {
    try {
        if (data.type === 'load') {
            const buffer = await data.file.arrayBuffer();
            const source = /\.stl$/i.test(data.file.name)
                ? readStl(buffer, data.file.name)
                : readPackage(new Uint8Array(buffer));
            if (data.knit) {
                const kernel = await createKernel({ locateFile: () => wasmUrl });
                kernel.setup();
                document = knitDocument(kernel, source, data.knit);
            } else {
                document = source;
            }
            const palette = new Map();
            const meshes = document.meshes.map((mesh) => renderMesh(mesh, palette, data.knit));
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
            const buffers = meshes.flatMap((mesh) => [
                mesh.points.buffer,
                mesh.shades.buffer,
                mesh.normals.buffer
            ]);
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
