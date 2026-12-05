import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';

import { handleRequest } from './handleRequest.js';
import { unpackScene } from '../utils/editor/scenePacket.js';

handleRequest(async (packets) => {
    const roots = packets.map(unpackScene);
    const animations = roots.map((root) => {
        const clips = new Set();
        root.traverse((node) => {
            for (const clip of node.animations) clips.add(clip);
        });
        return [...clips];
    });
    const result = await new GLTFExporter().parseAsync(roots, {
        binary: true,
        animations: roots.length === 1 ? animations[0] : animations
    });
    return { result, transfer: [result] };
});
