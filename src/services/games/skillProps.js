import * as THREE from 'three';
import { SVGLoader } from 'three/addons/loaders/SVGLoader.js';

// 每件道具在 32 格画布上铸造。第一层为带倒角的金属主体，第二层是凸起的刃口、纹饰或镶嵌。
const molds = {
    glaive: [
        'M4 29L18 12L20 14L6 31Z M15 12Q19 5 24 6L23 9Q29 8 31 2Q32 15 23 18L20 16L17 17Z',
        'M17 12Q24 14 29 6Q27 14 21 15Z M13 17L15 14L19 17L17 19Z'
    ],
    blade: ['M3 28L23 6L30 2L27 11L7 30Z', 'M10 22L26 6L23 12Z M5 17L15 26L12 28L3 20Z'],
    dagger: ['M4 27L12 16L11 13L28 4L20 20L17 19L8 30Z', 'M13 16L25 8L16 20Z'],
    halberd: [
        'M4 30L23 7L29 2L26 11L7 31Z M14 16Q22 16 28 9Q27 20 19 21Z M16 15Q13 10 16 5Q16 10 21 10Z',
        'M14 19L18 14L21 17L17 21Z'
    ],
    spear: ['M3 30L21 9L22 6L31 1L28 11L24 13L6 31Z', 'M19 11L23 8L25 13L15 19L18 14Z'],
    tiger: [
        'M3 2L11 6L16 4L22 6L29 2L28 15L30 20L22 28L16 31L9 27L2 20L4 15Z',
        'M6 11L14 14L11 17Z M26 11L18 14L21 17Z M12 20L20 20L16 24Z M8 21L11 27L12 23Z M24 21L21 27L20 23Z'
    ],
    horse: [
        'M3 27Q5 19 13 14L8 17L10 12L6 14L12 6L19 5L21 1L23 5L26 2L26 9L31 15L28 19L22 17L19 21L23 28L22 31L16 28L12 25L9 31L3 31Z',
        'M13 9L19 6L16 9L11 13Z M22 10L25 11L23 13Z M18 16L23 14L28 16L26 17Z'
    ],
    card: ['M7 2H24L27 5V28L24 31H7L5 29V4Z', 'M16 7L23 16L16 25L9 16Z'],
    scroll: [
        'M4 3H26Q31 5 27 9L25 10V25Q25 31 20 30H4Q0 27 4 24L7 23V9Q0 9 4 3Z',
        'M9 5H25V7H9Z M11 13H22V15H11Z M10 18H20V20H10Z M6 25H20V27H6Z'
    ],
    star: [
        'M16 1L20 11L31 12L23 20L25 31L16 25L6 31L8 20L1 12L12 11Z',
        'M16 5L17 16L27 14L20 19L16 23L14 17L6 14L14 13Z'
    ],
    wand: [
        'M3 30L20 10L23 12L7 32Z M22 1L25 7L31 8L26 12L26 18L21 14L15 16L17 10L14 6L20 6Z',
        'M22 4L24 8L28 9L22 12L19 9Z'
    ],
    shard: ['M15 1L25 7L20 13L24 16L12 29L4 18L8 9Z', 'M15 3L20 8L14 14L17 16L10 23L12 15L9 14Z'],
    peach: [
        'M16 10Q28 1 30 15Q31 23 16 31Q1 24 2 15Q3 4 14 10Z',
        'M15 10Q5 9 5 2Q14 2 16 8Q18 1 26 2Q23 9 17 10Z M21 12Q27 14 21 22Q24 16 21 12Z'
    ],
    leaf: ['M3 29Q1 10 29 2Q30 25 3 29Z', 'M5 27L23 8L14 21Z'],
    pouch: [
        'M9 1L16 4L23 1L20 10Q33 19 27 28Q21 33 8 29Q0 25 5 17L12 10Z',
        'M10 9H22V12H10Z M14 16H18V19H21V23H18V26H14V23H11V19H14Z'
    ],
    feather: [
        'M15 31L14 24Q4 17 13 2L17 0Q25 10 20 18L18 18L19 21L17 25L17 31Z',
        'M15 26L16 5L17 16Z M15 18L10 12L15 15Z M17 14L21 8L18 15Z M14 22L10 18L15 20Z'
    ],
    bow: [
        'M5 2Q29 4 29 16Q29 28 5 30Q22 22 23 16Q22 10 5 2Z M5 2L8 3L12 16L8 29L5 30L10 16Z',
        'M23 12L28 12L29 20L23 20Z'
    ],
    arrow: ['M1 13L6 15H23L21 10L31 16L21 22L23 17H6L1 20L3 16Z', 'M22 14L30 16H23Z'],
    heart: ['M16 9Q5 -3 2 9Q-1 17 16 31Q33 17 30 9Q26 -2 16 9Z', 'M5 11Q7 5 12 9L8 11L6 16Z'],
    banner: ['M5 1H8V31H5Z M8 4Q15 0 28 5L24 10L28 15Q20 11 8 16Z', 'M13 5L18 4L22 8L17 12Z'],
    gate: [
        'M1 29V9H5V5H8V9H12V4H15V9H18V4H21V9H25V5H28V9H31V29H21V20Q16 12 11 20V29Z',
        'M3 13H29V15H3Z M3 23H8V25H3Z M24 23H29V25H24Z'
    ],
    crown: ['M1 7L10 14L16 2L22 14L31 7L26 26H6Z M6 28H26V31H6Z', 'M16 12L20 18L16 23L12 18Z'],
    shield: ['M16 1L29 6V15Q28 25 16 31Q3 25 3 15V6Z', 'M16 5L25 8V15Q24 22 16 27Z'],
    hook: [
        'M3 28L17 13L21 4L29 1L26 9L23 9L21 14Q28 17 31 10Q31 22 20 20L16 18L6 31Z',
        'M17 15L22 6L26 4L20 15Z'
    ],
    talisman: [
        'M9 1L25 4L21 31L5 28Z',
        'M12 6L21 7L20 10L17 11L19 14L14 18L17 20L10 25L13 19L10 17L15 13L12 11Z'
    ],
    flame: [
        'M15 31Q-2 28 5 16L9 10L10 16Q17 9 18 0Q26 9 23 17L28 12Q36 28 18 31Z',
        'M15 29Q9 25 13 20L15 22L19 13Q24 25 15 29Z'
    ],
    armor: [
        'M4 7L10 2Q16 12 22 2L28 7L31 14L25 18L23 30L16 27L9 30L7 18L1 14Z',
        'M8 11L16 16L24 11L22 17L16 21L10 17Z'
    ],
    moon: [
        'M23 1Q11 7 16 17Q21 25 31 21Q24 34 11 29Q-1 23 3 12Q7 2 23 1Z',
        'M5 16Q5 26 17 28Q7 29 5 21Z'
    ],
    flower: [
        'M16 1Q22 6 20 11Q28 7 30 13Q30 21 23 23Q21 31 15 31Q9 29 8 24Q1 21 2 13Q5 6 12 11Q10 6 16 1Z',
        'M16 12L21 17L16 22L11 17Z'
    ],
    scales: ['M15 3H17V28H24V31H8V28H15V9L2 11V8L29 4V7L17 9Z', 'M5 11L10 20H1Z M26 8L31 17H21Z'],
    sheath: ['M4 28L23 5L28 8L9 30L4 31Z', 'M19 9L23 4L29 8L25 13Z'],
    gem: ['M16 1L29 16L16 31L3 16Z', 'M16 5L24 16H16L13 25L8 16Z'],
    fan: [
        'M2 11Q16 -3 30 11L18 27L16 31L14 27Z',
        'M5 11L15 22L9 8Z M15 6L16 22L18 6Z M23 9L17 23L27 11Z'
    ],
    roof: [
        'M1 15Q11 10 16 3Q22 11 31 15L30 18H26V29H20V20H12V29H6V18H2Z',
        'M5 15L16 7L26 15H22L16 11L10 15Z'
    ],
    tent: ['M1 28L14 7V1H17V3L25 4L17 7L31 28H21L16 19L11 28Z', 'M15 10L7 26H10L16 17L22 26H25Z']
};

