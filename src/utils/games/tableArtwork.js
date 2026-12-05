import { CanvasTexture, SRGBColorSpace } from 'three';

import { camps, linked, railway } from './armyBoard.js';
import { paintKingdomCard } from './kingdomCardArt.js';

export function inkTexture(w, h, paint) {
    const el = document.createElement('canvas');
    el.width = w;
    el.height = h;
    paint(el.getContext('2d'));
    const map = new CanvasTexture(el);
    map.colorSpace = SRGBColorSpace;
    map.anisotropy = 4;
    return map;
}
export function boardMap(id, w, h, accent, theme) {
    const unit = 80,
        W = w * unit,
        H = h * unit;
    return inkTexture(W, H, (c) => {
        const stone = id === 'go',
            five = id === 'gomoku',
            east = id === 'xiangqi',
            army = id === 'junqi',
            west = id === 'chess',
            social = !stone && !five && !east && !army && !west;
        const colors = {
            go: '#dab37e',
            gomoku: '#102d41',
            xiangqi: '#e3b280',
            junqi: '#324c40',
            chess: '#4c4640',
            kingdoms: theme?.panel,
            werewolf: '#28233c'
        };
        c.fillStyle = colors[id];
        c.fillRect(0, 0, W, H);
        const line = (x, y, u, v, color, width = 2) => {
            c.beginPath();
            c.moveTo((x + 0.5) * unit, (y + 0.5) * unit);
            c.lineTo((u + 0.5) * unit, (v + 0.5) * unit);
            c.strokeStyle = color;
            c.lineWidth = width;
            c.stroke();
        };
        if (west) {
            for (let y = 0; y < h; y++)
                for (let x = 0; x < w; x++) {
                    c.fillStyle = (x + y) % 2 ? '#687068' : '#dfd2ad';
                    c.fillRect(x * unit, y * unit, unit, unit);
                }
        }
        if (stone || east) {
            for (let i = 0; i < H; i += 3) {
                c.fillStyle = 'rgba(94,45,10,' + (0.025 + 0.022 * Math.sin(i * 1.78)) + ')';
                c.fillRect(0, i, W, 2);
            }
        }
        if (east || stone || five) {
            const ink = five ? '#47788a' : '#734c38';
            for (let y = 0; y < h; y++) line(0, y, w - 1, y, ink);
            for (let x = 0; x < w; x++) {
                if (east && x > 0 && x < w - 1) {
                    line(x, 0, x, 4, ink);
                    line(x, 5, x, 9, ink);
                } else line(x, 0, x, h - 1, ink);
            }
            if (east) {
                for (const y of [0, 7]) {
                    line(3, y, 5, y + 2, ink);
                    line(5, y, 3, y + 2, ink);
                }
                c.fillStyle = '#79532f';
                c.font = 'bold 39px serif';
                c.textAlign = 'center';
                c.fillText('楚　河', 2 * unit, 5.17 * unit);
                c.fillText('漢　界', 7 * unit, 5.17 * unit);
            } else {
                const points = five ? [3, 7, 11] : [2, 4, 6];
                for (const x of points)
                    for (const y of points) {
                        if (!five && (x === 4) !== (y === 4)) continue;
                        c.beginPath();
                        c.arc((x + 0.5) * unit, (y + 0.5) * unit, 6, 0, Math.PI * 2);
                        c.fillStyle = five ? accent : ink;
                        c.fill();
                    }
            }
        }
        if (army) {
            for (let a = 0; a < 60; a++)
                for (let b = a + 1; b < 60; b++)
                    if (linked(a, b)) {
                        const rail = railway(a, b);
                        line(
                            a % 5,
                            Math.floor(a / 5),
                            b % 5,
                            Math.floor(b / 5),
                            rail ? '#b8b59a' : '#728576',
                            rail ? 7 : 3
                        );
                        if (rail) {
                            c.setLineDash([3, 8]);
                            line(a % 5, Math.floor(a / 5), b % 5, Math.floor(b / 5), '#31392b', 4);
                            c.setLineDash([]);
                        }
                    }
            for (let i = 0; i < 60; i++) {
                const x = ((i % 5) + 0.5) * unit,
                    y = (Math.floor(i / 5) + 0.5) * unit;
                c.fillStyle = camps.has(i) ? '#d3c98f' : '#7c8871';
                c.beginPath();
                c.arc(x, y, camps.has(i) ? 19 : 11, 0, Math.PI * 2);
                c.fill();
            }
        }
        if (social) {
            c.save();
            c.translate(W / 2, H / 2);
            c.scale(1, 0.75);
            for (let r = 45; r < W * 0.51; r += 49) {
                c.strokeStyle = accent + '5c';
                c.lineWidth = r < 150 ? 3 : 1;
                c.beginPath();
                c.arc(0, 0, r, 0, Math.PI * 2);
                c.stroke();
            }
            c.rotate(Math.PI / 4);
            c.strokeRect(-68, -68, 136, 136);
            c.rotate(-Math.PI / 4);
            c.fillStyle = accent;
            c.textAlign = 'center';
            c.textBaseline = 'middle';
            c.font = 'bold 65px serif';
            c.fillText(id === 'kingdoms' ? '令' : '☾', 0, 0);
            c.restore();
        }
        if (stone || five || west) {
            const letters = stone ? 'ABCDEFGHJ' : 'ABCDEFGHIJKLMNO';
            c.font = 'bold 15px monospace';
            c.textAlign = 'center';
            c.textBaseline = 'middle';
            for (let x = 0; x < w; x++) {
                c.fillStyle = west && x % 2 === 0 ? '#f6edd4' : five ? '#95d9df' : '#624a38';
                c.fillText(letters[x], (x + 0.5) * unit, H - 11);
            }
            for (let y = 0; y < h; y++) {
                c.fillStyle = west && y % 2 === 1 ? '#f6edd4' : five ? '#95d9df' : '#624a38';
                c.fillText(String(h - y), 13, (y + 0.5) * unit);
            }
        }
        c.strokeStyle = accent;
        c.lineWidth = 5;
        c.strokeRect(4, 4, W - 8, H - 8);
    });
}
export function tokenMap(p, id, accent, portraits, portraitIndex, theme) {
    const social = id === 'kingdoms' || id === 'werewolf',
        east = id === 'xiangqi',
        army = id === 'junqi';
    return inkTexture(384, social ? 448 : 384, (c) => {
        const H = c.canvas.height,
            W = c.canvas.width;
        let base = id === 'kingdoms' ? theme.panel : '#302d48';
        let color = p.dead ? '#969498' : accent;
        if (east) {
            base = '#f6d398';
            color = p.side ? '#292d2b' : '#a92e28';
        } else if (army) {
            base = p.hidden ? '#44554a' : ['#763d36', '#23445d'][p.side];
            color = '#f1eaca';
        }
        c.fillStyle = base;
        c.fillRect(0, 0, W, H);
        c.strokeStyle = color;
        c.lineWidth = 6;
        if (east) {
            c.beginPath();
            c.arc(W / 2, H / 2, 169, 0, Math.PI * 2);
            c.stroke();
            c.beginPath();
            c.arc(W / 2, H / 2, 155, 0, Math.PI * 2);
            c.lineWidth = 2;
            c.stroke();
        } else {
            c.strokeRect(13, 13, W - 26, H - 26);
            c.lineWidth = 2;
            c.strokeRect(22, 22, W - 44, H - 44);
        }
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        c.fillStyle = color;
        if (social) {
            if (portraits && portraitIndex >= 0) {
                const cell = portraits.width / 4;
                c.save();
                if (p.dead) c.filter = 'grayscale(1) brightness(.6)';
                c.drawImage(
                    portraits,
                    (portraitIndex % 4) * cell,
                    Math.floor(portraitIndex / 4) * cell,
                    cell,
                    cell,
                    18,
                    18,
                    W - 36,
                    H * 0.68
                );
                c.restore();
            } else if (p.faction) {
                c.fillStyle = '#442b26';
                c.fillRect(22, 22, W - 44, H * 0.5);
                c.fillStyle = '#ecc187';
                c.font = 'bold 108px serif';
                c.fillText(p.faction, W / 2, H * 0.3);
            }
            if (id === 'kingdoms') {
                const ink = c.createLinearGradient(0, H * 0.42, 0, H * 0.72);
                ink.addColorStop(0, '#10132100');
                ink.addColorStop(1, '#101321');
                c.fillStyle = ink;
                c.fillRect(18, H * 0.42, W - 36, H * 0.31);
                c.fillStyle = '#111525ed';
                c.fillRect(18, 18, 52, 53);
                c.fillStyle = color;
                c.fillRect(18, 18, 5, 53);
                c.font = 'bold 35px "KaiTi", serif';
                c.fillText(p.faction, 46, 46);
            } else {
                c.fillStyle = '#10151ddc';
                c.fillRect(18, H * 0.53, W - 36, H * 0.18);
            }
            c.fillStyle = '#fff0ce';
            c.font = 'bold 61px serif';
            c.fillText(p.label, W / 2, H * 0.62);
            c.fillStyle = color;
            c.font = 'bold 33px sans-serif';
            c.fillText(p.sub, W / 2, H * 0.78, W - 45);
            c.font = 'bold 26px sans-serif';
            c.fillText(p.note, W / 2, H * 0.89, W - 45);
        } else {
            c.font = 'bold ' + (east ? 210 : 125) + 'px serif';
            c.fillText(p.hidden ? '✦' : p.label, W / 2, H * 0.52, W - 36);
        }
    });
}

export function playingCardMap(card, theme, panels) {
    return inkTexture(192, 272, (ctx) => paintKingdomCard(ctx, card, theme, panels));
}
