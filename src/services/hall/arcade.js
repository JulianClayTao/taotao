import * as THREE from 'three';

import { block, object, cylinder, material } from './primitives.js';
import { createCartridge, loadCartridgeLabel } from '../cartridgeMesh.js';
import { getToolCover } from '../../utils/toolCover.js';
import { lamps } from '../../config/exhibitBench.js';

export function buildArcade(root, games, wake) {
    const purple = material('#613f83', 0.48),
        dark = material('#221e38', 0.42),
        gold = material('#f1b860', 0.5);
    const profile = new THREE.Shape();
    // 柜体从侧面切出斜屏、摇杆托台和下方卡仓。
    const points = [
        [-0.74, 0.1],
        [0.72, 0.1],
        [0.72, 2.71],
        [0.44, 2.89],
        [-0.55, 2.89],
        [-0.66, 2.67],
        [-0.36, 2.51],
        [-0.29, 1.58],
        [-0.88, 1.35],
        [-0.88, 1.15],
        [-0.6, 1.04]
    ];
    points.forEach(([z, y], i) => (i ? profile.lineTo(z, y) : profile.moveTo(z, y)));
    profile.closePath();
    const geo = new THREE.ExtrudeGeometry(profile, {
        depth: 1.95,
        bevelThickness: 0.04,
        bevelSize: 0.035,
        bevelSegments: 2
    });
    geo.rotateY(Math.PI / 2);
    geo.translate(-0.975, 0, 0);
    object(root, geo, purple);
    block(root, 0, 2.71, 0.59, 1.84, 0.2, 0.14, dark, 0.045);
    const marquee = block(
        root,
        0,
        2.71,
        0.67,
        1.62,
        0.075,
        0.015,
        new THREE.MeshBasicMaterial({ color: '#ed7ad6' })
    );
    const coinLight = new THREE.Color(0xffdd62);
    const marqueeColor = marquee.material.color.clone();
    const screenFrame = new THREE.Group();
    screenFrame.position.set(0, 2.07, 0.41);
    screenFrame.rotation.x = -0.09;
    root.add(screenFrame);
    block(screenFrame, 0, 0, 0, 1.79, 1.07, 0.13, dark, 0.055);
    const screen = object(
        screenFrame,
        new THREE.PlaneGeometry(1.59, 0.87),
        new THREE.MeshBasicMaterial(),
        0,
        0,
        0.075
    );
    const cart = createCartridge('#ffdb86');
    cart.group.visible = true;
    cart.group.scale.setScalar(0.56);
    cart.group.position.set(0, 3.04, -0.04);
    cart.group.rotation.z = -0.08;
    root.add(cart.group);
    cart.group.userData.action = 'swap';
    const mechanisms = new Map();
    function pressable(part, action, pose) {
        part.userData.action = action;
        mechanisms.set(part, { pose, held: false, dwell: 0, depth: 0 });
    }
    const shelf = block(root, 0, 0.68, 0.69, 1.58, 0.48, 0.09, dark, 0.04);
    for (let i = 0; i < 3; i++) {
        const socket = block(shelf, -0.43 + i * 0.42, 0, 0.048, 0.37, 0.29, 0.022, dark, 0.025);
        const spare = block(
            socket,
            0,
            0,
            0.052,
            0.33,
            0.25,
            0.08,
            material(['#9b749a', '#497963', '#705d9c'][i]),
            0.02
        );
        const paint = spare.material.color.clone();
        pressable(socket, 'swap', (depth) => {
            spare.position.z = 0.052 - depth * 0.064;
            spare.material.color.copy(paint).multiplyScalar(1 - 0.32 * depth);
        });
    }
    block(root, 0, 1.43, 0.69, 1.72, 0.055, 0.41, gold, 0.025);
    const stickBase = cylinder(root, -0.62, 1.46, 0.76, 0.1, 0.12, 0.04, dark);
    const stick = new THREE.Group();
    stickBase.add(stick);
    cylinder(stick, 0, 0.08, 0, 0.048, 0.048, 0.25, dark);
    object(stick, new THREE.SphereGeometry(0.121, 16, 12), material('#db4962'), 0, 0.25, 0);
    pressable(stickBase, 'swap', (depth) => {
        stick.rotation.z = depth * 0.54;
        stick.rotation.x = depth * 0.22;
    });
    const bezel = cylinder(root, 0.63, 1.466, 0.74, 0.175, 0.18, 0.03, dark);
    const play = cylinder(bezel, 0, 0.067, 0, 0.13, 0.15, 0.1, material('#ff766e'));
    pressable(bezel, 'power', (depth) => {
        play.position.y = 0.067 - depth * 0.087;
    });
    const board = block(root, 0, 1.67, 0.54, 1.18, 0.07, 0.83, material('#31574d'), 0.025);
    const ivory = material('#e2cb97'),
        black = material('#51516c');
    for (let i = 0; i < 16; i++)
        if ((Math.floor(i / 4) + (i % 4)) % 2 === 0)
            block(
                board,
                -0.43 + (i % 4) * 0.286,
                0.04,
                -0.29 + Math.floor(i / 4) * 0.194,
                0.281,
                0.012,
                0.19,
                ivory
            );
    for (const [x, z, mat] of [
        [-0.3, -0.1, black],
        [0.28, 0.1, ivory]
    ]) {
        cylinder(board, x, 0.116, z, 0.06, 0.112, 0.14, mat);
        object(board, new THREE.SphereGeometry(0.069, 10, 8), mat, x, 0.22, z);
    }
    root.rotation.y = -0.21;
    const textures = new Map(),
        loader = new THREE.TextureLoader();
    let index = 0,
        age = 1,
        switched = true,
        powered = true;
    function textureFor(url) {
        if (!textures.has(url)) textures.set(url, loadCartridgeLabel(url, loader, wake));
        return textures.get(url);
    }
    function setArt() {
        const game = games[index];
        cart.label.map = textureFor(getToolCover(game));
        screen.material.map = game.screenArt ? textureFor(game.screenArt) : cart.label.map;
        cart.shell.color.set(game.posterColor || '#685172');
        screen.material.needsUpdate = cart.label.needsUpdate = true;
    }
    setArt();
    return {
        signalAnchor: shelf,
        press(part) {
            const control = mechanisms.get(part);
            if (!control) return;
            control.held = true;
            control.dwell = 0.12;
            wake();
            return () => {
                control.held = false;
                wake();
            };
        },
        act(action) {
            const lamp = lamps.find((item) => item.id === action);
            if (lamp) marqueeColor.set(lamp.color);
            if (action === 'swap') {
                powered = true;
                screen.material.color.set(0xffffff);
                play.material.emissive.set(0x000000);
                index = (index + 1) % games.length;
                age = 0;
                switched = false;
            }
            if (action === 'power') {
                powered = !powered;
                screen.material.color.set(powered ? 0xffffff : 0x101324);
                play.material.emissive.set(powered ? 0x000000 : 0x711408);
            }
        },
        isAnimating() {
            return age < 1;
        },
        frame(time, hover, blend, dt, reduced, signal) {
            marquee.material.color.copy(marqueeColor).lerp(coinLight, signal);
            // 最短下压时间按已渲染的帧累积，快速点按也能看到完整行程。
            for (const control of mechanisms.values()) {
                const target = Number(control.held || control.dwell > 0);
                control.dwell = Math.max(0, control.dwell - dt);
                if (control.depth === target) continue;
                const speed = target ? 40 : 20;
                control.depth = THREE.MathUtils.damp(control.depth, target, speed, dt);
                if (reduced || Math.abs(control.depth - target) < 0.01) control.depth = target;
                control.pose(control.depth);
            }
            age = reduced ? 1 : Math.min(1, age + dt * 1.7);
            if (!switched && age >= 0.45) {
                setArt();
                switched = true;
            }
            cart.group.position.y = 3.04 + Math.sin(age * Math.PI) * 0.39;
            board.position.z = 0.54 + 0.1 * hover;
            const contactAge = age >= 0.77 && age < 1 ? age - 0.77 : -1;
            cart.lightContacts(signal > 0 ? signal * 0.38 : contactAge);
        },
        selectedGame() {
            return games[index].path;
        },
        dispose() {
            for (const map of textures.values()) map.dispose();
        }
    };
}
