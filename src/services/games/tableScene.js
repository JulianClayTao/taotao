import * as THREE from 'three';

import { buildGameRoom } from './gameRoom.js';
import { createSkillStage } from './skillStage.js';
import { createMoveEffects } from './moveEffects.js';
import { createTablePieces } from './tablePieces.js';
import { railColors, kingdomSeats, villageSeats } from '../../config/gamePieces.js';
import { addTableCabinet } from '../mahjong/tableCabinet.js';
import { cueMotionMs, skillProgress } from '../../config/kingdomsDeck.js';
import { cabinetSize } from '../../config/mahjongTable.js';
import { moonSheet, crestSheet, crestStart } from '../../utils/games/portraits.js';
import { fieldMarks } from '../../utils/games/fieldMarks.js';
import { labelAt, frameTable, villageLabels } from '../../utils/games/seatCamera.js';
import { readTableTheme } from '../../utils/mahjong/tableArt.js';
import { boardMap, playingCardMap } from '../../utils/games/tableArtwork.js';
import portraitSheet from '../../assets/arcade/portraits.webp';
import { loadCardPanels, paintKingdomCard } from '../../utils/games/kingdomCardArt.js';
import { boardHit } from '../../utils/games/boardCoordinates.js';
import generalSheet from '../../assets/arcade/standardGenerals.webp';

