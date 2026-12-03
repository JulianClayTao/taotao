import { createOpenSCAD } from 'openscad-wasm';
import { STLLoader } from 'three/examples/jsm/loaders/STLLoader.js';

import { handleRequest } from './handleRequest.js';
import { packGeometry } from '../utils/geometryPacket.js';

handleRequest(async (source) => {
    const compiler = await createOpenSCAD();
    const stl = await compiler.renderToStl(source);
    return packGeometry(new STLLoader().parse(stl));
});