export function buildSkillProp(name, color, cache) {
    let mold = cache.geometry.get(name);
    if (!mold) {
        const paths = molds[name];
        const svg =
            '<svg xmlns="http://www.w3.org/2000/svg">' +
            paths.map((d) => '<path d="' + d + '"/>').join('') +
            '</svg>';
        mold = new SVGLoader().parse(svg).paths.map((path, i) => {
            const model = new THREE.ExtrudeGeometry(path.toShapes(), {
                depth: i ? 0.44 : 1.65,
                bevelThickness: 0.4,
                bevelSize: 0.42,
                bevelSegments: 3,
                curveSegments: 10
            });
            // 沿斜向压出明暗切面，刃面与侧壁在暗色牌桌上仍能分辨。
            const points = model.getAttribute('position');
            const colors = new Float32Array(points.count * 3);
            for (let j = 0; j < points.count; j++) {
                const diagonal = (points.getX(j) + 0.72 * points.getY(j)) / 54;
                const sheen = Math.abs(diagonal - 0.48);
                const value = Math.min(1, 0.48 + 0.42 * diagonal + Math.max(0, 0.45 - 2.9 * sheen));
                colors.fill(value, j * 3, j * 3 + 3);
            }
            model.setAttribute('color', new THREE.BufferAttribute(colors, 3));
            model.translate(-16, -16, i ? 2.05 : -0.2);
            return model;
        });
        cache.geometry.set(name, mold);
    }
    function metal(tint) {
        if (!cache.material.has(tint))
            cache.material.set(
                tint,
                new THREE.MeshStandardMaterial({
                    color: tint,
                    vertexColors: true,
                    emissive: tint,
                    emissiveIntensity: 0.24,
                    roughness: 0.48,
                    metalness: 0.24
                })
            );
        return cache.material.get(tint);
    }
    const actor = new THREE.Group();
    const enamel = new THREE.Mesh(mold[0], [metal(color), metal('#2d4759')]);
    const inlay = new THREE.Mesh(mold[1], metal('#fff0c0'));
    for (const part of [enamel, inlay]) {
        part.scale.set(0.074, -0.074, 0.09);
        actor.add(part);
    }
    return actor;
}
