import * as THREE from 'three';

import { buildGameRoom } from './gameRoom.js';
import { createSkillStage } from './skillStage.js';
import { fxStyles, profiles, kingdomSeats } from '../../config/gamePieces.js';
import { addTableCabinet } from '../mahjong/tableCabinet.js';
import { cueMotionMs, skillProgress } from '../../config/kingdomsDeck.js';
import { cabinetSize } from '../../config/mahjongTable.js';
import { frameTable } from '../../utils/games/seatCamera.js';
import { readTableTheme } from '../../utils/mahjong/tableArt.js';
import { boardMap, tokenMap, playingCardMap } from '../../utils/games/tableArtwork.js';
import portraitSheet from '../../assets/arcade/portraits.webp';
import { loadCardPanels, paintKingdomCard } from '../../utils/games/kingdomCardArt.js';
import generalSheet from '../../assets/arcade/standardGenerals.webp';

export function createTableScene(host, game, pick, onSeats, pickCard) {
    const id = game.id,
        social = ['kingdoms', 'werewolf'].includes(id);
    const theme = id === 'kingdoms' ? readTableTheme(host) : null;
    const accent = theme?.accent ?? game.accent;
    const renderer = new THREE.WebGLRenderer({
        alpha: true,
        antialias: true,
        powerPreference: 'low-power'
    });
    const scene = new THREE.Scene(),
        camera = new THREE.PerspectiveCamera(36, 1, 0.08, 220);
    const root = new THREE.Group(),
        pieces = new THREE.Group(),
        marks = new THREE.Group(),
        effects = new THREE.Group();
    const geometry = new Map(),
        materials = new Map(),
        textures = new Map(),
        ray = new THREE.Raycaster(),
        pointer = new THREE.Vector2();
    let w = 0,
        h = 0,
        boardPlane,
        snapshot,
        targets = [],
        selected,
        frame = 0,
        began = 0,
        lastSerial,
        motion,
        lastPick = [],
        disposed = false;
    const furnishings = new Set(),
        handGroup = new THREE.Group(),
        handMaterials = new Map();
    const keep = (item) => {
        furnishings.add(item);
        return item;
    };
    let yaw = 0,
        pitchOffset = 0,
        drag = null,
        hand = [],
        cardPick = [],
        handKey = '';
    const pieceHeight = { kingdoms: 2.42, werewolf: 1.95 }[id] ?? 1;
    const elevation = {
        kingdoms: 24,
        werewolf: 26,
        chess: 31,
        junqi: 33,
        xiangqi: 34,
        go: 34,
        gomoku: 34
    }[id];
    renderer.setClearColor(theme?.base ?? '#24232a', 1);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    root.add(handGroup);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.8));
    host.appendChild(renderer.domElement);
    scene.add(root);
    root.add(pieces, marks, effects);
    const skyLight = new THREE.HemisphereLight(0xfff6e6, 0x92a4b6, 1.65);
    scene.add(skyLight);
    const sun = new THREE.DirectionalLight(theme ? 0xe7f5ff : 0xffe6b7, 2);
    sun.position.set(-6, 13, 8);
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    Object.assign(sun.shadow.camera, {
        left: -13,
        right: 13,
        top: 13,
        bottom: -13,
        near: 0.3,
        far: 45
    });
    sun.shadow.camera.updateProjectionMatrix();
    sun.shadow.normalBias = 0.012;
    sun.shadow.intensity = 0.62;
    scene.add(sun);
    const rimLight = new THREE.DirectionalLight(id === 'kingdoms' ? 0xf2a0d3 : 0xadc6e8, 0.85);
    rimLight.position.set(4, 4, -8);
    scene.add(rimLight);

    function cached(map, key, make) {
        if (!map.has(key)) map.set(key, make());
        return map.get(key);
    }

    function shape(key, make) {
        return cached(geometry, key, make);
    }

    function mat(color) {
        return cached(
            materials,
            color,
            () => new THREE.MeshStandardMaterial({ color, roughness: 0.48, metalness: 0.12 })
        );
    }

    function ink(key, make) {
        return cached(materials, key, () => {
            const map = make();
            textures.set(key, map);
            if (key === 'board')
                return new THREE.MeshStandardMaterial({ map, roughness: 0.95, metalness: 0 });
            return new THREE.MeshBasicMaterial({ map });
        });
    }

    function mesh(parent, g, m, x, y, z) {
        const obj = new THREE.Mesh(g, m);
        obj.position.set(x, y, z);
        parent.add(obj);
        return obj;
    }

    function box(parent, x, y, z, sx, sy, sz, m) {
        const obj = mesh(
            parent,
            shape('cube', () => new THREE.BoxGeometry()),
            m,
            x,
            y,
            z
        );
        obj.scale.set(sx, sy, sz);
        return obj;
    }

    function disc(parent, x, y, z, r, depth, m) {
        const obj = mesh(
            parent,
            shape('disc', () => new THREE.CylinderGeometry(1, 1, 1, 48)),
            m,
            x,
            y,
            z
        );
        obj.scale.set(r, depth, r);
        return obj;
    }

    function face(parent, x, y, z, sx, sz, m, circle = false) {
        const g = circle
            ? shape('circle', () => new THREE.CircleGeometry(0.5, 48))
            : shape('face', () => new THREE.PlaneGeometry());
        const obj = mesh(parent, g, m, x, y, z);
        obj.rotation.x = -Math.PI / 2;
        obj.scale.set(sx, sz, 1);
        return obj;
    }

    function position(i) {
        if (id === 'junqi') return [5.5 - Math.floor(i / 5), (i % 5) - 2];
        if (!social) return [(i % w) - (w - 1) / 2, Math.floor(i / w) - (h - 1) / 2];
        if (id === 'kingdoms') return kingdomSeats[i];
        const angle = (2 * Math.PI * i) / snapshot.cols;
        return [Math.sin(angle) * w * 0.37, Math.cos(angle) * h * 0.34];
    }

    function resize() {
        if (!w || disposed) return;
        const width = Math.max(1, host.clientWidth),
            height = Math.max(1, host.clientHeight),
            aspect = width / height;
        renderer.setSize(width, height, false);
        frameTable(camera, w + 1.05, h + 0.95, aspect, elevation + pitchOffset, yaw, pieceHeight);
        if (id === 'kingdoms' && onSeats) {
            camera.updateMatrixWorld();
            onSeats(
                snapshot.board.map((_, i) => {
                    const [x, z, rise] = position(i);
                    const point = new THREE.Vector3(x, 1.32 + rise, z).project(camera);
                    return { x: 50 * (1 + point.x), y: 50 * (1 - point.y) };
                })
            );
        }
        draw();
    }

    function base() {
        const span = Math.max(w, h);
        buildGameRoom(scene, game, span, keep, draw, theme);
        const baseHeight = (2.47 * span) / 11 - 0.63;
        const baseY = -0.63 - baseHeight / 2;
        if (id === 'werewolf') {
            const rim = disc(root, 0, -0.15, 0, 1, 0.35, mat('#59485f'));
            rim.scale.set(w / 2 + 0.18, 0.35, h / 2 + 0.18);
            boardPlane = face(
                root,
                0,
                0.03,
                0,
                w,
                h,
                ink('board', () => boardMap(id, w, h, game.accent)),
                true
            );
            boardPlane.receiveShadow = true;
            const apron = disc(root, 0, -0.65, 0, 1, 1, mat('#352b39'));
            apron.scale.set(w / 2, 0.85, h / 2);
            const support = disc(root, 0, baseY, 0, 1, baseHeight, mat('#352b39'));
            support.scale.set(w * 0.43, baseHeight, h * 0.43);
            resize();
            return;
        }
        const cabinet = new THREE.Group();
        cabinet.scale.set((w + 1.05) / cabinetSize.width, 0.87, (h + 0.95) / cabinetSize.length);
        root.add(cabinet);
        addTableCabinet(
            cabinet,
            theme ?? {
                raised: '#342c2d',
                line: '#594137',
                accent: game.accent,
                contact: '#c39a66'
            },
            keep,
            { dial: false, floorShadow: false }
        );
        box(root, 0, baseY, 0, w - 0.65, baseHeight, h - 0.55, mat(theme?.base ?? '#352e2d'));
        boardPlane = face(
            root,
            0,
            0.005,
            0,
            id === 'junqi' ? h : w,
            id === 'junqi' ? w : h,
            ink('board', () =>
                boardMap(id, id === 'junqi' ? h : w, id === 'junqi' ? w : h, accent, theme)
            )
        );
        boardPlane.receiveShadow = true;
        if (id === 'junqi') boardPlane.rotateZ(-Math.PI / 2);
        resize();
    }

    function western(parent, p) {
        const m = mat(p.side ? '#39413d' : '#f0d5a4');
        const lathe = shape(
            'piece' + p.type,
            () =>
                new THREE.LatheGeometry(
                    profiles[p.type].map(([x, y]) => new THREE.Vector2(x, y)),
                    32
                )
        );
        mesh(parent, lathe, m, 0, 0, 0);
        if (p.type === 'k') {
            box(parent, 0, 0.91, 0, 0.09, 0.32, 0.09, m);
            box(parent, 0, 0.96, 0, 0.27, 0.08, 0.09, m);
        }
        if (p.type === 'r')
            for (let i = 0; i < 6; i++) {
                const a = (i * Math.PI) / 3;
                box(parent, 0.23 * Math.cos(a), 0.78, 0.23 * Math.sin(a), 0.11, 0.15, 0.11, m);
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
            const n = mesh(parent, horse, m, 0, 0, -0.07);
            n.rotation.y = p.side ? Math.PI : 0;
        }
    }

    function addPiece(p, i) {
        const group = new THREE.Group(),
            [x, z, rise = 0] = position(i);
        group.position.set(x, 0.025 + rise, z);
        if (rise) {
            box(group, 0, -rise / 2, 0, 2.25, rise, 0.92, mat(theme.raised));
            box(group, 0, -0.12, 0.465, 1.83, 0.05, 0.015, mat(theme.contact));
        }
        group.userData.index = i;
        pieces.add(group);
        if (id === 'chess') western(group, p);
        else if (id === 'go' || id === 'gomoku') {
            const pebble = mesh(
                group,
                shape('pebble', () => new THREE.SphereGeometry(1, 28, 14)),
                mat(p.dead ? '#a88a71' : ['#182329', '#eee8d3'][p.side]),
                0,
                0.115,
                0
            );
            pebble.scale.set(0.455, 0.15, 0.455);
        } else {
            const key = [p.label, p.side, p.sub, p.note, p.dead].join('|');
            const portraitIndex = p.portrait ?? 5 + i;
            const m = ink(key, () => tokenMap(p, id, accent, portraits, portraitIndex, theme));
            if (id === 'xiangqi') {
                disc(group, 0, 0.09, 0, 0.444, 0.18, mat('#95602e'));
                face(group, 0, 0.185, 0, 0.88, 0.88, m, true);
            } else if (id === 'junqi') {
                box(
                    group,
                    0,
                    0.13,
                    0,
                    0.81,
                    0.26,
                    0.72,
                    mat(p.hidden ? '#323e37' : ['#874939', '#304d60'][p.side])
                );
                face(group, 0, 0.265, 0, 0.81, 0.72, m);
            } else {
                const sx = id === 'kingdoms' ? 2.04 : 1.18,
                    sz = id === 'kingdoms' ? 2.52 : 1.44;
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
        lastPick.push(group);
    }

    function ring(parent, x, z, r, color, y = 0.04) {
        const obj = mesh(
            parent,
            shape('ring', () => new THREE.RingGeometry(0.88, 1, 48)),
            mat(color),
            x,
            y,
            z
        );
        obj.rotation.x = -Math.PI / 2;
        obj.scale.setScalar(r);
        return obj;
    }

    function mark() {
        marks.clear();
        if (!snapshot) return;
        if (!social && Number.isInteger(snapshot.event?.at)) {
            const i = snapshot.event.at,
                [x, z] = position(i);
            if (id === 'go' || id === 'gomoku') {
                const color = snapshot.board[i]?.side === 1 ? '#39342f' : '#ece7d2';
                ring(marks, x, z, 0.14, color, 0.291);
            } else ring(marks, x, z, 0.49, accent, 0.03);
        }
        for (const t of new Set(targets)) {
            const [x, z, rise = 0] = position(t);
            ring(marks, x, z, social ? 0.91 : 0.28, accent, social ? rise + 0.28 : 0.3);
        }
        if (Number.isInteger(selected)) {
            const [x, z, rise = 0] = position(selected);
            ring(marks, x, z, 0.5, '#fff1a1', rise + 0.31);
        }
        if (snapshot.line?.length) {
            const [a, b] = [snapshot.line[0], snapshot.line.at(-1)].map(position);
            const beam = box(
                marks,
                (a[0] + b[0]) / 2,
                0.32,
                (a[1] + b[1]) / 2,
                0.075,
                0.06,
                Math.hypot(b[0] - a[0], b[1] - a[1]) + 0.65,
                mat(accent)
            );
            beam.rotation.y = Math.atan2(b[0] - a[0], b[1] - a[1]);
        }
    }

    function burst(e) {
        effects.clear();
        motion = null;
        cancelAnimationFrame(frame);
        if (!e?.effect || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
        const [x, z] = Number.isInteger(e.at) ? position(e.at) : [0, 0],
            [count, , kind] = fxStyles[id];
        const token = lastPick.find((obj) => obj.userData.index === e.at);
        if (token) {
            const to = token.position.clone(),
                from = to.clone();
            if (Number.isInteger(e.from)) {
                const [x0, z0] = position(e.from);
                from.x = x0;
                from.z = z0;
            }
            if (id === 'go' || id === 'gomoku') from.y += 0.85;
            token.position.copy(from);
            motion = {
                token,
                from,
                to,
                flip: id === 'junqi' && e.effect === '侦察',
                jump: id === 'chess' && snapshot.board[e.at]?.type === 'n'
            };
        }
        effects.position.set(x, 0.36, z);
        for (let n = 0; n < count; n++) {
            if (kind === 'moon') {
                const arc = mesh(
                    effects,
                    shape(
                        'crescent',
                        () => new THREE.RingGeometry(0.8, 1, 36, 1, 0.22, Math.PI * 1.45)
                    ),
                    mat(snapshot.night ? '#cab2ff' : '#ffcb8a'),
                    0,
                    n * 0.02,
                    0
                );
                arc.rotation.x = -Math.PI / 2;
                arc.rotation.z = n * 2;
                arc.scale.setScalar(0.3 + n * 0.14);
            } else if (kind === 'pulse') {
                const halo = mesh(
                    effects,
                    shape('circuit', () => new THREE.RingGeometry(0.84, 1, 4)),
                    mat(accent),
                    0,
                    0.025 * n,
                    0
                );
                halo.rotation.x = -Math.PI / 2;
                halo.rotation.z = (n * Math.PI) / 4;
                halo.scale.setScalar(0.38 + n * 0.18);
            } else if (kind === 'ripple') {
                const r = ring(effects, 0, 0, 0.3 + n * 0.16, accent, n * 0.012);
                r.scale.y *= 0.92;
            } else {
                const angle = (n * Math.PI * 2) / count;
                const obj = box(
                    effects,
                    Math.cos(angle) * 0.43,
                    0.05,
                    Math.sin(angle) * 0.43,
                    kind === 'seal' ? 0.76 : 0.085,
                    0.09,
                    kind === 'slash' ? 1.65 : 0.46,
                    mat(accent)
                );
                obj.rotation.y = kind === 'slash' ? 0.8 + angle : angle;
                if (kind === 'crown') obj.rotation.z = 0.3;
            }
        }
        began = performance.now();
        cancelAnimationFrame(frame);
        frame = requestAnimationFrame(animate);
    }

    function draw() {
        if (!disposed) renderer.render(scene, camera);
    }

    function animate(now) {
        const t = Math.min(1, (now - began) / 600);
        if (motion) {
            const { token, from, to, flip, jump } = motion;
            const progress = 1 - (1 - t) ** 3;
            token.position.lerpVectors(from, to, progress);
            if (jump) token.position.y += Math.sin(Math.PI * progress) * 0.75;
            if (flip) {
                token.rotation.z = Math.PI * (1 - progress);
                token.position.y += Math.sin(Math.PI * progress) * 0.43;
            }
        }
        effects.scale.setScalar(0.32 + t * fxStyles[id][1]);
        effects.position.y = 0.32 + Math.sin(t * Math.PI) * 0.25;
        if (t === 1) effects.clear();
        draw();
        if (t < 1) frame = requestAnimationFrame(animate);
    }

    const flying = new THREE.Group();
    root.add(flying);
    const skillStage = id === 'kingdoms' ? createSkillStage(root) : null;

    function showCue(cue) {
        if (id !== 'kingdoms') return;
        cancelAnimationFrame(frame);
        flying.clear();
        skillStage.clear();
        if (cue?.kind === 'skill' && snapshot) {
            const [x, z, rise] = position(cue.seat);
            const [tx, tz, targetRise] = position(cue.target ?? cue.seat);
            const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
            skillStage.start(
                cue.name,
                new THREE.Vector3(x, rise + 1.25, z + 0.58),
                new THREE.Vector3(tx, targetRise + 1.25, tz + 0.58)
            );
            const start = performance.now();
            function perform(now) {
                const t = reduced ? 0.56 : skillProgress(now - start);
                // 无定向轨迹的技能继续沿用桌心演出。
                const lift = THREE.MathUtils.smootherstep(t, 0, 0.42);
                const offset = 1 - lift * 0.82;
                skillStage.sample(
                    t,
                    x * offset,
                    1.32 + rise * (1 - lift) + lift * 0.63,
                    z * offset
                );
                draw();
                if (!reduced && t < 1) frame = requestAnimationFrame(perform);
            }
            perform(start);
            return;
        }
        if (!cue || cue.kind !== 'card' || !snapshot) {
            draw();
            return;
        }
        const [sx, sz, startRise] = position(cue.seat);
        const [tx, tz, endRise] = cue.target === cue.seat ? [0, 0, 0] : position(cue.target);
        const edge = box(flying, 0, 0, 0, 0.91, 0.052, 1.3, mat(theme.contact));
        edge.castShadow = true;
        face(flying, 0, 0.03, 0, 0.89, 1.28, cardMaterial(cue));
        const start = performance.now(),
            reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
        function travel(now) {
            const elapsed = now - start;
            if (elapsed >= cueMotionMs.card) {
                flying.clear();
                draw();
                return;
            }
            frame = requestAnimationFrame(travel);
            if (reduced && now !== start) return;
            const t = reduced ? 1 : elapsed / cueMotionMs.card;
            flying.position.set(
                sx + (tx - sx) * t,
                THREE.MathUtils.lerp(1.33 + startRise, 0.75 + endRise, t) +
                    Math.sin(t * Math.PI) * 1.22,
                sz + (tz - sz) * t
            );
            flying.rotation.set(1.05 - 0.62 * t, 0.42 * Math.sin(t * Math.PI), -0.18 + 0.26 * t);
            draw();
        }
        travel(start);
    }

    function cardMaterial(card) {
        const key = card.name + card.suit + (card.rank ?? '');
        if (!handMaterials.has(key)) {
            const map = keep(playingCardMap(card, theme, panels));
            map.userData.face = card;
            handMaterials.set(key, keep(new THREE.MeshBasicMaterial({ map })));
        }
        return handMaterials.get(key);
    }

    function updateHand(cards, legal) {
        const key = JSON.stringify([cards, legal, selected]);
        if (key === handKey) return;
        handKey = key;
        handGroup.clear();
        cardPick = [];
        const shown = cards.length;
        const step = Math.min(1.17, 5.45 / Math.max(1, shown - 1));
        cards.forEach((card, i) => {
            const enabled = legal.includes(card.source),
                chosen = selected === card.source;
            const holder = new THREE.Group();
            const offset = (i - (shown - 1) / 2) * step;
            holder.position.set(
                1.95 + offset,
                0.96 + (chosen ? 0.28 : 0),
                2.72 - offset * offset * 0.038 + (i / shown) * 0.15
            );
            holder.rotation.order = 'YXZ';
            holder.rotation.y = -offset * 0.09;
            holder.rotation.x = 1.2;
            holder.scale.setScalar(1.34);
            handGroup.add(holder);
            const edge = box(holder, 0, 0, 0, 0.94, 0.055, 1.34, mat(chosen ? accent : theme.line));
            edge.castShadow = true;
            face(holder, 0, 0.03, 0, 0.91, 1.3, cardMaterial(card));
            holder.userData.card = card.source;
            holder.userData.enabled = enabled;
            cardPick.push(holder);
        });
    }

    function update(data, legal, source, playable = []) {
        targets = legal;
        selected = source;
        if (data && data !== snapshot) {
            snapshot = data;
            if (id === 'werewolf') {
                skyLight.color.set(data.night ? '#b2a5ed' : '#ffe1be');
                sun.color.set(data.night ? '#b6bbfd' : '#ffe0af');
                sun.intensity = data.night ? 1.12 : 2.05;
            }
            if (!w) {
                w = social ? 11 : data.cols;
                h = social ? 7 : data.rows;
                if (id === 'junqi') [w, h] = [h, w];
                base();
            }
            pieces.clear();
            lastPick = [];
            data.board.forEach((p, i) => {
                if (p) addPiece(p, i);
            });
            // 席位文字会随体力和手牌变化，及时释放已经离场的文字纹理。
            const keys = new Set(
                data.board
                    .filter(Boolean)
                    .map((p) => [p.label, p.side, p.sub, p.note, p.dead].join('|'))
            );
            for (const [key, map] of textures)
                if (key !== 'board' && !keys.has(key)) {
                    map.dispose();
                    materials.get(key)?.dispose();
                    materials.delete(key);
                    textures.delete(key);
                }
            if (data.event?.serial !== lastSerial) {
                lastSerial = data.event?.serial;
                if (id !== 'kingdoms') burst(data.event);
            }
        }
        if (id === 'kingdoms' && data) {
            hand = playable;
            updateHand(data.hand ?? [], hand);
        }
        mark();
        draw();
    }

    function pointerUp(event) {
        if (!boardPlane) return;
        const b = renderer.domElement.getBoundingClientRect();
        pointer.set(
            ((event.clientX - b.left) / b.width) * 2 - 1,
            1 - ((event.clientY - b.top) / b.height) * 2
        );
        ray.setFromCamera(pointer, camera);
        const hit = ray.intersectObjects([...lastPick, ...cardPick], true)[0];
        if (hit) {
            let obj = hit.object;
            while (obj && obj.userData.index === undefined && obj.userData.card === undefined)
                obj = obj.parent;
            if (obj?.userData.card) {
                if (obj.userData.enabled) pickCard?.(obj.userData.card);
                return;
            }
            if (obj) {
                pick(obj.userData.index);
                return;
            }
        }
        const boardHit = ray.intersectObject(boardPlane)[0];
        if (boardHit && !social) {
            const { x, y } = boardHit.uv;
            const cols = snapshot.cols,
                rows = snapshot.rows;
            pick(
                Math.min(rows - 1, Math.floor((1 - y) * rows)) * cols +
                    Math.min(cols - 1, Math.floor(x * cols))
            );
        }
    }
    const canvas = renderer.domElement;
    function pointerDown(e) {
        if (!e.isPrimary || e.button !== 0) return;
        drag = {
            id: e.pointerId,
            x: e.clientX,
            y: e.clientY,
            yaw,
            pitch: pitchOffset,
            moved: false
        };
        canvas.setPointerCapture(e.pointerId);
    }

    function pointerMove(e) {
        if (!drag || drag.id !== e.pointerId || !w) return;
        const dx = e.clientX - drag.x,
            dy = e.clientY - drag.y;
        if (!drag.moved && Math.hypot(dx, dy) < 6) return;
        drag.moved = true;
        const yawLimit = id === 'kingdoms' ? 0.22 : 0.37;
        yaw = THREE.MathUtils.clamp(drag.yaw - dx * 0.003, -yawLimit, yawLimit);
        pitchOffset = THREE.MathUtils.clamp(drag.pitch + dy * 0.09, -5, 11);
        resize();
    }

    function pointerEnd(e) {
        if (drag?.id !== e.pointerId) return;
        const moved = drag.moved;
        drag = null;
        if (!moved && e.type === 'pointerup') pointerUp(e);
    }

    canvas.addEventListener('pointerdown', pointerDown);
    canvas.addEventListener('pointermove', pointerMove);
    canvas.addEventListener('pointercancel', pointerEnd);
    canvas.addEventListener('pointerup', pointerEnd);
    const observer = new ResizeObserver(resize);
    observer.observe(host);
    let portraits, panels;
    if (id === 'kingdoms') {
        loadCardPanels().then((image) => {
            if (!image || disposed) return;
            panels = image;
            for (const { map } of handMaterials.values()) {
                paintKingdomCard(map.image.getContext('2d'), map.userData.face, theme, panels);
                map.needsUpdate = true;
            }
            draw();
        });
    }
    if (social) {
        const sheet = new Image();
        sheet.onload = () => {
            if (disposed) return;
            portraits = sheet;
            if (!snapshot) return;
            for (const [key, map] of textures) {
                if (key === 'board') continue;
                map.dispose();
                materials.get(key).dispose();
                materials.delete(key);
                textures.delete(key);
            }
            const previous = snapshot;
            snapshot = null;
            update(previous, targets, selected, hand);
        };
        sheet.src = id === 'kingdoms' ? generalSheet : portraitSheet;
    }

    function dispose() {
        disposed = true;
        observer.disconnect();
        cancelAnimationFrame(frame);
        canvas.removeEventListener('pointerup', pointerEnd);
        canvas.removeEventListener('pointercancel', pointerEnd);
        canvas.removeEventListener('pointermove', pointerMove);
        canvas.removeEventListener('pointerdown', pointerDown);
        for (const item of furnishings) item.dispose();
        skillStage?.dispose();
        sun.shadow.dispose();
        for (const cache of [geometry, materials, textures])
            for (const item of cache.values()) item.dispose();
        renderer.dispose();
        renderer.forceContextLoss();
        renderer.domElement.remove();
    }
    return {
        update,
        dispose,
        showCue,
        resetView() {
            yaw = 0;
            pitchOffset = 0;
            resize();
        }
    };
}
