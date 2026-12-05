export async function quantizePixels({ data: pixels, width, height }, colorCount) {
    const { Imagequant, ImagequantImage } = await import('imagequant');
    const processor = new Imagequant();
    let png;
    try {
        processor.set_max_colors(colorCount);
        processor.set_quality(0, 100);
        processor.set_speed(1);
        const rgba = new Uint8Array(pixels.buffer, pixels.byteOffset, pixels.byteLength);
        png = processor.process(new ImagequantImage(rgba, width, height, 0));
    } finally {
        processor.free();
    }

    const bitmap = await createImageBitmap(new Blob([png], { type: 'image/png' }), {
        colorSpaceConversion: 'none'
    });
    let quantizedImageData;
    try {
        const canvas = new OffscreenCanvas(width, height);
        const context = canvas.getContext('2d', { colorSpace: 'srgb' });
        context.drawImage(bitmap, 0, 0);
        quantizedImageData = context.getImageData(0, 0, width, height, { colorSpace: 'srgb' });
    } finally {
        bitmap.close();
    }
    const qPixels = quantizedImageData.data;
    const qWidth = quantizedImageData.width;
    const qHeight = quantizedImageData.height;

    // 从量化图像提取实际调色板颜色
    const paletteSet = new Map();
    for (let i = 0; i < qWidth * qHeight; i++) {
        const r = qPixels[i * 4];
        const g = qPixels[i * 4 + 1];
        const b = qPixels[i * 4 + 2];
        const key = `${r}_${g}_${b}`;
        if (!paletteSet.has(key)) {
            paletteSet.set(key, { index: paletteSet.size, rgb: [r, g, b] });
        }
    }
    const palette = Array.from(paletteSet.values())
        .sort((a, b) => a.index - b.index)
        .map((entry) => entry.rgb);

    // 不使用 imagequant 的 dithered 输出做标签，而是自己对原始贴图做最近邻映射
    // 这样每个像素严格对应一个调色板颜色，不会有抖动杂点
    const labelMap = new Uint8Array(width * height);
    for (let i = 0; i < width * height; i++) {
        const offset = i * 4;
        const r = pixels[offset];
        const g = pixels[offset + 1];
        const b = pixels[offset + 2];
        let nearest = 0;
        let nearestDist = Infinity;
        for (let p = 0; p < palette.length; p++) {
            const dr = r - palette[p][0];
            const dg = g - palette[p][1];
            const db = b - palette[p][2];
            const dist = dr * dr + dg * dg + db * db;
            if (dist < nearestDist) {
                nearestDist = dist;
                nearest = p;
            }
        }
        labelMap[i] = nearest;
    }
    return { palette, labelMap };
}
