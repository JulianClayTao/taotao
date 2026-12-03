export async function debugTexture(debugData) {
    const { labels, coverage, width, height, palette } = debugData;
    // 缩放到最大 512 方便页面展示
    const scale = Math.min(1, 512 / Math.max(width, height));
    const canvasW = Math.round(width * scale);
    const canvasH = Math.round(height * scale);
    const canvas = new OffscreenCanvas(canvasW, canvasH);
    const ctx = canvas.getContext('2d');

    // 半透明背景
    ctx.fillStyle = '#222';
    ctx.fillRect(0, 0, canvasW, canvasH);

    const imageData = ctx.createImageData(canvasW, canvasH);
    const data = imageData.data;

    for (let y = 0; y < canvasH; y++) {
        const srcY = Math.floor(y / scale);
        for (let x = 0; x < canvasW; x++) {
            const srcX = Math.floor(x / scale);
            const srcIdx = srcY * width + srcX;
            const dstIdx = (y * canvasW + x) * 4;

            if (!coverage[srcIdx]) {
                // 未覆盖区域：深灰色半透明
                data[dstIdx] = 40;
                data[dstIdx + 1] = 40;
                data[dstIdx + 2] = 40;
                data[dstIdx + 3] = 180;
            } else {
                const label = labels[srcIdx];
                if (label < palette.length) {
                    const [r, g, b] = palette[label];
                    data[dstIdx] = r;
                    data[dstIdx + 1] = g;
                    data[dstIdx + 2] = b;
                    data[dstIdx + 3] = 255;
                } else {
                    data[dstIdx] = 255;
                    data[dstIdx + 1] = 0;
                    data[dstIdx + 2] = 255;
                    data[dstIdx + 3] = 255;
                }
            }
        }
    }

    ctx.putImageData(imageData, 0, 0);

    // 画颜色区域边界线
    ctx.strokeStyle = 'rgba(255,255,255,0.4)';
    ctx.lineWidth = 0.5;
    for (let y = 0; y < canvasH - 1; y++) {
        const srcY = Math.floor(y / scale);
        for (let x = 0; x < canvasW - 1; x++) {
            const srcX = Math.floor(x / scale);
            const idx = srcY * width + srcX;
            if (!coverage[idx]) continue;
            const current = labels[idx];
            const right = labels[srcY * width + Math.min(srcX + 1, width - 1)];
            const down = labels[Math.min(srcY + 1, height - 1) * width + srcX];
            if (
                (coverage[srcY * width + srcX + 1] && right !== current) ||
                (coverage[(srcY + 1) * width + srcX] && down !== current)
            ) {
                ctx.fillStyle = 'rgba(255,255,255,0.7)';
                ctx.fillRect(x, y, 1, 1);
            }
        }
    }

    return canvas.convertToBlob();
}
