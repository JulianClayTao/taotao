const TAU = Math.PI * 2;
const palette = ['#3dd7bc', '#5376fc', '#ec66ae', '#ffad43', '#ff815f'];

function ring(radius, y, count, twist = 0) {
    return Array.from({ length: count }, (_, i) => {
        const a = (i * TAU) / count + twist;
        return [radius * Math.cos(a), y, radius * Math.sin(a)];
    });
}

function surface(faces, lower, upper, ink, triangles = false) {
    for (let i = 0; i < lower.length; i++) {
        const j = (i + 1) % lower.length;
        const color = typeof ink === 'function' ? ink(i) : ink;
        const quad = [lower[i], upper[i], upper[j], lower[j]];
        if (triangles) {
            faces.push([quad.slice(0, 3), color], [[quad[0], quad[2], quad[3]], color]);
        } else faces.push([quad, color]);
    }
}

export function createSpecimen(kind) {
    const faces = [];
    if (kind === 'palette') {
        const rows = 7,
            cols = 12;
        let previous;
        for (let row = 0; row <= rows; row++) {
            const a = (Math.PI * row) / rows;
            const current = ring(Math.max(0.015, Math.sin(a)), -Math.cos(a), cols, row * 0.14);
            if (previous)
                surface(
                    faces,
                    previous,
                    current,
                    (i) => palette[(Math.floor(i / 3) + Math.floor(row / 2)) % palette.length],
                    true
                );
            previous = current;
        }
    } else if (kind === 'facets') {
        const girdle = ring(1.06, 0.1, 8, 0.18),
            table = ring(0.57, 0.67, 8, 0.45);
        const blues = ['#27bfad', '#168f95', '#42e6c3', '#7ee8ed'];
        surface(faces, ring(0.025, -0.96, 8, 0.18), girdle, (i) => blues[i % 4]);
        surface(faces, girdle, table, (i) => blues[(i + 1) % 4], true);
        faces.push([table, '#a1ffed']);
    } else if (kind === 'vase') {
        let previous;
        for (let row = 0; row <= 20; row++) {
            const u = row / 20;
            const radius = 0.39 + 0.42 * Math.sin(u * Math.PI) ** 2 + 0.13 * Math.cos(u * TAU);
            const current = ring(radius, 2 * u - 1, 20, u * 0.7);
            if (previous) surface(faces, previous, current, row % 4 === 0 ? '#ffa789' : '#ff7155');
            previous = current;
        }
        surface(faces, previous, ring(0.41, 0.96, 20, 0.7), '#ffcdbe');
    } else if (kind === 'gear') {
        const n = 48;
        const crown = (y) =>
            ring(1, y, n).map(([x, h, z], i) => {
                const r = i % 4 === 1 || i % 4 === 2 ? 1.08 : 0.84;
                return [x * r, h, z * r];
            });
        const top = crown(0.29),
            bottom = crown(-0.29),
            bore = ring(0.38, 0.29, n);
        surface(faces, bottom, top, '#515ad6');
        surface(faces, top, bore, '#959cff');
        surface(faces, bore, ring(0.38, -0.29, n), '#31377d');
    } else if (kind === 'mesh' || kind === 'twist') {
        // 管面绕主环逐段连接，抬起一侧以展示孔洞和线框。
        const tube = (i) =>
            Array.from({ length: 10 }, (_, j) => {
                const a = (i * TAU) / 28,
                    b = (j * TAU) / 10;
                const r = 0.72 + 0.26 * Math.cos(b);
                const x = r * Math.cos(a),
                    z = r * Math.sin(a);
                const y = 0.26 * Math.sin(b) + (kind === 'twist' ? 0.34 * Math.sin(3 * a) : 0);
                return [x, 0.78 * y - 0.63 * z, 0.63 * y + 0.78 * z];
            });
        for (let i = 0; i < 28; i++)
            surface(
                faces,
                tube(i),
                tube(i + 1),
                kind === 'mesh' ? '#247ded' : '#a56aff',
                kind === 'mesh'
            );
    } else {
        const levels = kind === 'layers' ? 4 : 1;
        for (let i = 0; i < levels; i++) {
            const y = levels === 1 ? -0.57 : i * 0.44 - 0.73;
            const top = ring(1.04, levels === 1 ? 0.57 : y + 0.16, 4, 0.21);
            surface(faces, ring(1.04, y, 4, 0.21), top, '#bb5f25');
            faces.push([top, ['#ff8d3d', '#ff9853', '#ffb665', '#ffd295'][i]]);
        }
    }
    return faces;
}

