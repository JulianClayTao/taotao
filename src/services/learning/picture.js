// 学习馆画板共用本地 PNG 导出，底稿、提示和工具栏不进作品。
export function downloadPicture(canvas, title) {
    const link = document.createElement('a');
    link.download = title + '.png';
    link.href = canvas.toDataURL();
    link.click();
}

export function drawStrokes(lines, inks, height) {
    const canvas = document.createElement('canvas');
    canvas.width = 1200;
    canvas.height = height * 2;
    const context = canvas.getContext('2d');
    context.scale(2, 2);
    context.fillStyle = '#fffdf7';
    context.fillRect(0, 0, 600, height);
    context.lineCap = 'round';
    context.lineJoin = 'round';
    context.lineWidth = 6;
    for (const line of lines) {
        context.strokeStyle = inks[line.color];
        context.stroke(new Path2D(line.d));
    }
    return canvas;
}
