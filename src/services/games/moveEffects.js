import * as THREE from 'three';

import { fxStyles } from '../../config/gamePieces.js';

// 运动层只读取公共帧。灯光、轨迹、收子和翻面共享一条时间线，由棋台统一回收资源。
export function createMoveEffects({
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
}) {
    const effects = new THREE.Group();
    root.add(effects);
    let frame = 0,
        began = 0,
        fast = false,
        snapshot,
        motion;

    // 轨迹和火花都在棋台坐标中运动，复用几何体与一份发光材质。
    const light = keep(
        new THREE.MeshBasicMaterial({
            color: accent,
            transparent: true,
            depthWrite: false,
            blending: THREE.AdditiveBlending
        })
    );
    const sparks = new THREE.Group();
    const trail = box(root, 0, 0.1, 0, 0.085, 0.035, 1, light);
    trail.visible = false;
    const lifted = new THREE.Group();
    const echoes = new THREE.Group();
    root.add(sparks, lifted, echoes);

    // 回波以事件实际涉及的位置为圆心，计分只闪烁有驻军的站点。
    function addEchoes(e) {
        let points = [];
        // 同步显示真实受影响的格点，不把未公开的身份或暗选目标带入演出。
        if (e.effect === '登顶') points = snapshot.landmarks;
        else if (e.effect === '破阵')
            points = snapshot.landmarks.filter(
                (at) => Math.floor(at / snapshot.cols) === Math.floor(e.at / snapshot.cols)
            );
        else if (['潜入', '破围'].includes(e.effect))
            points = snapshot.incursions[snapshot.board[e.at].side];
        else if (snapshot.sealed?.length) points = snapshot.sealed;
        else if (e.effect === '六连') points = snapshot.line;
        else if (e.effect === '联星' || e.effect === '冲六') points = snapshot.duo;
        else if (e.effect === '对证' || e.effect === '验影') {
            const links =
                e.effect === '验影' ? snapshot.patrol.privateLinks : snapshot.patrol.claims;
            const link = links.at(-1);
            if (link) points = [link.a, link.b];
        } else if (snapshot.checked >= 0) points = [snapshot.checked];
        else if (snapshot.captured?.length) points = snapshot.captured;
        else if (snapshot.reveal) points = [snapshot.reveal.at];
        else if (['控站', '制霸'].includes(e.effect))
            points = snapshot.sites.filter((at) => snapshot.board[at]);
        if (!points.length) return;
        if (id === 'chess') light.color.set('#ffb458');
        if (id === 'go') light.color.set('#8effdf');
        if (id === 'gomoku') light.color.set('#5cf2ff');
        for (const [i, at] of points.entries()) {
            const [x, z, rise = 0] = position(at);
            const halo = mesh(
                echoes,
                shape('motion-halo', () => new THREE.RingGeometry(0.9, 1, 40)),
                light,
                x,
                0.11,
                z
            );
            halo.rotation.x = -Math.PI / 2;
            halo.userData.rise = rise;
            halo.userData.delay = (i / points.length) * 0.32;
            halo.userData.closing = !!snapshot.sealed?.length;
            halo.userData.cycles =
                id === 'chess' ? (snapshot.tally?.scores[1 - snapshot.activeSide] ?? 1) : 1;
        }
    }

    // 被提起的棋子只保留在演出层，不参与落子命中和新局面的计算。
    function liftCaptured() {
        for (const at of snapshot.captured ?? []) {
            const [x, z] = position(at);
            const pebble = addStone(lifted, snapshot.activeSide);
            pebble.position.set(x, 0.14, z);
            pebble.userData.at = at;
        }
    }

    function scatter(e, x, z) {
        const hit = [
            '登顶',
            '破阵',
            '潜入',
            '破围',
            '封气',
            '绝路',
            '六连',
            '对证',
            '验影',
            '破军',
            '调粮',
            '固守',
            '同策',
            '提子',
            '将军',
            '交锋',
            '吃子',
            '五连',
            '活四',
            '双杀',
            '冲四',
            '枪响',
            '将死',
            '夺旗',
            '司令阵亡',
            '易位',
            '做活',
            '升变',
            '警徽',
            '抢提',
            '夹珠',
            '连夹',
            '夺五',
            '暗获',
            '揭棋',
            '反击',
            '狼啸',
            '占站',
            '控站',
            '制霸',
            '二将',
            '三将'
        ].includes(e.effect);
        light.color.set(hit ? '#ffce7c' : accent);
        light.opacity = 0;
        sparks.position.set(x, 0.2, z);
        const count = hit ? 18 : 7;
        for (let i = 0; i < count; i++) {
            const mote = mesh(
                sparks,
                shape('shard', () => new THREE.OctahedronGeometry(1)),
                light,
                0,
                0,
                0
            );
            const direction = (i * Math.PI * 2) / count;
            const speed = (hit ? 1.55 : 0.86) * (0.6 + (i % 5) / 9);
            mote.userData.dx = Math.cos(direction) * speed;
            mote.userData.dz = Math.sin(direction) * speed;
            mote.userData.lift = (hit ? 0.75 : 0.42) + (i % 3) * 0.1;
            mote.rotation.set(0.6, direction, 0.5);
        }
    }

    function lightMotion(t) {
        const glow = Math.max(0, Math.sin(t * Math.PI));
        light.opacity = glow * 0.94;
        if (motion && !social) {
            const { token } = motion;
            const from = motion.segment ?? motion.from;
            trail.visible = false;
            const dx = token.position.x - from.x;
            const dz = token.position.z - from.z;
            const distance = Math.hypot(dx, dz);
            if (distance > 0.1) {
                trail.visible = true;
                const tail = t * t;
                const mid = (1 + tail) / 2;
                trail.position.set(from.x + dx * mid, 0.11, from.z + dz * mid);
                trail.scale.z = distance * (1 - tail);
                trail.rotation.y = Math.atan2(dx, dz);
            }
        }
        const flight = Math.max(0, (t - 0.2) / 0.8);
        const size = Math.sin(flight * Math.PI);
        for (const halo of echoes.children) {
            const { cycles, delay, rise, closing } = halo.userData;
            halo.visible = t >= delay;
            const elapsed = Math.max(0, ((t - delay) / (1 - delay)) * cycles) % 1;
            halo.scale.setScalar(0.36 + (closing ? 1 - elapsed : elapsed) * 0.72);
            halo.position.y = rise + 0.09 + Math.sin(elapsed * Math.PI) * 0.17;
        }
        for (const stone of lifted.children) {
            const [x, z] = position(stone.userData.at);
            const raise = flight * flight;
            const shrink = 1 - raise;
            if (id === 'gomoku') {
                const [cx, cz] = position(snapshot.event.at);
                stone.position.set(
                    x + (cx - x) * raise,
                    0.14 + 1.2 * Math.sin(flight * Math.PI),
                    z + (cz - z) * raise
                );
            } else stone.position.set(x - 0.28 * raise, 0.14 + 1.28 * flight, z - 0.32 * raise);
            stone.scale.set(0.455 * shrink, 0.15 * shrink, 0.455 * shrink);
            stone.rotation.x = flight * Math.PI;
        }
        for (const mote of sparks.children) {
            const { dx, dz, lift } = mote.userData;
            const radius = 0.24 + flight * (2 - flight);
            mote.position.set(dx * radius, 4 * lift * flight * (1 - flight), dz * radius);
            mote.scale.set(0.046 * size, 0.11 * size, 0.046 * size);
            mote.rotation.x = flight * Math.PI * 2;
        }
    }

    function burst(e, data, lastPick, quick) {
        fast = quick;
        snapshot = data;
        effects.clear();
        sparks.clear();
        lifted.clear();
        echoes.clear();
        trail.visible = false;
        motion = null;
        cancelAnimationFrame(frame);
        if (!e?.effect || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
        const [x, z] = Number.isInteger(e.at) ? position(e.at) : [0, 0],
            [count, , kind] = fxStyles[id];
        if (Number.isInteger(e.at) && !fast) scatter(e, x, z);
        if (!fast && snapshot.captured?.length) liftCaptured();
        if (!fast) addEchoes(e);
        const token = lastPick.find((obj) => obj.userData.index === e.at);
        if (token) {
            const to = token.position.clone(),
                from = to.clone();
            if (Number.isInteger(e.from)) {
                const [x0, z0] = position(e.from);
                from.x = x0;
                from.z = z0;
            }
            if (
                [
                    '落子',
                    '联星',
                    '冲六',
                    '六连',
                    '封气',
                    '绝路',
                    '五连',
                    '冲四',
                    '活四',
                    '双杀',
                    '提子',
                    '做活',
                    '抢提',
                    '夹珠',
                    '连夹',
                    '夺五'
                ].includes(e.effect)
            )
                from.y += 0.85;
            token.position.copy(from);
            motion = {
                token,
                from,
                to,
                flip: (id === 'junqi' && e.effect === '侦察') || snapshot.reveal?.at === e.at,
                jump: id === 'chess' && snapshot.board[e.at]?.type === 'n'
            };
            if (snapshot.route?.length >= 2) {
                motion.path = snapshot.route.map((at) => {
                    const [px, pz] = position(at);
                    return new THREE.Vector3(px, to.y, pz);
                });
            }
            let partner = snapshot.rookMove;
            if (id === 'junqi' && e.effect === '布阵' && Number.isInteger(e.from)) {
                partner = { at: e.from, from: e.at };
            }
            if (partner) {
                const other = lastPick.find((obj) => obj.userData.index === partner.at);
                if (other) {
                    const [startX, startZ] = position(partner.from);
                    motion.partner = { other, destination: other.position.clone() };
                    other.position.set(startX, other.position.y, startZ);
                    motion.partner.origin = other.position.clone();
                }
            }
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

    function animate(now) {
        // 同一帧里 rAF 的时间戳可能早于开始采样的 performance.now()，不能倒退到第 -1 站。
        const t = THREE.MathUtils.clamp((now - began) / (fast ? 145 : 540), 0, 1);
        if (motion) {
            const { token, from, to, flip, jump } = motion;
            const progress = 1 - (1 - t) ** 3;
            if (motion.path) {
                // 铁路多段路径按站点依次通过，拖尾从刚跨过的站点开始。
                const step = t * (motion.path.length - 1);
                const index = Math.min(Math.floor(step), motion.path.length - 2);
                motion.segment = motion.path[index];
                token.position.lerpVectors(motion.segment, motion.path[index + 1], step - index);
            } else token.position.lerpVectors(from, to, progress);
            if (jump) token.position.y += Math.sin(Math.PI * progress) * 0.75;
            if (motion.partner) {
                const { other, origin, destination } = motion.partner;
                other.position.lerpVectors(origin, destination, progress);
                other.position.y += Math.sin(Math.PI * progress) * (id === 'chess' ? 1.4 : 0.65);
            }
            if (flip) {
                token.rotation.z = Math.PI * (1 - progress);
                token.position.y += Math.sin(Math.PI * progress) * 0.43;
            }
        }
        if (!fast) lightMotion(t);
        effects.scale.setScalar(0.32 + t * fxStyles[id][1]);
        effects.position.y = 0.32 + Math.sin(t * Math.PI) * 0.25;
        if (t === 1) {
            effects.clear();
            sparks.clear();
            lifted.clear();
            echoes.clear();
            trail.visible = false;
            motion = null;
        }
        draw();
        if (t < 1) frame = requestAnimationFrame(animate);
    }

    function dispose() {
        cancelAnimationFrame(frame);
        motion = null;
        snapshot = null;
        root.remove(effects, sparks, lifted, trail, echoes);
    }

    return { burst, dispose };
}