export function drawSpecimen(canvas, faces, kind, yaw, pitch, scan) {
    const ctx = canvas.getContext('2d');
    const w = canvas.clientWidth,
        h = canvas.clientHeight;
    if (!ctx || !w || !h) return;
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    const width = Math.round(w * ratio);
    const height = Math.round(h * ratio);
    if (canvas.width !== width) canvas.width = width;
    if (canvas.height !== height) canvas.height = height;
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.clearRect(0, 0, w, h);
    const size = Math.min(h * 0.39, w * 0.38);
    ctx.translate(w * 0.5, h * 0.52);
    ctx.scale(size, size);
    const shadow = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
    shadow.addColorStop(0, '#20365855');
    shadow.addColorStop(1, '#01090d00');
    ctx.save();
    ctx.translate(0, 0.86);
    ctx.scale(1.23, 0.18);
    ctx.fillStyle = shadow;
    ctx.fillRect(-1, -1, 2, 2);
    ctx.restore();
    ctx.beginPath();
    ctx.ellipse(0, 0.91, 1.16, 0.19, 0, 0, TAU);
    ctx.strokeStyle = '#5a749c44';
    ctx.lineWidth = 0.8 / size;
    ctx.stroke();

    const turn = (kind === 'layers' ? 0.03 : 0.5) + yaw;
    const sinYaw = Math.sin(turn);
    const cosYaw = Math.cos(turn);
    const sinPitch = Math.sin(0.43 + pitch);
    const cosPitch = Math.cos(0.43 + pitch);
    const polygons = faces
        .map(([vertices, ink]) => {
            const points = vertices.map(([x, y, z]) => {
                const d = x * sinYaw + z * cosYaw;
                return [
                    x * cosYaw - z * sinYaw,
                    d * sinPitch - y * cosPitch,
                    d * cosPitch + y * sinPitch
                ];
            });
            const depth = points.reduce((s, p) => s + p[2], 0) / points.length;
            return { vertices, points, depth, ink };
        })
        .sort((a, b) => a.depth - b.depth);
    for (const { vertices, points, ink } of polygons) {
        const [a, b, c] = points;
        const ux = b[0] - a[0],
            uy = b[1] - a[1],
            uz = b[2] - a[2];
        const vx = c[0] - a[0],
            vy = c[1] - a[1],
            vz = c[2] - a[2];
        const nx = uy * vz - uz * vy,
            ny = uz * vx - ux * vz,
            nz = ux * vy - uy * vx;
        const norm = Math.hypot(nx, ny, nz) || 1;
        const facing = nz < 0 ? -1 : 1;
        const light = ((-nx * 0.45 - ny * 0.72 + nz * 0.38) * facing) / norm;
        ctx.beginPath();
        ctx.moveTo(a[0], a[1]);
        for (let i = 1; i < points.length; i++) ctx.lineTo(points[i][0], points[i][1]);
        ctx.closePath();
        ctx.fillStyle = ink;
        ctx.fill();
        ctx.fillStyle = 'rgba(8,25,43,' + Math.max(0, 0.29 - 0.28 * light) + ')';
        ctx.fill();
        ctx.strokeStyle = kind === 'mesh' ? '#caf3ff91' : '#2430511f';
        ctx.lineWidth = 0.65 / size;
        ctx.stroke();
        if (scan !== null) drawSection(ctx, vertices, points, scan, size);
    }
}

// 模型与水平扫描面的交线按面绘制，背面的光线会被前面的实体遮住。
function drawSection(ctx, vertices, points, height, size) {
    let hits = 0;
    for (let i = 0; i < vertices.length; i++) {
        const j = (i + 1) % vertices.length;
        const a = vertices[i][1],
            b = vertices[j][1];
        if (a < height === b < height) continue;
        const t = (height - a) / (b - a);
        const x = points[i][0] + (points[j][0] - points[i][0]) * t;
        const y = points[i][1] + (points[j][1] - points[i][1]) * t;
        if (hits === 0) {
            ctx.beginPath();
            ctx.moveTo(x, y);
        } else ctx.lineTo(x, y);
        hits++;
    }
    if (hits < 2) return;
    ctx.strokeStyle = '#68ffdc75';
    ctx.lineWidth = 5 / size;
    ctx.stroke();
    ctx.strokeStyle = '#dcfff5';
    ctx.lineWidth = 1.4 / size;
    ctx.stroke();
}
