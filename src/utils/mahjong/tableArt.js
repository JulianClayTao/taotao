export function readTableTheme(container) {
    const style = getComputedStyle(container);
    const palette = {};
    for (const name of ['base', 'panel', 'raised', 'line', 'accent', 'contact', 'muted']) {
        palette[name] = style.getPropertyValue('--ui-' + name).trim();
    }
    return palette;
}

export function updateDial(canvas, game, theme) {
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, 256, 160);
    ctx.fillStyle = theme.base;
    ctx.fillRect(0, 0, 256, 160);
    ctx.strokeStyle = theme.line;
    ctx.lineWidth = 2;
    ctx.strokeRect(5, 5, 246, 150);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = theme.accent;
    ctx.font = 'bold 48px monospace';
    ctx.fillText(String(game?.wall.length ?? 108), 128, 80);
    const positions = [
        [128, 131],
        [218, 80],
        [128, 27],
        [38, 80]
    ];
    ctx.font = '22px serif';
    for (const [i, [x, y]] of positions.entries()) {
        ctx.fillStyle = i === game?.actor ? theme.contact : theme.muted;
        ctx.fillText('东南西北'[(i - (game?.dealer ?? 0) + 4) % 4], x, y);
    }
}
