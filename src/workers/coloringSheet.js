import { handleRequest } from './handleRequest.js';
import { quantizePixels } from '../utils/quantization/quantizePixels.js';
import { coloringRegions } from '../utils/quantization/coloringRegions.js';

handleRequest(async ({ file, count, level }) => {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, 48 / Math.max(bitmap.width, bitmap.height));
    const width = Math.max(1, Math.round(bitmap.width * scale));
    const height = Math.max(1, Math.round(bitmap.height * scale));
    const canvas = new OffscreenCanvas(width, height);
    const context = canvas.getContext('2d');
    try {
        context.fillStyle = '#ffffff';
        context.fillRect(0, 0, width, height);
        context.imageSmoothingQuality = 'high';
        context.drawImage(bitmap, 0, 0, width, height);
    } finally {
        bitmap.close();
    }
    const { palette, labelMap } = await quantizePixels(
        context.getImageData(0, 0, width, height),
        count
    );
    const sheet = coloringRegions(labelMap, width, palette, level);
    return { result: { id: 'upload', name: '我的底图', width, height, ...sheet } };
});
