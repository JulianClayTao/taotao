import { Box3, Sphere, ObjectLoader, TextureSource, BufferAttribute } from 'three';
import { deinterleaveGeometry } from 'three/addons/utils/BufferGeometryUtils.js';

import { packGeometry, unpackGeometry } from '../geometryPacket.js';

// 保留 Three.js 原有的层级、骨架和材质引用，顶点数组与位图直接移交给视口。
export function packScene(root, reuseBounds = false) {
    const meta = {
        geometries: {},
        materials: {},
        textures: {},
        images: {},
        shapes: {},
        skeletons: {},
        animations: {},
        nodes: {}
    };
    const geometries = {};
    const images = {};
    const bounds = {};
    const transfer = new Set();
    root.updateMatrixWorld(true);
    root.traverse((node) => {
        if (node.isSkinnedMesh || node.isInstancedMesh) {
            if (!reuseBounds || !node.boundingBox) node.computeBoundingBox();
            if (!reuseBounds || !node.boundingSphere) node.computeBoundingSphere();
            bounds[node.uuid] = {
                box: node.boundingBox.toJSON(),
                sphere: node.boundingSphere.toJSON()
            };
        }
        const geometry = node.geometry;
        if (geometry && !meta.geometries[geometry.uuid]) {
            deinterleaveGeometry(geometry);
            const packet = packGeometry(geometry, reuseBounds);
            for (const buffer of packet.transfer) transfer.add(buffer);
            const morphs = {};
            for (const [name, targets] of Object.entries(geometry.morphAttributes)) {
                morphs[name] = targets.map(({ name, array, itemSize, normalized }) => {
                    transfer.add(array.buffer);
                    return { name, array, itemSize, normalized };
                });
            }
            geometries[geometry.uuid] = {
                ...packet.result,
                morphs,
                relative: geometry.morphTargetsRelative
            };
            meta.geometries[geometry.uuid] = { uuid: geometry.uuid };
        }
        const materials = Array.isArray(node.material) ? node.material : [node.material];
        for (const material of materials) {
            if (!material) continue;
            for (const value of Object.values(material)) {
                if (!value?.isTexture) continue;
                const { uuid, data } = value.source;
                meta.images[uuid] = { uuid };
                images[uuid] = data;
                if (data instanceof ImageBitmap) transfer.add(data);
            }
        }
    });
    const { object } = root.toJSON(meta);
    return {
        result: {
            object,
            geometries,
            bounds,
            images,
            materials: Object.values(meta.materials),
            textures: Object.values(meta.textures),
            skeletons: Object.values(meta.skeletons),
            animations: Object.values(meta.animations)
        },
        transfer: [...transfer]
    };
}

export function unpackScene(packet) {
    const loader = new ObjectLoader();
    const geometries = {};
    for (const [id, data] of Object.entries(packet.geometries)) {
        const geometry = unpackGeometry(data);
        geometry.uuid = id;
        geometry.morphTargetsRelative = data.relative;
        for (const [name, targets] of Object.entries(data.morphs)) {
            geometry.morphAttributes[name] = targets.map((target) => {
                const attribute = new BufferAttribute(
                    target.array,
                    target.itemSize,
                    target.normalized
                );
                attribute.name = target.name;
                return attribute;
            });
        }
        geometries[id] = geometry;
    }
    const images = {};
    for (const [id, image] of Object.entries(packet.images)) images[id] = new TextureSource(image);
    const textures = loader.parseTextures(packet.textures, images);
    const materials = loader.parseMaterials(packet.materials, textures);
    const animations = loader.parseAnimations(packet.animations);
    const root = loader.parseObject(packet.object, geometries, materials, textures, animations);
    loader.bindSkeletons(root, loader.parseSkeletons(packet.skeletons, root));
    loader.bindLightTargets(root);
    root.traverse((node) => {
        const bounds = packet.bounds[node.uuid];
        if (!bounds) return;
        node.boundingBox = new Box3().fromJSON(bounds.box);
        node.boundingSphere = new Sphere().fromJSON(bounds.sphere);
    });
    return root;
}
