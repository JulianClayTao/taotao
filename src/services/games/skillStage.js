import * as THREE from 'three';

import { buildSkillProp } from './skillProps.js';
import { skillMotions } from './skillMotions.js';
import { skillShows } from '../../config/skillShows.js';
import { inkTexture } from '../../utils/games/tableArtwork.js';

const GLAIVE_TIP = new THREE.Vector3(1.1, 1.03, 0.13);
const clamp = (value) => Math.max(0, Math.min(1, value));

// 拖尾沿刃尖之前的位置铺开，与武器共用绝对时间，快速重播时也不会连到上一招。
const TRAIL_STEPS = 15;

function makeTrail(material) {
    const geometry = new THREE.BufferGeometry();
    const vertexCount = (TRAIL_STEPS + 1) * 2;
    const positions = new THREE.BufferAttribute(new Float32Array(vertexCount * 3), 3);
    positions.setUsage(THREE.DynamicDrawUsage);
    const colors = [],
        uvs = [],
        indices = [];
    for (let i = 0; i <= TRAIL_STEPS; i++) {
        const fade = (1 - i / TRAIL_STEPS) ** 1.4;
        uvs.push(i / TRAIL_STEPS, 0, i / TRAIL_STEPS, 1);
        colors.push(fade, fade, fade, fade * 0.12, fade * 0.12, fade * 0.12);
        if (i < TRAIL_STEPS) {
            const k = i * 2;
            indices.push(k, k + 1, k + 2, k + 2, k + 1, k + 3);
        }
    }
    geometry.setAttribute('position', positions);
    geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    geometry.setIndex(indices);
    const mesh = new THREE.Mesh(geometry, material);
    mesh.frustumCulled = false;
    return mesh;
}

