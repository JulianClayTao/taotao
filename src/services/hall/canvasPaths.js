function trace(ctx, points) {
    ctx.beginPath();
    points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
}

export function stroke(ctx, points, color, width = 1) {
    trace(ctx, points);
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.stroke();
}

export function face(ctx, points, color) {
    trace(ctx, points);
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
}