export function createTableScene(host, game, pick, onSeats, pickCard, onGuide, onHold) {
    const { id, social } = game;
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
        marks = new THREE.Group();
    const geometry = new Map(),
        materials = new Map(),
        textures = new Map(),
        ray = new THREE.Raycaster(),
        pointer = new THREE.Vector2();
    let widthWithRim = 0,
        heightWithRim = 0;
    let w = 0,
        h = 0,
        boardPlane,
        snapshot,
        targets = [],
        selected,
        suggestion,
        fast = false,
        frame = 0,
        lastSerial,
        inspection,
        lastPick = [],
        labels = [],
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
        crop = null,
        drag = null,
        holdTimer,
        hand = [],
        cardPick = [],
        handKey = '';
    const pieceHeight = { kingdoms: 2.42, werewolf: 2.6 }[id] ?? 1;
    const elevation = {
        kingdoms: 24,
        werewolf: 26,
        chess: 55,
        junqi: 40,
        xiangqi: 42,
        go: 42,
        gomoku: 50
    }[id];
    renderer.setClearColor(0, 0);
    const room = new THREE.Group();
    scene.add(room);
    room.visible = false;
    let furnished = false;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    root.add(handGroup);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.8));
    host.appendChild(renderer.domElement);
    scene.add(root);
    root.add(pieces, marks);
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
        if (snapshot.rotated) return [5.5 - Math.floor(i / 5), (i % 5) - 2];
        if (!social) return [(i % w) - (w - 1) / 2, Math.floor(i / w) - (h - 1) / 2];
        if (id === 'kingdoms') return kingdomSeats[snapshot.cols][i];
        return villageSeats[snapshot.cols][i];
    }

    // 用相机的实际投影定位提示，拖动视角、旋转军棋盘和缩放后仍对齐。
    function guidePoint(value) {
        if (typeof value === 'string') {
            const holder = cardPick.find((item) => item.userData.card === value);
            if (!holder) return;
            return { point: holder.position.clone(), radius: 0.62 };
        }
        if (!Number.isInteger(value)) return;
        const [x, z, rise = 0] = position(value);
        let y = 0.07;
        if (snapshot.board[value]) y = id === 'chess' ? 0.16 : 0.22;
        if (social) y = id === 'kingdoms' ? 1.32 : 0.86;
        const radius = { kingdoms: 1.1, werewolf: 0.72, chess: 0.37 }[id] ?? 0.46;
        return { point: new THREE.Vector3(x, rise + y, z), radius };
    }

    function projectGuide() {
        if (!onGuide) return;
        if (!suggestion) return onGuide(null);
        camera.updateMatrixWorld();
        const width = host.clientWidth;
        const height = host.clientHeight;
        const project = (value) => {
            const location = guidePoint(value);
            if (!location) return null;
            const { point, radius } = location;
            const edge = new THREE.Vector3(radius, 0, 0).applyQuaternion(camera.quaternion);
            const right = edge.add(point).project(camera).x;
            point.project(camera);
            return {
                x: ((1 + point.x) * width) / 2,
                y: ((1 - point.y) * height) / 2,
                r: Math.max(8, ((right - point.x) * width) / 2)
            };
        };
        onGuide({
            source: project(suggestion.source),
            target: project(suggestion.target),
            follow: project(suggestion.follow),
            danger: suggestion.danger?.map(project),
            chain: suggestion.chain?.map(project),
            route: suggestion.route?.map(project)
        });
    }

    function resize() {
        if (!w || disposed) return;
        const width = Math.max(1, host.clientWidth),
            height = Math.max(1, host.clientHeight),
            aspect = width / height;
        renderer.setSize(width, height, false);
        let angle = elevation;
        if (snapshot?.four || (id === 'go' && w > 9)) angle = 52;
        if (id === 'junqi' && w === 5) angle = 68;
        // 窄屏俯视角稍高，拉开前后排的可点区域。
        if (id === 'werewolf') angle += THREE.MathUtils.clamp((730 - width) / 29, 3, 12);
        const heightLimit = snapshot?.cols === 8 && id === 'kingdoms' ? 3.4 : pieceHeight;
        frameTable(
            camera,
            widthWithRim,
            heightWithRim,
            aspect,
            angle + pitchOffset,
            yaw,
            heightLimit,
            crop,
            id === 'werewolf'
        );
        if (id === 'werewolf' && onSeats) {
            labels = villageLabels(camera, villageSeats[snapshot.cols], width, height);
            onSeats(labels);
        } else if (id === 'kingdoms' && onSeats) {
            onSeats(
                snapshot.board.map((_, i) => {
                    const [x, z, rise] = position(i);
                    const point = new THREE.Vector3(x, 1.32 + rise, z).project(camera);
                    return { x: 50 * (1 + point.x), y: 50 * (1 - point.y) };
                })
            );
        }
        projectGuide();
        draw();
    }

    function base() {
        // 机身内坡每侧约占 0.89 个模型单位。按内径缩放，避免大棋盘的坐标被遮住。
        widthWithRim = social ? w + 1.05 : (w * cabinetSize.width) / (cabinetSize.width - 1.72);
        heightWithRim = social ? h + 0.95 : (h * cabinetSize.length) / (cabinetSize.length - 1.72);
        const span = Math.max(w, h);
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
            const support = disc(room, 0, baseY, 0, 1, baseHeight, mat('#352b39'));
            support.scale.set(w * 0.43, baseHeight, h * 0.43);
            resize();
            return;
        }
        const cabinet = new THREE.Group();
        cabinet.scale.set(
            widthWithRim / cabinetSize.width,
            0.87,
            heightWithRim / cabinetSize.length
        );
        root.add(cabinet);
        addTableCabinet(
            cabinet,
            theme ?? {
                ...railColors[id],
                accent: game.accent,
                contact: '#c39a66'
            },
            keep,
            { dial: false, floorShadow: false }
        );
        box(room, 0, baseY, 0, w - 0.65, baseHeight, h - 0.55, mat(theme?.base ?? '#352e2d'));
        boardPlane = face(
            root,
            0,
            0.005,
            0,
            snapshot.rotated ? h : w,
            snapshot.rotated ? w : h,
            ink('board', () =>
                boardMap(
                    id,
                    snapshot.rotated ? h : w,
                    snapshot.rotated ? w : h,
                    accent,
                    theme,
                    snapshot
                )
            )
        );
        boardPlane.receiveShadow = true;
        if (snapshot.rotated) boardPlane.rotateZ(-Math.PI / 2);
        resize();
    }

    const skillStage = id === 'kingdoms' ? createSkillStage(root) : null;
    const sheets = {};
    const { makePiece, addStone, pieceKey } = createTablePieces({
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
    });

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
            if (snapshot.duo) {
                ring(marks, x, z, 0.34, '#ffba4a', 0.252);
            } else if (id === 'go' || id === 'gomoku') {
                const color = snapshot.board[i]?.side === 1 ? '#39342f' : '#ece7d2';
                ring(marks, x, z, 0.14, color, 0.291);
            } else ring(marks, x, z, 0.49, accent, 0.03);
        }
        for (const [at, kind] of fieldMarks(snapshot, inspection)) {
            const [x, z] = position(at);
            if (kind === 'forbidden') {
                for (const direction of [-1, 1]) {
                    const cross = box(marks, x, 0.065, z, 0.105, 0.052, 0.55, mat('#ff6255'));
                    cross.rotation.y = (direction * Math.PI) / 4;
                }
            } else if (kind === 'advance' || kind === 'defend') {
                const direction = kind === 'advance' ? -1 : 1;
                const ink = mat(direction < 0 ? '#19d3a1' : '#ea574c');
                for (const sign of [-1, 1]) {
                    const dash = box(
                        marks,
                        x + sign * 0.125,
                        0.054,
                        z + direction * 0.37,
                        0.31,
                        0.025,
                        0.072,
                        ink
                    );
                    dash.rotation.y = direction * sign * 0.46;
                }
            } else if (kind === 'hill') {
                const gold = mat('#ffca54');
                for (const side of [-1, 1]) {
                    box(marks, x + side * 0.456, 0.025, z, 0.054, 0.025, 0.94, gold);
                    box(marks, x, 0.025, z + side * 0.456, 0.94, 0.025, 0.054, gold);
                }
                if (!snapshot.board[at]) {
                    const gem = box(marks, x, 0.048, z, 0.19, 0.035, 0.19, gold);
                    gem.rotation.y = Math.PI / 4;
                }
            } else if (kind.endsWith('-stone')) {
                const color = snapshot.board[at].side ? '#302830' : '#fff5cd';
                const offsets = kind === 'first-stone' ? [0] : [-0.105, 0.105];
                for (const dx of offsets) disc(marks, x + dx, 0.304, z, 0.07, 0.018, mat(color));
            } else if (kind.startsWith('outpost')) {
                const color = {
                    outpost: '#ffe391',
                    'outpost-blue': '#64d4ff',
                    'outpost-red': '#ff8464'
                }[kind];
                const occupied = !!snapshot.board[at];
                ring(marks, x, z, occupied ? 0.61 : 0.46, color, 0.085);
                if (!occupied) {
                    const badge = box(marks, x, 0.075, z, 0.37, 0.065, 0.37, mat(color));
                    badge.rotation.y = Math.PI / 4;
                }
            } else if (kind === 'chain') {
                ring(marks, x, z, 0.4, '#1beec7', 0.26);
            } else if (kind === 'liberty') {
                disc(marks, x, 0.055, z, 0.2, 0.072, mat('#27ffce'));
                ring(marks, x, z, 0.21, '#174746', 0.095);
            } else if (kind === 'checked') {
                ring(marks, x, z, 0.49, '#ff4e35', 0.075);
                ring(marks, x, z, 0.56, '#ffb75e', 0.07);
            } else if (kind.endsWith('-area')) {
                const fill = kind === 'black-area' ? '#1a2331' : '#f9f4eb';
                box(marks, x, snapshot.board[at] ? 0.33 : 0.08, z, 0.29, 0.04, 0.29, mat(fill));
            } else {
                const spot = kind === 'zone';
                ring(
                    marks,
                    x,
                    z,
                    spot ? 0.29 : 0.4,
                    spot ? '#46eee5' : '#e66f31',
                    kind === 'anchor' ? 0.265 : 0.06
                );
            }
        }
        for (const at of snapshot.couriers ?? []) {
            const [x, z] = position(at);
            disc(marks, x + 0.32, 0.38, z - 0.21, 0.09, 0.04, mat('#6b4016'));
            disc(marks, x + 0.32, 0.41, z - 0.21, 0.065, 0.025, mat('#ffe292'));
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

    function draw() {
        if (!disposed) renderer.render(scene, camera);
    }

    const moves =
        id === 'kingdoms'
            ? null
            : createMoveEffects({
                  id,
                  root,
                  accent,
                  social,
                  addStone,
                  keep,
                  shape,
                  mat,
                  mesh,
                  box,
                  ring,
                  position,
                  draw
              });

    const flying = new THREE.Group();
    root.add(flying);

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
            const elapsed = Math.max(0, now - start);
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
        const key = JSON.stringify([cards, legal, selected, suggestion?.source]);
        if (key === handKey) return;
        handKey = key;
        handGroup.clear();
        cardPick = [];
        const shown = cards.length;
        const court = snapshot.cols === 8;
        const step = Math.min(1.17, 5.45 / Math.max(1, shown - 1));
        cards.forEach((card, i) => {
            const enabled = legal.includes(card.source),
                chosen = selected === card.source;
            const recommended = suggestion?.source === card.source;
            const holder = new THREE.Group();
            const offset = (i - (shown - 1) / 2) * step;
            holder.position.set(
                (court ? 1.15 : 1.95) + offset,
                0.96 + (chosen ? 0.28 : 0) + (recommended && !chosen ? 0.15 : 0),
                (court ? 3.52 : 2.72) - offset * offset * 0.038 + (i / shown) * 0.15
            );
            holder.rotation.order = 'YXZ';
            holder.rotation.y = -offset * 0.09;
            holder.rotation.x = 1.2;
            holder.scale.setScalar(court ? 1.19 : 1.34);
            handGroup.add(holder);
            let border = chosen ? accent : theme.line;
            if (recommended) border = '#ffe391';
            const edge = box(holder, 0, 0, 0, 0.94, 0.055, 1.34, mat(border));
            edge.castShadow = true;
            face(holder, 0, 0.03, 0, 0.91, 1.3, cardMaterial(card));
            holder.userData.card = card.source;
            holder.userData.enabled = enabled;
            cardPick.push(holder);
        });
    }

    function update(
        data,
        legal,
        source,
        playable = [],
        advice = null,
        animateMove = true,
        quick = false,
        reading = null
    ) {
        inspection = reading;
        suggestion = advice;
        fast = quick;
        targets = legal;
        selected = source;
        if (data && data !== snapshot) {
            if (social && drag) {
                cancelHold();
                drag.moved = true;
            }
            snapshot = data;
            if (id === 'werewolf') {
                skyLight.color.set(data.night ? '#b2a5ed' : '#ffe1be');
                sun.color.set(data.night ? '#b6bbfd' : '#ffe0af');
                sun.intensity = data.night ? 1.12 : 2.05;
            }
            if (!w) {
                w = social ? 11 : data.cols;
                h = social ? 7 : data.rows;
                if (social) {
                    if (data.cols === 8 || data.cols === 12) {
                        w = 13;
                        h = 9;
                    }
                    if (id === 'kingdoms') {
                        loadSheet(generalSheet, false);
                        if (data.board.some((p) => p.portrait >= crestStart))
                            loadSheet(crestSheet, true);
                    } else loadSheet(data.cols === 12 ? moonSheet : portraitSheet, false);
                }
                if (data.rotated) [w, h] = [h, w];
                base();
            }
            pieces.clear();
            lastPick = [];
            data.board.forEach((p, i) => {
                if (!p) return;
                const piece = makePiece(p, i, data.cols);
                pieces.add(piece);
                lastPick.push(piece);
            });
            // 席位文字会随体力和手牌变化，及时释放已经离场的文字纹理。
            const keys = new Set(data.board.filter(Boolean).map(pieceKey));
            for (const [key, map] of textures)
                if (key !== 'board' && !keys.has(key)) {
                    map.dispose();
                    materials.get(key)?.dispose();
                    materials.delete(key);
                    textures.delete(key);
                }
            if (id !== 'kingdoms') {
                const changed = data.event?.serial !== lastSerial;
                lastSerial = data.event?.serial;
                moves.burst(animateMove && changed ? data.event : null, data, lastPick, fast);
            }
        }
        if (id === 'kingdoms' && data) {
            hand = playable;
            updateHand(data.hand ?? [], hand);
        }
        mark();
        projectGuide();
        draw();
    }

    // 悬停查坐标与实际点击共用同一条射线，避免旋转、放大后读到相邻格。
    function hitAt(event) {
        if (!boardPlane) return;
        const b = renderer.domElement.getBoundingClientRect();
        const x = event.clientX - b.left;
        const y = event.clientY - b.top;
        // 席名在牌座前方，优先于后面的立绘和其他座位命中。
        if (labels.length) {
            const index = labelAt(labels, snapshot.board, x, y);
            if (index >= 0) return { index };
        }
        pointer.set((x / b.width) * 2 - 1, 1 - (y / b.height) * 2);
        ray.setFromCamera(pointer, camera);
        let square;
        if (!social) {
            const boardTouch = ray.intersectObject(boardPlane)[0];
            if (boardTouch) {
                square = boardHit(boardTouch.uv, snapshot, targets);
                if (square.direct) return square;
            }
        }
        const objects = cardPick.length ? [...lastPick, ...cardPick] : lastPick;
        const hit = ray.intersectObjects(objects, true)[0];
        if (hit) {
            let obj = hit.object;
            while (obj && obj.userData.index === undefined && obj.userData.card === undefined)
                obj = obj.parent;
            if (obj) return obj.userData;
        }
        return square;
    }

    function pointerUp(event) {
        const hit = hitAt(event);
        if (hit?.card) {
            if (hit.enabled) pickCard?.(hit.card);
            return;
        }
        if (hit?.index != null) pick(hit.index);
    }

    const canvas = renderer.domElement;

    function cancelHold() {
        clearTimeout(holdTimer);
        if (drag?.reading) {
            onHold(null);
            drag.reading = false;
        }
    }

    function pointerDown(e) {
        if (!e.isPrimary || e.button !== 0) return;
        drag = {
            id: e.pointerId,
            x: e.clientX,
            y: e.clientY,
            yaw,
            pitch: pitchOffset,
            centerX: crop?.x,
            centerY: crop?.y,
            moved: false
        };
        canvas.setPointerCapture(e.pointerId);
        if (!social || !onHold || e.pointerType === 'mouse') return;
        // 查看和落子共用命中结果。长按只读，松手不投票也不出牌。
        holdTimer = setTimeout(() => {
            if (!drag || drag.moved || drag.id !== e.pointerId) return;
            const hit = hitAt(e);
            if (!hit) return;
            drag.reading = true;
            onHold(e, hit);
        }, 380);
    }

    function pointerMove(e) {
        if (!drag || drag.id !== e.pointerId || !w) return;
        const dx = e.clientX - drag.x,
            dy = e.clientY - drag.y;
        if (!drag.moved && Math.hypot(dx, dy) < 6) return;
        cancelHold();
        drag.moved = true;
        if (crop) {
            crop.x = drag.centerX - (dx * 2) / (host.clientWidth * crop.scale);
            crop.y = drag.centerY + (dy * 2) / (host.clientHeight * crop.scale);
            resize();
            return;
        }
        const yawLimit = id === 'kingdoms' ? 0.22 : 0.37;
        yaw = THREE.MathUtils.clamp(drag.yaw - dx * 0.003, -yawLimit, yawLimit);
        pitchOffset = THREE.MathUtils.clamp(drag.pitch + dy * 0.09, -5, 11);
        resize();
    }

    function pointerEnd(e) {
        if (drag?.id !== e.pointerId) return;
        const tap = !drag.moved && !drag.reading;
        cancelHold();
        drag = null;
        if (tap && e.type === 'pointerup') pointerUp(e);
    }

    canvas.addEventListener('pointerdown', pointerDown);
    canvas.addEventListener('pointermove', pointerMove);
    canvas.addEventListener('pointercancel', pointerEnd);
    canvas.addEventListener('pointerup', pointerEnd);
    const observer = new ResizeObserver(resize);
    observer.observe(host);
    let panels;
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
    function loadSheet(url, crest) {
        const sheet = new Image();
        sheet.onload = () => {
            if (disposed) return;
            if (crest) sheets.crests = sheet;
            else sheets.portraits = sheet;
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
            update(previous, targets, selected, hand, suggestion, false, fast);
        };
        sheet.src = url;
    }

    function dispose() {
        disposed = true;
        cancelHold();
        moves?.dispose();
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
        hitAt,
        setStudio(enabled) {
            // 原街机房按需搭建。切换场景不重开对局，也不重置相机和正在播放的技能。
            if (enabled && !furnished) {
                buildGameRoom(room, game, Math.max(w, h), keep, draw, theme);
                furnished = true;
            }
            room.visible = enabled;
            renderer.setClearColor(theme?.base ?? '#24232a', enabled ? 1 : 0);
            draw();
        },
        setZoom(enlarged, focusIndex) {
            drag = null;
            if (enlarged) {
                const anchor =
                    focusIndex ??
                    selected ??
                    suggestion?.source ??
                    suggestion?.target ??
                    snapshot.event?.at;
                const focus =
                    guidePoint(anchor)?.point ??
                    new THREE.Vector3(0, 0, snapshot.four ? h * 0.35 : 0);
                const point = focus.project(camera);
                const scale = THREE.MathUtils.clamp((w * 48) / host.clientWidth, 1.65, 3.2);
                // 当前相机可能已放大，先将选中点还原到全盘坐标再重新居中。
                if (crop) {
                    point.x = crop.x + point.x / crop.scale;
                    point.y = crop.y + point.y / crop.scale;
                }
                crop = { x: point.x, y: point.y, scale };
            } else crop = null;
            resize();
        },
        resetView() {
            cancelHold();
            crop = null;
            drag = null;
            yaw = 0;
            pitchOffset = 0;
            resize();
        }
    };
}
