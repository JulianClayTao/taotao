import { handleRequest } from './handleRequest.js';
import { ModelLoader } from '../utils/threeScene.js';
import { groupGeometry } from '../utils/fcol/groupMesh.js';
import { parseFcol } from '../utils/fcol/parseFile.js';
import { packGeometry } from '../utils/geometryPacket.js';

handleRequest(async ({ file, scheme }) => {
    if (!scheme) {
        const result = parseFcol(await file.arrayBuffer());
        return {
            result,
            transfer: result.schemes.flatMap(({ counts, faceIndices }) => [
                counts.buffer,
                faceIndices.buffer
            ])
        };
    }
    const model = await ModelLoader.loadFromFile(file);
    return packGeometry(groupGeometry(model, scheme));
});
