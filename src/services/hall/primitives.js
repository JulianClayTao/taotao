import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export function material(color, metalness = 0.12) {
    return new THREE.MeshStandardMaterial({ color, roughness: 0.46, metalness });
}

export function object(parent, geometry, surface, x = 0, y = 0, z = 0) {
    const item = new THREE.Mesh(geometry, surface);
    item.position.set(x, y, z);
    item.castShadow = true;
    item.receiveShadow = true;
    parent.add(item);
    return item;
}

export function block(parent, x, y, z, w, h, d, surface, radius = 0) {
    const geometry = radius
        ? new RoundedBoxGeometry(w, h, d, 2, Math.min(radius, w / 2, h / 2, d / 2))
        : new THREE.BoxGeometry(w, h, d);
    return object(parent, geometry, surface, x, y, z);
}

export function cylinder(parent, x, y, z, top, bottom, height, surface, sides = 32) {
    return object(parent, new THREE.CylinderGeometry(top, bottom, height, sides), surface, x, y, z);
}

export function label(parent, x, y, z, w, h, text, background, ink, size = 50) {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = Math.max(48, Math.round((512 * h) / w));
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = background;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = ink;
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'center';
    ctx.font = 'bold ' + size + 'px "Microsoft YaHei",monospace';
    ctx.fillText(text, 256, canvas.height / 2, 488);
    const map = new THREE.CanvasTexture(canvas);
    map.colorSpace = THREE.SRGBColorSpace;
    return object(
        parent,
        new THREE.PlaneGeometry(w, h),
        new THREE.MeshBasicMaterial({ map }),
        x,
        y,
        z
    );
}

export function outline(parent, points, color) {
    const geo = new THREE.BufferGeometry().setFromPoints(
        points.map(([x, y, z]) => new THREE.Vector3(x, y, z))
    );
    const line = new THREE.Line(geo, new THREE.LineBasicMaterial({ color }));
    parent.add(line);
    return line;
}
