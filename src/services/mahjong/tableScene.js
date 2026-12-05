import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

import { createTableKeys } from './tableKeys.js';
import { addTableCabinet } from './tableCabinet.js';
import { tileSize } from '../../config/mahjongTable.js';
import { meldTiles, WALL_SIDES, HONOR_SIDES } from '../../utils/mahjong/tiles.js';
import { updateDial, readTableTheme } from '../../utils/mahjong/tableArt.js';
import feltUrl from '@/assets/mahjong/wovenFelt.webp';
import roomUrl from '@/assets/mahjong/arcadeRoom.webp';
import backUrl from '@/assets/mahjong/enamelBack.webp';

const MAX_RENDER_PIXELS = 6_000_000;

function diceFaces() {
    return [
        [0, 0],
        [-1, -1, 1, 1],
        [-1, -1, 0, 0, 1, 1],
        [-1, -1, 1, -1, -1, 1, 1, 1],
        [-1, -1, 1, -1, 0, 0, -1, 1, 1, 1],
        [-1, -1, 1, -1, -1, 0, 1, 0, -1, 1, 1, 1]
    ];
}

function makeDieMaterials() {
    return diceFaces().map((points, i) => {
        const c = document.createElement('canvas');
        c.width = c.height = 64;
        const ctx = c.getContext('2d');
        ctx.fillStyle = '#f4ecd6';
        ctx.fillRect(0, 0, 64, 64);
        ctx.fillStyle = i === 0 || i === 3 ? '#ab3027' : '#253d34';
        for (let j = 0; j < points.length; j += 2) {
            ctx.beginPath();
            ctx.arc(32 + points[j] * 16, 32 + points[j + 1] * 16, i === 0 ? 9 : 5, 0, 7);
            ctx.fill();
        }
        const map = new THREE.CanvasTexture(c);
        map.colorSpace = THREE.SRGBColorSpace;
        return new THREE.MeshStandardMaterial({ map });
    });
}

