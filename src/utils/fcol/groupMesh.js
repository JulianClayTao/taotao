import * as THREE from 'three';

export function groupGeometry(modelRoot, scheme) {
    // 收集所有 Mesh
    const meshes = [];
    modelRoot.traverse((child) => {
        if (child.isMesh) meshes.push(child);
    });
    if (!meshes.length) throw new Error('模型中没有找到 Mesh');

    // 统计总面数
    modelRoot.updateWorldMatrix(true, true);
    let totalFaceCount = 0;
    const meshInfos = meshes.map((mesh) => {
        const geo = mesh.geometry.clone();
        geo.applyMatrix4(mesh.matrixWorld);

        const index = geo.getIndex();
        const position = geo.getAttribute('position');
        const faceCount = index ? index.count / 3 : position.count / 3;

        const info = { geometry: geo, faceCount };
        totalFaceCount += faceCount;
        return info;
    });

    if (scheme.faceIndices.length !== totalFaceCount) {
        throw new Error(
            `面数不匹配：FCOL 记录 ${scheme.faceIndices.length} 个面，模型共有 ${totalFaceCount} 个面（${meshes.length} 个 Mesh）`
        );
    }

    // 合并所有几何体的顶点属性
    const mergedPositions = [];
    const mergedNormals = [];
    const mergedUvs = [];
    let totalVertexCount = 0;

    for (const info of meshInfos) {
        const geo = info.geometry;
        const pos = geo.getAttribute('position');
        const nor = geo.getAttribute('normal');
        const uv = geo.getAttribute('uv');

        for (let i = 0; i < pos.count; i++) {
            mergedPositions.push(pos.getX(i), pos.getY(i), pos.getZ(i));
            if (nor) mergedNormals.push(nor.getX(i), nor.getY(i), nor.getZ(i));
            if (uv) mergedUvs.push(uv.getX(i), uv.getY(i));
        }
        info.vertexStartIndex = totalVertexCount;
        totalVertexCount += pos.count;
    }

    // 按颜色分桶收集三角面索引（考虑多 Mesh 的顶点偏移）
    const buckets = scheme.palette.map(() => []);
    let globalFaceIdx = 0;

    for (const info of meshInfos) {
        const geo = info.geometry;
        const index = geo.getIndex();
        const pos = geo.getAttribute('position');
        const faceCount = info.faceCount;
        const vOffset = info.vertexStartIndex;

        for (let f = 0; f < faceCount; f++) {
            const colorIdx = scheme.faceIndices[globalFaceIdx];
            globalFaceIdx++;

            if (colorIdx >= scheme.palette.length) continue;

            let i0, i1, i2;
            if (index) {
                i0 = index.getX(f * 3) + vOffset;
                i1 = index.getX(f * 3 + 1) + vOffset;
                i2 = index.getX(f * 3 + 2) + vOffset;
            } else {
                i0 = f * 3 + vOffset;
                i1 = f * 3 + 1 + vOffset;
                i2 = f * 3 + 2 + vOffset;
            }
            buckets[colorIdx].push(i0, i1, i2);
        }
    }

    // 构建合并后的几何体
    const mergedGeo = new THREE.BufferGeometry();
    mergedGeo.setAttribute('position', new THREE.Float32BufferAttribute(mergedPositions, 3));
    if (mergedNormals.length)
        mergedGeo.setAttribute('normal', new THREE.Float32BufferAttribute(mergedNormals, 3));
    if (mergedUvs.length)
        mergedGeo.setAttribute('uv', new THREE.Float32BufferAttribute(mergedUvs, 2));

    // 重建索引缓冲区 + geometry.groups
    const newIndices = [];
    buckets.forEach((indices, materialIndex) => {
        if (!indices.length) return;
        const start = newIndices.length;
        for (let i = 0; i < indices.length; i++) {
            newIndices.push(indices[i]);
        }
        mergedGeo.addGroup(start, indices.length, materialIndex);
    });
    mergedGeo.setIndex(newIndices);

    return mergedGeo;
}
