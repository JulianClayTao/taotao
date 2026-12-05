import * as THREE from 'three';

import { arcadeGames } from '../../config/arcadeGames.js';
import { inkTexture } from '../../utils/games/tableArtwork.js';

// 屏面、机身、摇杆均随同一局部坐标转向，侧排机台环绕牌桌。
export function addArcadeCabinets(room, { back, keep, redraw, block, place, theme }) {
    const glass = keep(new THREE.PlaneGeometry(1, 1));
    const finish = new Map();
    const loader = new THREE.TextureLoader();

    function screenSurface(game, marquee) {
        const key = game.id + (marquee ? '-sign' : '-crt');
        if (!finish.has(key)) {
            let map;
            if (marquee) {
                map = inkTexture(512, 88, (ctx) => {
                    const band = ctx.createLinearGradient(0, 0, 512, 60);
                    band.addColorStop(0, '#233955');
                    band.addColorStop(0.55, '#432341');
                    band.addColorStop(1, '#233955');
                    ctx.fillStyle = band;
                    ctx.fillRect(0, 0, 512, 88);
                    for (const edge of [12, 390]) {
                        ctx.fillStyle = game.accent;
                        for (let i = 0; i < 4; i++) {
                            const x = edge + i * 23;
                            ctx.beginPath();
                            ctx.moveTo(x, 68);
                            ctx.lineTo(x + 26, 20);
                            ctx.lineTo(x + 37, 20);
                            ctx.lineTo(x + 11, 68);
                            ctx.fill();
                        }
                    }
                    ctx.textAlign = 'center';
                    ctx.textBaseline = 'middle';
                    ctx.font = '900 58px "KaiTi", serif';
                    ctx.fillStyle = '#fff1c8';
                    ctx.fillText(game.name, 256, 46);
                });
            } else {
                map = loader.load(game.art, redraw);
                map.colorSpace = THREE.SRGBColorSpace;
            }
            keep(map);
            finish.set(
                key,
                keep(new THREE.MeshBasicMaterial({ map, color: marquee ? '#fff1d0' : '#798393' }))
            );
        }
        return finish.get(key);
    }

    function cabinet(x, z, yaw, game, trim) {
        const cos = Math.cos(yaw),
            sin = Math.sin(yaw);
        function part(shape, color, dx, y, dz, w, h, d, glow = false, pitch = 0) {
            place(
                shape,
                color,
                x + dx * cos + dz * sin,
                y,
                z - dx * sin + dz * cos,
                w,
                h,
                d,
                yaw,
                glow,
                pitch
            );
        }
        function display(y, dz, w, h, marquee, pitch = 0) {
            const panel = new THREE.Mesh(glass, screenSurface(game, marquee));
            panel.position.set(x + dz * sin, y, z + dz * cos);
            panel.rotation.order = 'YXZ';
            panel.rotation.set(pitch, yaw, 0);
            panel.scale.set(w, h, 1);
            room.add(panel);
        }

        // 下箱、投币口、外伸的控制台和后仰的显像管分别塑形。
        part('block', '#182139', 0, -0.68, 0, 2.3, 3.6, 1.34);
        part('block', '#313656', 0, 1.35, -0.24, 2.44, 2.67, 1.16);
        for (const dx of [-1.15, 1.15]) {
            part('block', '#9493a2', dx, 0.74, 0.13, 0.13, 3.56, 1.25);
            part('block', trim, dx, 0.84, 0.78, 0.065, 3.28, 0.055, true);
        }
        part('block', '#19182c', 0, 1.37, 0.48, 2.22, 1.76, 0.35, false, -0.13);
        display(1.38, 0.68, 1.91, 1.34, false, -0.13);
        part('block', '#28223c', 0, 2.68, 0.02, 2.55, 0.56, 1.55);
        display(2.69, 0.808, 2.29, 0.4, true);
        part('block', trim, 0, 2.94, 0.8, 2.53, 0.05, 0.09, true);
        part('block', '#82829a', 0, 0.16, 0.67, 2.43, 0.32, 1.08, false, 0.06);
        part('block', trim, 0, 0.1, 1.22, 2.42, 0.07, 0.07, true);
        part('column', '#c6c8d3', -0.57, 0.48, 0.85, 0.085, 0.36, 0.085);
        part('knob', '#fa555e', -0.57, 0.71, 0.85, 0.28, 0.28, 0.28);
        for (const dx of [0.14, 0.44, 0.74]) part('column', trim, dx, 0.37, 0.95, 0.2, 0.09, 0.2);
        part('block', '#090e1f', 0, -1.05, 0.7, 0.6, 0.88, 0.09);
        part('block', '#ffaa66', 0, -0.88, 0.76, 0.24, 0.045, 0.04, true);
    }

    const titles = ['xiangqi', 'junqi', 'kingdoms', 'gomoku', 'chess'].map((id) =>
        arcadeGames.find((game) => game.id === id)
    );
    const trims = ['#ff608d', '#668cfc', theme.accent, '#cc7fee', '#ffad53'];
    for (let i = 0; i < titles.length; i++)
        cabinet((i - 2) * 2.86, back + 1.45, (2 - i) * 0.065, titles[i], trims[i]);
    for (const side of [-1, 1]) {
        cabinet(side * 8.15, back + 3.2, -side * 0.58, titles[side + 2], trims[side + 1]);
        cabinet(
            side * 8.45,
            back + 6.2,
            -side * 1.06,
            titles[2],
            side < 0 ? '#ff608d' : theme.accent
        );
        block('#181a33', side * 10.9, 2, 2, 0.55, 9, 25);
        for (const y of [2.92, 3.24])
            block(side < 0 ? '#e35c96' : '#458dde', side * 10.58, y, 2, 0.08, 0.075, 22, 0, true);
    }
    // 后墙的连续灯槽横跨相邻机台，纵深由侧墙与桌沿之间的空隙显现。
    block('#23203a', 0, 3.38, back + 0.55, 28, 0.34, 0.85);
    block('#6b70f4', 0, 3.44, back + 1, 28, 0.09, 0.06, 0, true);
    block('#f95c92', 0, 3.21, back + 1, 28, 0.04, 0.06, 0, true);
}
