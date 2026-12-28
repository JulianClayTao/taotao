// 棋面纹理只在创建棋桌时绘制一次，平面与 WebGL 共用相同的格心和刻线。
function wash(c, width, height, center, edge) {
    const g = c.createRadialGradient(
        width * 0.46,
        height * 0.4,
        0,
        width * 0.48,
        height * 0.46,
        Math.max(width, height) * 0.68
    );
    g.addColorStop(0, center);
    g.addColorStop(1, edge);
    c.fillStyle = g;
    c.fillRect(0, 0, width, height);
}

export function drawGrain(c, width, height) {
    c.save();
    wash(c, width, height, '#fff4b936', '#6b321133');
    // 斜切木纹。使用连续曲线控制疏密，缩小后不会和横线重合。
    const span = height / 3;
    for (let i = -10; i < width + 12; i += 3) {
        const x = i + 4 * Math.cos(i / 80);
        const bulge = Math.sin(i / 32) * 7;
        c.beginPath();
        c.moveTo(x, 0);
        c.bezierCurveTo(x + bulge, span, x - 2 * bulge, 2 * span, x + bulge, height);
        c.strokeStyle = i % 4 ? '#7538100f' : '#fffae326';
        c.lineWidth = 1.2 + 0.8 * Math.sin(i * 1.78);
        c.stroke();
    }
    c.restore();
}

export function checkeredStone(c, width, height, unit) {
    c.save();
    for (let y = 0; y < height; y += unit) {
        for (let x = 0; x < width; x += unit) {
            const dark = ((x + y) / unit) % 2;
            const g = c.createLinearGradient(x, y, x + unit, y + unit);
            g.addColorStop(0, dark ? '#7a8fa2' : '#f5e5c3');
            g.addColorStop(0.55, dark ? '#627789' : '#dfd5c0');
            g.addColorStop(1, dark ? '#586878' : '#d4bf9c');
            c.fillStyle = g;
            c.fillRect(x, y, unit, unit);
            c.strokeStyle = '#231b2d44';
            c.lineWidth = 1.3;
            c.strokeRect(x, y, unit, unit);
            c.strokeStyle = '#fff6eb60';
            c.beginPath();
            c.moveTo(x + 1, y + unit - 1);
            c.lineTo(x + 1, y + 1);
            c.lineTo(x + unit - 1, y + 1);
            c.stroke();
        }
    }
    wash(c, width, height, '#d7fff80d', '#13274b25');
    c.restore();
}

export function riverBank(c, unit) {
    c.save();
    c.strokeStyle = '#80452a';
    c.lineWidth = 2.3;
    for (const row of [2, 3, 6, 7]) {
        const positions = row === 2 || row === 7 ? [1, 7] : [0, 2, 4, 6, 8];
        for (const col of positions) {
            const x = (col + 0.5) * unit;
            const y = (row + 0.5) * unit;
            for (const dx of [-1, 1]) {
                if (col + dx < 0 || col + dx > 8) continue;
                for (const dy of [-1, 1]) {
                    c.beginPath();
                    c.moveTo(x + dx * 18, y + dy * 6);
                    c.lineTo(x + dx * 6, y + dy * 6);
                    c.lineTo(x + dx * 6, y + dy * 18);
                    c.stroke();
                }
            }
        }
    }
    const bank = c.createLinearGradient(0, 4.5 * unit, 0, 5.5 * unit);
    bank.addColorStop(0, '#70452021');
    bank.addColorStop(0.5, '#dcebd129');
    bank.addColorStop(1, '#583a2c29');
    c.fillStyle = bank;
    c.fillRect(unit / 2 + 1, 4.5 * unit + 1, 8 * unit - 2, unit - 2);
    c.strokeStyle = '#7643243a';
    c.lineWidth = 1.2;
    for (let j = -3; j <= 3; j++) {
        c.beginPath();
        const y = 5 * unit + j * 7;
        c.moveTo(3.2 * unit, y);
        for (let k = 0; k < 6; k++) {
            const x = (3.2 + k * 0.43) * unit;
            c.bezierCurveTo(x + 13, y - 7, x + 18, y + 7, x + unit * 0.43, y);
        }
        c.stroke();
    }
    c.restore();
}

export function neonLines(c, width, height, unit) {
    c.save();
    wash(c, width, height, '#006d7d44', '#03091dd9');
    c.strokeStyle = '#56eaff69';
    c.lineWidth = 3;
    // 四角光轨留在刻度以内，不绘进棋格。
    for (const x of [0, width])
        for (const y of [0, height]) {
            c.save();
            c.translate(x, y);
            c.scale(x ? -1 : 1, y ? -1 : 1);
            c.beginPath();
            c.moveTo(11, unit * 2.8);
            c.lineTo(11, unit * 0.47);
            c.lineTo(unit * 0.47, 11);
            c.lineTo(unit * 2.8, 11);
            c.stroke();
            c.restore();
        }
    c.restore();
}

// 狼村使用星盘与月相，赤壁用铜镜状的放射纹和回纹边饰。
export function councilSeal(c, width, height, accent, village) {
    c.save();
    wash(
        c,
        width,
        height,
        village ? '#7353ad72' : '#1b5b5e7a',
        village ? '#070a21ba' : '#040f1daf'
    );
    c.translate(width / 2, height / 2);
    c.scale(1, height / width);
    const r = width * 0.48;
    c.strokeStyle = accent + '67';
    c.fillStyle = accent + '9e';
    for (const radius of [0.225, 0.25, 0.56, 0.79, 0.805, 0.97, 1]) {
        c.lineWidth = radius === 1 ? 3 : 1.5;
        c.beginPath();
        c.arc(0, 0, r * radius, 0, 2 * Math.PI);
        c.stroke();
    }
    for (let i = 0; i < 72; i++) {
        c.rotate(Math.PI / 36);
        const major = i % 6 === 0;
        c.lineWidth = major ? 3 : 1.5;
        c.beginPath();
        c.moveTo(0, r * 0.965);
        c.lineTo(0, r * (major ? 0.82 : 0.92));
        c.stroke();
        if (!major) continue;
        c.beginPath();
        c.moveTo(0, r * 0.29);
        c.lineTo(-r * 0.045, r * 0.45);
        c.lineTo(0, r * (village ? 0.55 : 0.77));
        c.lineTo(r * 0.045, r * 0.45);
        c.closePath();
        c.stroke();
        if (village) {
            c.beginPath();
            c.arc(0, r * 0.655, r * 0.032, 0, 2 * Math.PI);
            if (i % 18 === 0) c.fill();
            else c.stroke();
        }
    }
    c.fillStyle = accent;
    if (village) {
        c.beginPath();
        c.arc(0, 0, r * 0.16, Math.PI * 0.25, Math.PI * 1.75);
        c.bezierCurveTo(-r * 0.12, -r * 0.14, -r * 0.12, r * 0.14, r * 0.113, r * 0.113);
        c.fill();
    } else {
        c.rotate(Math.PI / 4);
        c.strokeRect(-r * 0.21, -r * 0.21, r * 0.42, r * 0.42);
        c.rotate(-Math.PI / 4);
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        c.font = 'bold ' + r * 0.32 + 'px serif';
        c.fillText('令', 0, 0);
    }
    c.restore();
}