// 从玩家座位看向桌心，牌墙、手牌和副露使用同一套实体尺寸。
export function createTable(container, art, pick, controls) {
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    container.append(renderer.domElement);
    const scene = new THREE.Scene();
    const theme = readTableTheme(container);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 160);
    scene.add(new THREE.HemisphereLight(0xf4f5ff, theme.line, 1.4));
    const rim = new THREE.DirectionalLight(0x82d6ed, 0.95);
    rim.position.set(4, 3, -7);
    scene.add(rim);
    const light = new THREE.DirectionalLight(0xf4f8ff, 2.15);
    light.position.set(-7, 14, 5);
    light.castShadow = true;
    light.shadow.mapSize.set(2048, 2048);
    Object.assign(light.shadow.camera, {
        left: -13,
        right: 13,
        top: 13,
        bottom: -13,
        near: 0.5,
        far: 42
    });
    light.shadow.camera.updateProjectionMatrix();
    light.shadow.normalBias = 0.018;
    light.shadow.intensity = 0.68;
    light.shadow.radius = 2.5;
    scene.add(light);
    const resources = new Set();
    const keep = (item) => {
        resources.add(item);
        return item;
    };
    const renderKeys = createTableKeys(controls, keep, theme);
    let disposed = false;
    const loader = new THREE.TextureLoader();
    const anisotropy = Math.min(renderer.capabilities.getMaxAnisotropy(), 8);
    function loadArtwork(url, apply) {
        keep(
            loader.load(url, (map) => {
                if (disposed) return;
                map.colorSpace = THREE.SRGBColorSpace;
                apply(map);
                refresh();
            })
        );
    }

    const tableRail = addTableCabinet(scene, theme, keep);
    const surface = (material, w, d, y) => {
        const mesh = new THREE.Mesh(keep(new THREE.PlaneGeometry(w, d)), keep(material));
        mesh.rotation.x = -Math.PI / 2;
        mesh.position.y = y;
        mesh.receiveShadow = true;
        scene.add(mesh);
    };
    const felt = new THREE.MeshStandardMaterial({ color: theme.raised, roughness: 0.96 });
    surface(felt, 19.15, 16.05, 0.001);
    const dial = document.createElement('canvas');
    dial.width = 256;
    dial.height = 160;
    updateDial(dial, null, theme);
    const dialMap = keep(new THREE.CanvasTexture(dial));
    dialMap.colorSpace = THREE.SRGBColorSpace;
    surface(new THREE.MeshStandardMaterial({ map: dialMap, roughness: 0.86 }), 3.08, 1.9, 0.075);
    const { width, length, depth, edge } = tileSize;
    const pitch = width + 0.035;
    const flat = keep(new THREE.PlaneGeometry(width - edge * 1.7, length - edge * 1.7));
    flat.rotateX(-Math.PI / 2);
    const body = keep(new RoundedBoxGeometry(width, depth, length, 3, edge));
    const base = keep(new THREE.MeshStandardMaterial({ color: 0xf5efdc, roughness: 0.34 }));
    const back = keep(
        new THREE.MeshPhysicalMaterial({
            color: 0x06474b,
            roughness: 0.29,
            clearcoat: 0.6,
            clearcoatRoughness: 0.24
        })
    );
    const batch = (geo, mat) => {
        const mesh = new THREE.InstancedMesh(geo, mat, 144);
        mesh.count = 0;
        mesh.frustumCulled = false;
        scene.add(mesh);
        return mesh;
    };
    const ivory = batch(body, base),
        backs = batch(body, back);
    ivory.castShadow = backs.castShadow = true;
    ivory.receiveShadow = backs.receiveShadow = true;
    const inlay = keep(
        new THREE.MeshPhysicalMaterial({
            color: 0x06474b,
            roughness: 0.42,
            clearcoat: 0.22
        })
    );
    const backPrints = batch(flat, inlay);
    backPrints.receiveShadow = true;
    const faces = art.map((canvas) => {
        const map = keep(new THREE.CanvasTexture(canvas));
        map.colorSpace = THREE.SRGBColorSpace;
        map.anisotropy = anisotropy;
        // 印色层使用漫反射，避免正面高光冲淡细小的筒点和笔画。
        const face = batch(flat, keep(new THREE.MeshLambertMaterial({ map })));
        face.receiveShadow = true;
        return face;
    });
    const neutral = new THREE.Color(0xffffff);
    const suggested = new THREE.Color(theme.contact);
    const unavailable = new THREE.Color(0x93959a);
    const hintMarker = new THREE.Mesh(
        keep(new THREE.ConeGeometry(width * 0.25, length * 0.32, 4)),
        keep(new THREE.MeshBasicMaterial({ color: theme.contact, toneMapped: false }))
    );
    hintMarker.rotation.z = Math.PI;
    scene.add(hintMarker);
    const diceMaterials = makeDieMaterials();
    for (const m of diceMaterials) {
        keep(m);
        keep(m.map);
    }
    const dieGeometry = keep(new THREE.BoxGeometry(0.54, 0.54, 0.54));
    const dice = [-1, 1].map((v) => {
        const mesh = new THREE.Mesh(dieGeometry, diceMaterials);
        mesh.position.set(v * 0.45, 0.35, 0);
        scene.add(mesh);
        return mesh;
    });
    const halo = new THREE.Mesh(
        keep(new THREE.RingGeometry(0.72, 0.79, 48)),
        keep(
            new THREE.MeshBasicMaterial({
                color: theme.accent,
                transparent: true,
                depthWrite: false
            })
        )
    );
    halo.rotation.x = -Math.PI / 2;
    scene.add(halo);
    const sparks = new THREE.InstancedMesh(
        keep(new THREE.OctahedronGeometry(0.085)),
        keep(new THREE.MeshBasicMaterial({ color: theme.contact, transparent: true })),
        28
    );
    sparks.frustumCulled = false;
    scene.add(sparks);
    const temp = new THREE.Object3D(),
        offset = new THREE.Object3D();
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    const picks = new Map();
    const ray = new THREE.Raycaster();
    let frame = 0,
        current = null,
        lastEvent = null,
        started = 0,
        selected = null,
        recommended = null,
        allowed = null;
    const write = (mesh, matrix) => {
        mesh.setMatrixAt(mesh.count++, matrix);
        mesh.instanceMatrix.needsUpdate = true;
    };
    function tile(seat, x, z, y, value, tilt = 0, handIndex = null, scale = 1) {
        const a = (seat * Math.PI) / 2;
        temp.position.set(x * Math.cos(a) + z * Math.sin(a), y, -x * Math.sin(a) + z * Math.cos(a));
        temp.rotation.set(0, a, 0);
        temp.rotateX(tilt);
        temp.scale.setScalar(scale);
        temp.updateMatrix();
        // 两层合计为整牌厚度，翻面时交换夹层朝向。
        const up = value == null ? -1 : 1;
        offset.rotation.set(0, 0, 0);
        offset.position.set(0, up * depth * 0.16, 0);
        offset.scale.set(1, 0.68, 1);
        offset.updateMatrix();
        write(ivory, offset.matrix.premultiply(temp.matrix));
        offset.position.set(0, -up * depth * 0.34, 0);
        offset.scale.set(1, 0.32, 1);
        offset.updateMatrix();
        write(backs, offset.matrix.premultiply(temp.matrix));
        // 将印花贴在背层外侧；立牌、暗杠和翻开的牌共用一个实例批次。
        const printHeight = depth / 2 + 0.002;
        offset.scale.setScalar(1);
        offset.position.y = -up * printHeight;
        offset.rotation.x = up === 1 ? Math.PI : 0;
        offset.updateMatrix();
        write(backPrints, offset.matrix.premultiply(temp.matrix));
        if (value == null) return;

        offset.position.y = printHeight;
        offset.rotation.x = 0;
        offset.updateMatrix();
        offset.matrix.premultiply(temp.matrix);
        const face = faces[value];
        let tint = neutral;
        if (handIndex !== null && allowed) {
            if (allowed.includes(value)) {
                picks.set(value + ':' + face.count, handIndex);
                if (handIndex === recommended) {
                    tint = suggested;
                    hintMarker.visible = true;
                    hintMarker.position.copy(temp.position);
                    hintMarker.position.y += length * 0.83;
                }
            } else tint = unavailable;
        }
        face.setColorAt(face.count, tint);
        face.instanceColor.needsUpdate = true;
        write(face, offset.matrix);
    }
    function paint(now) {
        if (disposed) return;
        const game = current,
            event = game?.event;
        const age = reduced.matches ? 2 : (now - started) / 1000;
        for (const mesh of [ivory, backs, backPrints, ...faces]) mesh.count = 0;
        picks.clear();
        hintMarker.visible = false;
        const deal = event?.kind === 'deal' && game.phase === 'deal';
        const progress = deal ? Math.min(1, Math.max(0, (age - 0.15) / 0.85)) : 1;
        const sides = game?.mode === 'guangdong' ? HONOR_SIDES : WALL_SIDES;
        const total = sides.reduce((sum, size) => sum + size);
        const remaining = game?.wall.length ?? total;
        const head = game ? Math.floor(game.draws * progress) : 0;
        const wallCount = game ? Math.round(total - (total - remaining) * progress) : total;
        for (let i = 0; i < wallCount; i++) {
            const slot = (head + i + (game?.cut ?? 0)) % total;
            let side = 0,
                index = slot;
            for (const size of sides) {
                if (index < size) break;
                index -= size;
                side++;
            }
            tile(
                side,
                (Math.floor(index / 2) - (sides[side] / 2 - 1) / 2) * pitch,
                side % 2 ? 7.25 : 5.9,
                depth / 2 + (index % 2) * depth,
                null
            );
        }
        for (const [seat, p] of (game?.players ?? []).entries()) {
            const reveal = seat === 0 || p.won || game.phase === 'end';
            const rail = seat % 2 ? 8.75 : 7.3;
            const meldPitch = 3 * pitch + 0.18;
            const meldSpan = p.melds.length * meldPitch;
            const first = -(meldSpan + (p.hand.length - 1) * pitch) / 2;
            // 暗手以短边落桌，牌背朝桌心。自己的手牌略向座位倾斜方便辨牌。
            let tilt = -Math.PI / 2;
            if (seat === 0) tilt = 1.12;
            else if (reveal) tilt = 0;
            const standingY = (length * Math.abs(Math.sin(tilt)) + depth * Math.cos(tilt)) / 2;
            p.hand.slice(0, Math.ceil(p.hand.length * progress)).forEach((v, i) => {
                const chosen = seat === 0 && i === selected;
                const gap =
                    game.actor === seat && game.drawn !== null && i === p.hand.length - 1 ? 0.2 : 0;
                tile(
                    seat,
                    first + meldSpan + i * pitch + gap,
                    rail - (chosen ? 0.17 : 0),
                    standingY + (chosen ? 0.2 : 0),
                    reveal ? v : null,
                    tilt,
                    seat === 0 ? i : null
                );
            });
            let n = 0;
            for (const d of p.river) {
                if (d.claimed) continue;
                const latest =
                    d === p.river.at(-1) && event?.kind === 'discard' && event.seat === seat;
                const lift = latest ? Math.max(0, 1 - age * 3) : 0;
                tile(
                    seat,
                    -4.68 + (n % 7) * pitch,
                    1.62 + Math.floor(n / 7) * (length + 0.035) + lift * 0.55,
                    depth / 2 + lift * 0.8,
                    d.tile
                );
                n++;
            }
            for (const [group, meld] of p.melds.entries()) {
                const values = meldTiles(meld);
                for (const [j, value] of values.entries()) {
                    const hide =
                        meld.kind === 'closed' &&
                        (seat !== 0 || j !== 1) &&
                        !p.won &&
                        game.phase !== 'end';
                    const forming = event.seat === seat && meld.tile === event.tile;
                    const slide = forming && event.kind === 'pong' ? Math.max(0, 1 - age * 3) : 0;
                    const bounce =
                        forming && event.kind === 'kong'
                            ? Math.max(0, 1 - Math.abs(age * 4 - j * 0.35 - 1))
                            : 0;
                    tile(
                        seat,
                        first + group * meldPitch + (j === 3 ? 1 : j) * pitch + (j - 1) * slide,
                        rail,
                        depth / 2 + (j === 3 ? depth : 0) + bounce * 0.65,
                        hide ? null : value
                    );
                }
            }
        }
        dice.forEach((mesh, i) => {
            const rolling = deal && age < 0.9;
            mesh.visible = !game || deal;
            const value = game?.dice[i] ?? i + 1;
            // 各 BoxGeometry 面对应 1 至 6 点，让最终点数朝上。
            const rotations = [
                [0, 0, Math.PI / 2],
                [0, 0, -Math.PI / 2],
                [0, 0, 0],
                [Math.PI, 0, 0],
                [-Math.PI / 2, 0, 0],
                [Math.PI / 2, 0, 0]
            ];
            mesh.rotation.set(...rotations[value - 1]);
            if (rolling) {
                mesh.rotation.x += (0.9 - age) * 12;
                mesh.rotation.z += (0.9 - age) * 9;
            }
            mesh.position.y = rolling ? 0.35 + Math.abs(Math.sin(age * 12)) * (0.9 - age) : 0.35;
        });
        sparks.visible = event?.kind === 'win' && age < 1.3;
        if (event?.kind === 'win') {
            const flip = Math.min(1, age * 2.4);
            tile(
                0,
                0,
                0,
                0.98 + Math.sin(flip * Math.PI) * 0.75,
                event.tile,
                (1 - flip) * Math.PI + 0.45,
                null,
                1.9
            );
            if (sparks.visible) {
                sparks.material.opacity = Math.max(0, 1 - age / 1.3);
                for (let i = 0; i < sparks.count; i++) {
                    const angle = i * 2.4;
                    const radius = (1.4 + (i % 5) * 0.4) * age;
                    temp.position.set(
                        radius * Math.cos(angle),
                        0.3 + Math.sin(age * 2.4) * (1 + (i % 3) * 0.4),
                        radius * Math.sin(angle)
                    );
                    temp.rotation.set(angle, age * 3, angle);
                    temp.scale.setScalar(1);
                    temp.updateMatrix();
                    sparks.setMatrixAt(i, temp.matrix);
                }
                sparks.instanceMatrix.needsUpdate = true;
            }
        }
        halo.visible = ['win', 'pong', 'kong'].includes(event?.kind) && age < 1.3;
        if (halo.visible) {
            halo.scale.setScalar(1 + age * 2.5);
            halo.material.opacity = Math.max(0, 1 - age / 1.3);
            halo.position.y = 0.12;
        }
        renderer.render(scene, camera);
        renderKeys(renderer);
        if (game && age < 1.35) frame = requestAnimationFrame(paint);
    }
    function refresh() {
        cancelAnimationFrame(frame);
        paint(performance.now());
    }
    function resize() {
        const w = Math.max(1, container.clientWidth),
            h = Math.max(1, container.clientHeight),
            aspect = w / h;
        // 小屏按设备密度显示牌纹，大视口按像素总量控制显存和绘制开销。
        const budgetRatio = Math.max(1, Math.sqrt(MAX_RENDER_PIXELS / (w * h)));
        const pixelRatio = Math.min(window.devicePixelRatio, 3, budgetRatio);
        if (camera.view?.fullWidth === w && camera.view.fullHeight === h) {
            if (renderer.getPixelRatio() === pixelRatio) return;
        }
        // 提高俯角优先展示牌河；允许近端桌裙出画，四家牌面始终保留。
        const elevation = THREE.MathUtils.degToRad(44);
        const headroom = 0.075;
        // 小桌将操作键放在近桌沿，给键帽留出固定的触控高度。
        const bottomMargin = w <= 560 ? Math.min(0.27, 58 / h) : 0.025;
        const tableHeight = 1 - headroom - bottomMargin;
        const sin = Math.sin(elevation),
            cos = Math.cos(elevation);
        const targetZ = 1.25;
        const tan = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
        let distance = 0;
        // 以四排牌的外沿取景，窄屏按侧排限宽，宽屏按前后排限高。
        for (const [x, y, z] of [
            [7, 0, 8],
            [9.4, 1.15, -7.65],
            [9.4, 1.1, 6.3],
            [6.6, 1.45, 7.95]
        ]) {
            const dz = z - targetZ;
            const verticalFit = Math.abs(y * cos - dz * sin) / tableHeight;
            const horizontalFit = x / (aspect * 0.985);
            distance = Math.max(
                distance,
                y * sin + dz * cos + Math.max(horizontalFit, verticalFit) / tan
            );
        }
        camera.position.set(0, distance * sin, targetZ + distance * cos);
        camera.lookAt(0, 0, targetZ);
        camera.setViewOffset(w, h, 0, (h * (bottomMargin - headroom)) / 2, w, h);
        renderer.setDrawingBufferSize(w, h, pixelRatio);
        refresh();
    }
    function pointer(event) {
        const rect = renderer.domElement.getBoundingClientRect();
        ray.setFromCamera(
            new THREE.Vector2(
                (2 * (event.clientX - rect.left)) / rect.width - 1,
                1 - (2 * (event.clientY - rect.top)) / rect.height
            ),
            camera
        );
        for (const mesh of faces) mesh.computeBoundingSphere();
        const hit = ray.intersectObjects(faces, false)[0];
        if (!hit) return;
        const railHit = ray.intersectObject(tableRail, false)[0];
        if (railHit && railHit.distance < hit.distance) return;
        const value = picks.get(faces.indexOf(hit.object) + ':' + hit.instanceId);
        if (value !== undefined) pick(value);
    }
    loadArtwork(roomUrl, (map) => {
        map.mapping = THREE.EquirectangularReflectionMapping;
        scene.environment = map;
        scene.environmentIntensity = 0.65;
    });
    for (const [url, material] of [
        [feltUrl, felt],
        [backUrl, inlay]
    ]) {
        loadArtwork(url, (map) => {
            map.anisotropy = anisotropy;
            material.color.set(0xffffff);
            material.map = map;
            material.needsUpdate = true;
        });
    }

    const observer = new ResizeObserver(resize);
    observer.observe(container);
    window.addEventListener('resize', resize);
    renderer.domElement.addEventListener('click', pointer);
    resize();
    return {
        pressKey() {
            cancelAnimationFrame(frame);
            frame = requestAnimationFrame(paint);
        },
        refresh,
        update(game, selection, suggestion, legalTiles) {
            if (game?.event !== lastEvent) started = performance.now();
            lastEvent = game?.event;
            updateDial(dial, game, theme);
            dialMap.needsUpdate = true;
            current = game;
            selected = selection;
            recommended = suggestion;
            allowed = legalTiles;
            refresh();
        },
        dispose() {
            disposed = true;
            cancelAnimationFrame(frame);
            observer.disconnect();
            window.removeEventListener('resize', resize);
            renderer.domElement.removeEventListener('click', pointer);
            for (const mesh of [ivory, backs, backPrints, sparks, ...faces]) mesh.dispose();
            for (const item of resources) item.dispose();
            light.shadow.dispose();
            renderer.dispose();
            renderer.domElement.remove();
        }
    };
}