export function createSkillStage(parent) {
    const cache = { geometry: new Map(), material: new Map() };
    const haloMap = inkTexture(64, 64, (ctx) => {
        const gradient = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
        gradient.addColorStop(0, '#ffffff');
        gradient.addColorStop(0.28, '#ffffff90');
        gradient.addColorStop(0.66, '#ffffff27');
        gradient.addColorStop(1, '#ffffff00');
        ctx.fillStyle = gradient;
        ctx.fillRect(0, 0, 64, 64);
    });
    const aura = new THREE.Sprite(
        new THREE.SpriteMaterial({
            map: haloMap,
            transparent: true,
            depthWrite: false,
            blending: THREE.AdditiveBlending
        })
    );
    aura.position.z = -0.7;
    const stage = new THREE.Group(),
        actors = new THREE.Group();
    const light = new THREE.MeshBasicMaterial({
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending
    });
    const rail = new THREE.TorusGeometry(1, 0.017, 5, 64, Math.PI * 1.7);
    const spark = new THREE.OctahedronGeometry(1);
    const rings = Array.from({ length: 3 }, () => new THREE.Mesh(rail, light));
    const dust = new THREE.InstancedMesh(spark, light, 28);
    dust.frustumCulled = false;
    const point = new THREE.Object3D();
    // 拖尾横截面有亮芯和两侧的淡墨，转动镜头时仍沿真实刃迹展开。
    const streakMap = inkTexture(8, 64, (ctx) => {
        const ink = ctx.createLinearGradient(0, 0, 0, 64);
        ink.addColorStop(0, '#ffffff00');
        ink.addColorStop(0.22, '#fffff7');
        ink.addColorStop(0.45, '#ffeabc94');
        ink.addColorStop(0.82, '#ffffff30');
        ink.addColorStop(1, '#ffffff00');
        ctx.fillStyle = ink;
        ctx.fillRect(0, 0, 8, 64);
    });
    const trailLight = new THREE.MeshBasicMaterial({
        map: streakMap,
        vertexColors: true,
        side: THREE.DoubleSide,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        opacity: 0.72
    });
    const trails = [makeTrail(trailLight), makeTrail(trailLight)];
    const blade = new THREE.Object3D(),
        tip = new THREE.Vector3(),
        previous = new THREE.Object3D(),
        inverseStage = new THREE.Matrix4(),
        reach = new THREE.Vector3();
    const arrival = new THREE.Mesh(
        new THREE.RingGeometry(0.85, 1, 64),
        new THREE.MeshBasicMaterial({
            transparent: true,
            depthWrite: false,
            side: THREE.DoubleSide,
            blending: THREE.AdditiveBlending
        })
    );
    arrival.rotation.x = -Math.PI / 2;
    arrival.visible = false;
    stage.add(aura, actors, dust, ...rings, ...trails);
    stage.visible = false;
    parent.add(stage, arrival);
    let show, pose, origin, destination, yaw;

    function strengthAt(t, hold) {
        const enter = THREE.MathUtils.smoothstep(t, 0, 0.21);
        const leave = hold ? 0 : THREE.MathUtils.smoothstep(t, 0.83, 1);
        return (0.04 + 0.96 * enter) * (1 - leave);
    }

    // 直接采样桌面坐标，前几帧的刀尖和桃光也随各自当时的位置取样。
    function place(holder, t, hold) {
        const slash = show.travel === 'slash';
        const u = THREE.MathUtils.smootherstep(t, slash ? 0.26 : 0.16, slash ? 0.57 : 0.76);
        holder.position.lerpVectors(origin, destination, u).addScaledVector(reach, -u);
        holder.position.y += Math.sin(Math.PI * u) * (slash ? 0.32 : 0.68);
        holder.rotation.y = yaw;
        holder.scale.setScalar(0.72 * strengthAt(t, hold));
        holder.updateMatrix();
    }

    return {
        ward(name) {
            const skill = skillShows[name];
            return buildSkillProp(skill.props[0], skill.color, cache);
        },

        start(name, from, to) {
            actors.clear();
            arrival.visible = false;
            show = skillShows[name];
            pose = skillMotions[name];
            stage.visible = !!show && !!pose;
            if (!stage.visible) return;
            origin = show.travel && from;
            destination = to ?? from;
            stage.rotation.y = 0;
            if (origin) {
                const slash = show.travel === 'slash';
                yaw = slash ? Math.atan2(origin.z - destination.z, destination.x - origin.x) : 0;
                // 让刀尖或桃心恰好抵达目标，避免道具的握柄偏移造成越位。
                pose(blade, 0, slash ? 0.57 : 0.76);
                blade.updateMatrix();
                if (slash) reach.copy(GLAIVE_TIP);
                else reach.set(0, 0, 0);
                previous.rotation.set(0, yaw, 0);
                reach
                    .applyMatrix4(blade.matrix)
                    .multiplyScalar(0.72)
                    .applyQuaternion(previous.quaternion);
                arrival.position.copy(destination);
                arrival.position.y -= 0.87;
                arrival.material.color.set(show.color);
            }
            trailLight.color.set(show.color);
            trails.forEach((trail, i) => {
                trail.visible =
                    show.motion === 'sweep' &&
                    ['glaive', 'halberd', 'hook'].includes(show.props[i]);
                if (name === '离间') trail.visible = true;
                if (origin && show.travel === 'heal' && i === 0) trail.visible = true;
            });
            light.color.set(show.color);
            aura.material.color.set(show.color);
            for (const model of show.props) actors.add(buildSkillProp(model, show.color, cache));
        },
        sample(t, x = 0, y = 0, z = 0, hold = false) {
            if (!stage.visible) return;
            stage.position.set(x, y, z);
            const strength = strengthAt(t, hold);
            stage.scale.setScalar(strength);
            if (origin) {
                place(stage, t, hold);
                inverseStage.copy(stage.matrix).invert();
                const wave = THREE.MathUtils.smoothstep(
                    t,
                    show.travel === 'slash' ? 0.57 : 0.76,
                    1
                );
                arrival.visible = wave > 0 && wave < 1;
                arrival.scale.setScalar(0.35 + wave * 0.9);
                arrival.material.opacity = 0.78 * (1 - wave);
            }
            const pulse = Math.sin(Math.PI * t);
            aura.scale.set(4.8 + pulse, 3.4 + pulse, 1);
            aura.material.opacity = 0.25 + 0.26 * pulse;
            light.opacity = Math.min(0.87, strength);
            actors.children.forEach((actor, i) => pose(actor, i, t));
            trails.forEach((trail, i) => {
                if (!trail.visible) return;
                const vertices = trail.geometry.getAttribute('position');
                for (let step = 0; step <= TRAIL_STEPS; step++) {
                    const past = Math.max(0, t - (0.13 * step) / TRAIL_STEPS);
                    pose(blade, i, past);
                    blade.updateMatrix();
                    if (origin) {
                        place(previous, past, hold);
                        blade.matrix.premultiply(previous.matrix).premultiply(inverseStage);
                    }
                    for (let edge = 0; edge < 2; edge++) {
                        if (origin && show.travel === 'heal') tip.set(0, edge ? -0.15 : 0.15, 0.14);
                        else if (origin && show.travel === 'slash' && !edge) tip.copy(GLAIVE_TIP);
                        else {
                            const span = edge ? 0.54 : 0.92;
                            tip.set(span, span, 0.13);
                        }
                        tip.applyMatrix4(blade.matrix);
                        vertices.setXYZ(step * 2 + edge, tip.x, tip.y, tip.z);
                    }
                }
                vertices.needsUpdate = true;
            });
            const waveMotion = show.motion === 'roar' || show.motion === 'ward';
            const quiet = ['orbit', 'bloom', 'fan', 'rise', 'join', 'gather', 'balance'].includes(
                show.motion
            );
            rings.forEach((ring, i) => {
                const wave = clamp((t - i * 0.09) / 0.7);
                ring.visible = waveMotion || (show.motion === 'orbit' && i === 0);
                if (!ring.visible) return;
                ring.scale.setScalar(0.4 + wave * (1.04 + i * 0.3));
                ring.rotation.set(Math.PI / 2 - i * 0.17, 0, wave * 2.2 + i * 2);
                ring.position.y = -0.85 + wave * i * 0.2;
            });
            for (let i = 0; i < dust.count; i++) {
                const phase = clamp((t - 0.19 - (i % 7) * 0.023) / 0.61);
                const angle = i * 2.39996 + (quiet ? phase * 1.4 : 0);
                const radius = quiet ? 1.22 - 0.68 * phase : 0.24 + phase * (1.1 + (i % 4) * 0.2);
                point.position.set(
                    Math.cos(angle) * radius,
                    quiet
                        ? -0.78 + phase * (1.34 + (i % 3) * 0.26)
                        : -0.32 + Math.sin(Math.PI * phase) * (0.65 + (i % 3) * 0.4),
                    Math.sin(angle) * radius
                );
                point.scale.setScalar(0.042 * Math.sin(Math.PI * phase));
                point.scale.y *= 1.5 + (i % 3);
                point.rotation.z = -Math.cos(angle) * phase * 0.95;
                point.updateMatrix();
                dust.setMatrixAt(i, point.matrix);
            }
            dust.instanceMatrix.needsUpdate = true;
        },
        clear() {
            stage.visible = false;
            arrival.visible = false;
            actors.clear();
        },
        dispose() {
            parent.remove(stage, arrival);
            arrival.geometry.dispose();
            arrival.material.dispose();
            for (const mold of cache.geometry.values())
                for (const geometry of mold) geometry.dispose();
            for (const material of cache.material.values()) material.dispose();
            aura.material.dispose();
            haloMap.dispose();
            for (const trail of trails) trail.geometry.dispose();
            trailLight.dispose();
            streakMap.dispose();
            dust.dispose();
            spark.dispose();
            light.dispose();
            rail.dispose();
        }
    };
}
