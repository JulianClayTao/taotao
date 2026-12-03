import { handleRequest } from './handleRequest.js';
import { QuantizeModel } from '../utils/quantizeModel.js';
import { debugTexture } from '../utils/quantization/debugTexture.js';

handleRequest(async ({ url, colorCount }) => {
    const { mesh, palette, debugOriginalImage, debugLabelMap } = await QuantizeModel.process(url, {
        colorCount
    });
    const { index, groups, boundingBox, boundingSphere } = mesh.geometry;
    const labels = await debugTexture(debugLabelMap);
    return {
        result: {
            indices: index.array,
            groups,
            palette: palette.map(({ hex }) => hex),
            min: boundingBox.min.toArray(),
            max: boundingBox.max.toArray(),
            center: boundingSphere.center.toArray(),
            radius: boundingSphere.radius,
            debugCanvasUrl: new FileReaderSync().readAsDataURL(labels),
            debugOriginalUrl: debugOriginalImage
        },
        transfer: [index.array.buffer]
    };
});
