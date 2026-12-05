import * as THREE from 'three';

import { addArcadeCabinets } from './arcadeCabinets.js';
import { inkTexture } from '../../utils/games/tableArtwork.js';

// 房间按桌子的尺度布置。重复的梁柱、格栅和灯具用实例绘制，移动镜头时能看到完整侧面。
export function buildGameRoom(scene, game, span, keep, redraw, theme) {
    const room = new THREE.Group();
    room.scale.setScalar(span / 11);
    scene.add(room);
    const arcade = game.id === 'kingdoms';
    const eastern = ['kingdoms', 'xiangqi', 'go'].includes(game.id);
    const consoleRoom = ['junqi', 'gomoku'].includes(game.id);
    const stone = game.id === 'chess';
    const timber = theme?.raised ?? (eastern ? '#563028' : '#38313a');
    const wall = stone ? '#55565d' : consoleRoom ? '#23303a' : '#493b37';
    const lamp = game.id === 'werewolf' ? '#c0acff' : consoleRoom ? game.accent : '#ffd699';
    const geometries = {
        block: keep(new THREE.BoxGeometry()),
        column: keep(new THREE.CylinderGeometry(0.5, 0.5, 1, 16)),
        arch: keep(new THREE.TorusGeometry(1, 0.1, 10, 48))
    };
    if (arcade) geometries.knob = keep(new THREE.SphereGeometry(0.5, 12, 8));
    const batches = new Map(),
        transform = new THREE.Object3D();
    function place(shape, color, x, y, z, w, h, d, rotation = 0, glow = false, pitch = 0) {
        const key = [shape, color, glow].join('|');
        if (!batches.has(key)) batches.set(key, { shape, color, glow, matrices: [] });
        transform.position.set(x, y, z);
        transform.scale.set(w, h, d);
        transform.rotation.set(pitch, rotation, 0, 'YXZ');
        transform.updateMatrix();
        batches.get(key).matrices.push(transform.matrix.clone());
    }
    const block = (...args) => place('block', ...args);
    block(theme?.base ?? '#393530', 0, -2.57, 3, 66, 0.18, 65);
    for (let n = -12; n <= 12; n++) {
        block(theme?.line ?? '#66584b', n * 2, -2.465, 2, 0.018, 0.015, 46);
        block(theme?.line ?? '#66584b', 0, -2.465, n * 2, 55, 0.015, 0.018);
    }
    const back = -8.2;
    block(theme?.panel ?? wall, 0, 3, back, 32, 11, 0.5);
    if (arcade) {
        addArcadeCabinets(room, { back, keep, redraw, block, place, theme });
    } else {
        for (const side of [-1, 1]) {
            block(theme?.panel ?? wall, side * 11.4, 3, 4, 0.5, 11, 25);
            for (const z of [-6, -2, 2, 6, 10]) {
                block(timber, side * 10.9, 1.8, z, 0.55, 8.4, 0.55);
                block('#705346', side * 10.9, 4.9, z, 1.05, 0.32, 0.85);
            }
        }
        block(timber, 0, 5.3, back + 0.5, 27, 0.47, 0.78);
        block(timber, 0, -0.65, back + 0.4, 26, 0.3, 0.65);
        for (const x of [-9, -6, -3, 3, 6, 9]) {
            place('column', stone ? '#a09c91' : timber, x, 1.48, back + 0.64, 0.54, 7.8, 0.54);
            block('#947657', x, -1.8, back + 0.64, 0.92, 0.6, 0.92);
            block('#886c52', x, 4.65, back + 0.64, 1.05, 0.5, 1.05);
            if (eastern || game.id === 'werewolf') {
                block('#634735', x, 3.72, back + 1, 0.13, 0.9, 0.13);
                place(
                    'column',
                    theme?.accent ?? lamp,
                    x,
                    2.94,
                    back + 1,
                    0.65,
                    0.85,
                    0.65,
                    0,
                    true
                );
                for (const y of [2.47, 2.69, 3.17, 3.4])
                    place('column', timber, x, y, back + 1, 0.69, 0.065, 0.69);
            }
        }
        for (const x of [-7.5, -4.5, 4.5, 7.5]) {
            block('#191f25', x, 1.1, back + 0.28, 2.45, 4.6, 0.22);
            if (consoleRoom) {
                block('#151a24', x, 0.05, back + 1.3, 1.85, 3.95, 1.05);
                block(lamp, x, 0.75, back + 1.855, 1.45, 1.06, 0.06, 0, true);
                block('#55666a', x, -0.1, back + 2.02, 1.8, 0.24, 0.83);
                for (const dx of [-0.41, 0.22, 0.48])
                    place(
                        'column',
                        theme?.accent ?? lamp,
                        x + dx,
                        0.08,
                        back + 2.12,
                        0.17,
                        0.18,
                        0.17
                    );
            } else {
                block(
                    theme?.line ?? (stone ? '#82949c' : '#ac8664'),
                    x,
                    1.35,
                    back + 0.42,
                    2.12,
                    3.04,
                    0.08
                );
                for (const dx of [-0.73, 0, 0.73])
                    block(timber, x + dx, 1.35, back + 0.51, 0.088, 3.15, 0.12);
                for (const y of [0.12, 0.68, 1.35, 2.02, 2.6])
                    block(timber, x, y, back + 0.53, 2.23, 0.072, 0.12);
            }
        }
        // 画芯嵌在有进深的框体内，前方的门柱、屏风、吊灯仍各自拥有独立位置。
        block('#261e21', 0, 1.75, back + 0.47, 5.65, 4.72, 0.32);
        const map = keep(new THREE.TextureLoader().load(game.backdrop || game.art, redraw));
        map.colorSpace = THREE.SRGBColorSpace;
        const mural = new THREE.Mesh(
            keep(new THREE.PlaneGeometry(5.18, 4.22)),
            keep(new THREE.MeshStandardMaterial({ map, roughness: 1 }))
        );
        mural.position.set(0, 1.75, back + 0.65);
        room.add(mural);
        for (const x of [-2.69, 2.69])
            block(theme?.contact ?? '#a18156', x, 1.75, back + 0.76, 0.13, 4.64, 0.21);
        for (const y of [-0.51, 4.01])
            block(theme?.contact ?? '#a18156', 0, y, back + 0.76, 5.5, 0.13, 0.21);
        if (stone) place('arch', '#a89d88', 0, 2.0, back + 0.86, 2.15, 2.15, 0.9);
        for (const z of [-6, -3]) block(timber, 0, 7.35, z, 23, 0.36, 0.35);
    }
    const grain = theme
        ? null
        : keep(
              inkTexture(256, 256, (ctx) => {
                  ctx.fillStyle = '#e9dcc6';
                  ctx.fillRect(0, 0, 256, 256);
                  for (let row = 0; row < 256; row += 2) {
                      ctx.beginPath();
                      for (let x = 0; x <= 256; x += 4) {
                          const y =
                              row +
                              Math.sin(x * 0.041 + row * 0.075) * 1.3 +
                              Math.sin(x * 0.014 - row * 0.15) * 1.9;
                          if (!x) ctx.moveTo(x, y);
                          else ctx.lineTo(x, y);
                      }
                      ctx.strokeStyle = row % 12 === 0 ? '#a68b67' : '#d1bfa4';
                      ctx.lineWidth = 0.8;
                      ctx.stroke();
                  }
              })
          );
    for (const { shape, color, glow, matrices } of batches.values()) {
        const material = keep(
            new THREE.MeshStandardMaterial({
                color,
                roughness: 0.78,
                map:
                    !glow &&
                    !consoleRoom &&
                    (color === timber || color === '#393530' || color === '#a18156')
                        ? grain
                        : null,
                emissive: glow ? color : 0,
                emissiveIntensity: glow ? 0.65 : 0
            })
        );
        const mesh = keep(new THREE.InstancedMesh(geometries[shape], material, matrices.length));
        matrices.forEach((matrix, i) => mesh.setMatrixAt(i, matrix));
        mesh.castShadow = shape === 'column';
        mesh.receiveShadow = true;
        room.add(mesh);
    }
}
