import * as THREE from 'three';

import { profiles } from '../../config/gamePieces.js';
import { crestStart } from '../../utils/games/portraits.js';
import { armyColor } from '../../utils/games/armyArtwork.js';
import { tokenMap } from '../../utils/games/tableArtwork.js';

// 棋子和席位共享所属场景的材质、几何体与图集。卸载由持有缓存的场景负责。
export function createTablePieces({
    id,
    theme,
    accent,
    skillStage,
    sheets,
    shape,
    mat,
    mesh,
    box,
    disc,
    face,
    ink,
    position
}) {
    function western(parent, p) {
        const m = mat(p.side ? '#253449' : '#fff1d2');
        const trim = mat(p.side ? '#9daccc' : '#c69242');
        const profile = profiles[p.type];
        const lathe = shape(
            'piece' + p.type,
            () =>
                new THREE.LatheGeometry(
                    // 车、马等开口较大的顶圈要回到旋转轴，俯视时才能看到完整的顶面。
                    [[0, 0], ...profile, [0, profile.at(-1)[1]]].map(
                        ([x, y]) => new THREE.Vector2(x, y)
                    ),
                    32
                )
        );
        mesh(parent, lathe, m, 0, 0, 0);
        const jewel = shape('chess-gem', () => new THREE.SphereGeometry(1, 14, 10));
        disc(parent, 0, 0.063, 0, profile[0][0] + 0.011, 0.028, trim);
        if (p.type === 'b') {
            disc(parent, 0, 0.484, 0, 0.25, 0.035, trim);
            mesh(parent, jewel, trim, 0, 0.88, 0).scale.setScalar(0.056);
            const groove = box(parent, 0.056, 0.726, 0.152, 0.035, 0.23, 0.035, trim);
            groove.rotation.z = -0.55;
        }
        if (p.type === 'q') {
            for (let j = 0; j < 7; j++) {
                const rad = (j * 2 * Math.PI) / 7;
                mesh(
                    parent,
                    jewel,
                    trim,
                    Math.sin(rad) * 0.231,
                    0.872,
                    Math.cos(rad) * 0.231
                ).scale.setScalar(0.047);
            }
            mesh(parent, jewel, m, 0, 0.94, 0).scale.setScalar(0.083);
        }
        if (p.type === 'k') {
            disc(parent, 0, 0.79, 0, 0.19, 0.043, trim);
            box(parent, 0, 0.98, 0, 0.1, 0.39, 0.11, trim);
            box(parent, 0, 1.04, 0, 0.32, 0.095, 0.11, trim);
        }
        if (p.type === 'r')
            for (let i = 0; i < 6; i++) {
                const a = (i * Math.PI) / 3;
                const turret = box(
                    parent,
                    0.224 * Math.cos(a),
                    0.77,
                    0.224 * Math.sin(a),
                    0.122,
                    0.144,
                    0.165,
                    m
                );
                turret.rotation.y = -a;
            }
        if (p.type === 'n') {
            const horse = shape('knight', () => {
                const s = new THREE.Shape();
                s.moveTo(-0.17, 0.19);
                for (const [x, y] of [
                    [-0.23, 0.45],
                    [-0.1, 0.76],
                    [-0.13, 0.93],
                    [0.04, 0.83],
                    [0.12, 0.86],
                    [0.23, 0.62],
                    [0.34, 0.55],
                    [0.27, 0.44],
                    [0.04, 0.53],
                    [0.13, 0.22]
                ])
                    s.lineTo(x, y);
                s.closePath();
                return new THREE.ExtrudeGeometry(s, {
                    depth: 0.14,
                    bevelEnabled: true,
                    bevelThickness: 0.025,
                    bevelSize: 0.025,
                    bevelSegments: 2,
                    steps: 1
                });
            });
            const n = mesh(parent, horse, m, 0, 0, p.side ? 0.07 : -0.07);
            for (const z of [-0.097, 0.097]) {
                mesh(parent, jewel, trim, p.side ? -0.115 : 0.115, 0.69, z).scale.setScalar(0.035);
            }
            n.rotation.y = p.side ? Math.PI : 0;
        }
    }

    function pieceKey(p) {
        return [
            p.label,
            p.side,
            p.sub,
            p.note,
            p.dead,
            p.shown,
            p.moved,
            p.badge,
            p.candidate,
            p.ally,
            p.portrait,
            p.hidden,
            p.borrowed
        ].join('|');
    }

    function addStone(parent, side, dead = false) {
        const stone = mesh(
            parent,
            shape('pebble', () => new THREE.SphereGeometry(1, 28, 14)),
            mat(dead ? '#a88a71' : ['#182329', '#eee8d3'][side]),
            0,
            0.115,
            0
        );
        stone.scale.set(0.455, 0.15, 0.455);
        return stone;
    }

    function makePiece(p, i, cols) {
        const group = new THREE.Group(),
            [x, z, rise = 0] = position(i);
        group.position.set(x, 0.025 + rise, z);
        if (rise) {
            const stand = id === 'kingdoms' ? 2.25 : 1.38;
            box(group, 0, -rise / 2, 0, stand, rise, 0.92, mat(theme?.raised ?? '#352a49'));
            box(
                group,
                0,
                -0.12,
                0.465,
                stand * 0.82,
                0.05,
                0.015,
                mat(theme?.contact ?? '#e9b77b')
            );
        }
        group.userData.index = i;
        if (id === 'chess') western(group, p);
        else if (id === 'go' || id === 'gomoku') addStone(group, p.side, p.dead);
        else {
            const key = pieceKey(p);
            const crest = id === 'kingdoms' && p.portrait >= crestStart;
            const seat = cols === 12 ? i : i + 5;
            const portraitIndex = crest ? p.portrait - crestStart : (p.portrait ?? seat);
            const m = ink(key, () =>
                tokenMap(
                    p,
                    id,
                    accent,
                    crest ? sheets.crests : sheets.portraits,
                    portraitIndex,
                    theme
                )
            );
            if (id === 'xiangqi') {
                disc(group, 0, 0.09, 0, 0.444, 0.18, mat(p.hidden ? '#493329' : '#95602e'));
                face(group, 0, 0.185, 0, 0.88, 0.88, m, true);
            } else if (id === 'junqi') {
                box(group, 0, 0.13, 0, 0.81, 0.26, 0.72, mat(armyColor(p)));
                face(group, 0, 0.265, 0, 0.81, 0.72, m);
            } else {
                const sx = id === 'kingdoms' ? 2.04 : 1.18;
                const sz = id === 'kingdoms' ? 2.52 : 1.44;
                if (cols === 12 || cols === 8) group.scale.setScalar(0.94);
                box(
                    group,
                    0,
                    0.09,
                    0,
                    sx + 0.22,
                    0.18,
                    0.6,
                    mat(p.active ? accent : (theme?.raised ?? '#654a37'))
                );
                const stand = new THREE.Group();
                group.add(stand);
                stand.position.y = sz * 0.49 + 0.12;
                stand.rotation.x = 1.28;
                stand.rotation.order = 'YXZ';
                stand.rotation.y = -x * 0.065;
                box(stand, 0, 0, 0, sx + 0.065, 0.105, sz + 0.075, mat(theme?.line ?? '#9b7851'));
                face(stand, 0, 0.057, 0, sx, sz, m);
                if (p.ward && skillStage) {
                    const ward = skillStage.ward(p.ward);
                    ward.scale.setScalar(0.27);
                    ward.position.set(sx * 0.55, 0.46, 0.38);
                    group.add(ward);
                }
            }
        }
        group.traverse((part) => {
            if (part.isMesh) part.castShadow = true;
        });
        return group;
    }

    return { makePiece, pieceKey, addStone };
}
