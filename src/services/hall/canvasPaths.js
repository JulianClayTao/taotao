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

export function oval(ctx, x, y, rx, ry, ink, rotation = 0) {
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, rotation, 0, Math.PI * 2);
    ctx.fillStyle = ink;
    ctx.fill();
}

export function flower(ctx, x, y, radius, color, center = '#ffdb83') {
    for (let i = 0; i < 6; i++) {
        const angle = (i * Math.PI) / 3;
        oval(
            ctx,
            x + Math.cos(angle) * radius * 0.62,
            y + Math.sin(angle) * radius * 0.62,
            radius * 0.48,
            radius * 0.36,
            color,
            angle
        );
    }
    oval(ctx, x, y, radius * 0.39, radius * 0.39, center);
}

export function cloud(ctx, x, y, size, ink) {
    oval(ctx, x, y, size, 0.28 * size, ink);
    oval(ctx, x - size * 0.32, y - size * 0.2, size * 0.39, size * 0.37, ink);
    oval(ctx, x + size * 0.23, y - size * 0.24, size * 0.43, size * 0.49, ink);
}
