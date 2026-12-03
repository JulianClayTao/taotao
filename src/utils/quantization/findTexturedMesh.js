export function findTexturedMesh(scene) {
    let result = null;
    scene.traverse((child) => {
        if (result || !child.isMesh || !child.material) return;
        const materials = Array.isArray(child.material) ? child.material : [child.material];
        const material = materials.find((m) => m?.map);
        if (material) result = { mesh: child, texture: material.map };
    });
    return result;
}
