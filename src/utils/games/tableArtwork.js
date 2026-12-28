import { CanvasTexture, SRGBColorSpace } from 'three';

import { starPoints } from './liberties.js';
import { seatBadge, pieceGlyph } from './fieldMarks.js';
import { armyColor, paintArmy } from './armyArtwork.js';
import { drawGrain, neonLines, riverBank, councilSeal, checkeredStone } from './boardFinish.js';
import { paintKingdomCard } from './kingdomCardArt.js';
import { goFiles, boardFiles } from './boardCoordinates.js';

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
export function boardMap(id, w, h, accent, theme, setup = {}) {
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
            kingdoms: theme?.panel ?? '#1c333c',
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
        if (west) checkeredStone(c, W, H, unit);
        if (stone || east) drawGrain(c, W, H);
        if (five) neonLines(c, W, H, unit);
        if (east || stone || five) {
            const ink = five ? '#5494a8' : '#67442e';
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
                riverBank(c, unit);
                c.fillStyle = '#653c27';
                c.font = 'bold 39px serif';
                c.textAlign = 'center';
                c.fillText('楚　河', 2 * unit, 5.17 * unit);
                c.fillText('漢　界', 7 * unit, 5.17 * unit);
            } else {
                const points = starPoints(w, w === 9 && !setup.handicap ? 5 : 9);
                for (const point of points) {
                    c.beginPath();
                    c.arc(
                        ((point % w) + 0.5) * unit,
                        (Math.floor(point / w) + 0.5) * unit,
                        6,
                        0,
                        Math.PI * 2
                    );
                    c.fillStyle = five ? accent : ink;
                    c.fill();
                }
            }
        }
        if (army) paintArmy(c, unit, setup.four, setup.preparing != null);
        if (social) councilSeal(c, W, H, accent, id === 'werewolf');
        if (stone || five || west) {
            const letters = stone ? goFiles : boardFiles;
            const ink = five ? '#baf5fc' : '#563b28';
            // 坐标放在格线和桌沿之间，避免大棋盘边缘的数字被压住。
            const margin = west ? 12 : 21;
            const fontSize = west ? 17 : 25;
            c.font = 'bold ' + fontSize + 'px monospace';
            c.textAlign = 'center';
            c.textBaseline = 'middle';
            for (let x = 0; x < w; x++) {
                c.fillStyle = west && x % 2 === 0 ? '#f6edd4' : ink;
                c.fillText(letters[setup.flipped ? w - 1 - x : x], (x + 0.5) * unit, H - margin);
            }
            for (let y = 0; y < h; y++) {
                c.fillStyle = west && y % 2 === 1 ? '#f6edd4' : ink;
                c.fillText(String(setup.flipped ? y + 1 : h - y), margin, (y + 0.5) * unit, 29);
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
            if (p.hidden) {
                base = p.side ? '#182634' : '#842d2a';
                color = p.side ? '#c7eaef' : '#ffe19d';
            }
        } else if (army) {
            base = armyColor(p);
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
            if (p.hidden) c.setLineDash([11, 9]);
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
                    id === 'werewolf' ? W - 36 : H * 0.68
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
            }
            const badge = seatBadge(p);
            if (badge) {
                c.fillStyle = p.ally ? '#6ce1ce' : '#f2ca76';
                c.beginPath();
                c.moveTo(W - 125, 18);
                c.lineTo(W - 18, 18);
                c.lineTo(W - 18, 98);
                c.lineTo(W - 71, 82);
                c.lineTo(W - 125, 98);
                c.closePath();
                c.fill();
                c.font = 'bold 38px serif';
                c.fillStyle = '#2b1e2a';
                c.fillText(badge, W - 71, 52);
            }
            // 圆桌最远处的席牌仅数十像素，席号和名称交给屏幕上的投影文字。
            if (id === 'werewolf') return;
            c.fillStyle = '#fff0ce';
            c.font = 'bold 61px serif';
            c.fillText(p.label, W / 2, H * 0.62);
            c.fillStyle = color;
            c.font = 'bold 39px sans-serif';
            c.fillText(p.sub, W / 2, H * 0.78, W - 45);
            c.font = 'bold 32px sans-serif';
            c.fillText(p.note, W / 2, H * 0.89, W - 45);
        } else {
            if (army && p.hidden && p.army) {
                c.fillStyle = '#fff7da42';
                c.beginPath();
                c.moveTo(88, 76);
                c.lineTo(W - 88, 76);
                c.lineTo(W - 88, 218);
                c.quadraticCurveTo(W - 88, 273, 192, 318);
                c.quadraticCurveTo(88, 273, 88, 218);
                c.closePath();
                c.fill();
                c.fillStyle = color;
            }
            if (army && p.shown) {
                c.fillStyle = '#ffe176';
                c.beginPath();
                c.arc(W - 46, 46, 16, 0, 2 * Math.PI);
                c.fill();
                c.fillStyle = color;
            }
            c.font = 'bold ' + (east ? 210 : 147) + 'px serif';
            c.fillText(pieceGlyph(p), W / 2, H * 0.52, W - 36);
        }
    });
}

export function playingCardMap(card, theme, panels) {
    return inkTexture(192, 272, (ctx) => paintKingdomCard(ctx, card, theme, panels));
}
