import { armyLayout } from './armyLayout.js';

export const armyColors = ['#a94036', '#24609b', '#b17a1f', '#247966'];

export function armyColor(piece) {
    if (piece.hidden && !piece.army) return '#405e4e';
    return armyColors[piece.side];
}

// 格子的中心就是道路图中的兵站，弧形铁路与工兵转弯共用相同的端点。
export function paintArmy(c, unit, four, arranged) {
    const { cols, rows, homes, bases, camps, edges, hubs, roads } = armyLayout(four);
    const scale = (i) => (i + 0.5) * unit;
    const x = (i) => scale(i % cols);
    const y = (i) => scale(Math.floor(i / cols));
    if (four) {
        c.fillStyle = '#152b29';
        c.fillRect(0, 0, unit * cols, unit * rows);
        c.strokeStyle = '#c5d9ae17';
        c.lineWidth = 1;
        for (let i = 0; i < cols; i++) {
            c.beginPath();
            c.moveTo(scale(i), 0);
            c.lineTo(scale(i), unit * rows);
            c.moveTo(0, scale(i));
            c.lineTo(unit * cols, scale(i));
            c.stroke();
        }
        c.fillStyle = '#2e4c42';
        c.fillRect(6 * unit, 0, 5 * unit, 17 * unit);
        c.fillRect(0, 6 * unit, 17 * unit, 5 * unit);
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        for (const [i, label] of ['西 · 蓝', '北 · 金', '南 · 红', '东 · 绿'].entries()) {
            const left = i % 2 === 0,
                top = i < 2;
            const cx = (left ? 2.8 : 14.2) * unit,
                cy = (top ? 2.9 : 14.1) * unit;
            const side = [1, 2, 0, 3][i];
            c.save();
            c.translate(cx, cy);
            c.rotate(Math.PI / 4);
            c.strokeStyle = armyColors[side];
            c.lineWidth = 4;
            c.strokeRect(-96, -96, 192, 192);
            c.strokeRect(-85, -85, 170, 170);
            c.rotate(-Math.PI / 4);
            c.fillStyle = '#d1dcbd';
            c.font = 'bold 39px serif';
            c.fillText(label, 0, -14);
            c.font = 'bold 22px sans-serif';
            c.fillStyle = '#a1b6a5';
            c.fillText(side % 2 ? '蓝绿联盟' : '红金联盟', 0, 32);
            c.restore();
        }
    }
    if (arranged)
        for (const [side, positions] of homes.entries()) {
            c.fillStyle = armyColors[side] + '40';
            for (const i of positions) c.fillRect(x(i) - unit / 2, y(i) - unit / 2, unit, unit);
        }
    for (const { a, b, rail, curve } of edges) {
        c.beginPath();
        c.moveTo(x(a), y(a));
        if (curve) {
            const center = (cols * unit) / 2;
            const cx = Math.abs(x(a) - center) > Math.abs(x(b) - center) ? x(a) : x(b);
            const cy = Math.abs(y(a) - center) > Math.abs(y(b) - center) ? y(a) : y(b);
            c.quadraticCurveTo(cx, cy, x(b), y(b));
        } else c.lineTo(x(b), y(b));
        c.strokeStyle = rail ? '#c4c0a3' : '#8fa68f';
        c.lineWidth = rail ? 9 : 3;
        c.stroke();
        if (rail) {
            c.setLineDash([4, 8]);
            c.strokeStyle = '#2b372d';
            c.lineWidth = 5;
            c.stroke();
            c.setLineDash([]);
        }
    }
    for (const i of roads.keys()) {
        c.save();
        c.translate(x(i), y(i));
        if (!four) c.rotate(-Math.PI / 2);
        const fort = arranged && bases.has(i);
        const camp = camps.has(i);
        const hub = hubs.includes(i);
        const station = hub ? { fill: '#b3d8b4', radius: 14 } : { fill: '#8e9a7f', radius: 10 };
        c.fillStyle = camp ? '#f2d594' : station.fill;
        c.beginPath();
        if (fort) c.rect(-23, -19, 46, 38);
        else c.arc(0, 0, camp ? 21 : station.radius, 0, Math.PI * 2);
        c.fill();
        c.strokeStyle = '#23372d';
        c.lineWidth = 3;
        c.stroke();
        if (fort || camp) {
            c.fillStyle = '#37422e';
            c.font = 'bold 24px sans-serif';
            c.textAlign = 'center';
            c.textBaseline = 'middle';
            c.fillText(fort ? '本' : '营', 0, 2);
        }
        c.restore();
    }
}
