import { Matrix4 } from 'three';
import test from 'node:test';
import init from 'manifold-3d';
import assert from 'node:assert/strict';

import { readStl } from '../src/utils/threeMf/io/readStl.js';
import { knitDocument } from '../src/utils/threeMf/knit/geometry.js';
import { readPackage } from '../src/utils/threeMf/io/readPackage.js';
import { writePackage } from '../src/utils/threeMf/io/writePackage.js';

const kernel = await init();
kernel.setup();
const options = { pitch: 4, relief: 0.7 };

function documentFor(solid) {
    const mesh = solid.getMesh();
    const colors = new Uint32Array(mesh.triVerts.length).fill(0xbf754aff);
    colors.fill(0x3399ffff, 0, 3);
    return {
        meshes: [
            {
                positions: mesh.vertProperties,
                indices: mesh.triVerts,
                colors,
                sourceFaces: mesh.numTri
            }
        ],
        instances: [{ mesh: 0, name: 'sample', matrix: new Matrix4().toArray() }]
    };
}

function solidFromMesh({ positions, indices }) {
    return new kernel.Manifold(
        new kernel.Mesh({
            numProp: 3,
            vertProperties: Float32Array.from(positions),
            triVerts: indices
        })
    );
}

test('封闭立方体生成实体针纹，保持底面、颜色、镜像实例和导出网格', () => {
    const cube = kernel.Manifold.cube([10, 10, 10]);
    try {
        const source = documentFor(cube);
        source.instances[0].matrix = new Matrix4()
            .makeScale(-1, 2, 1)
            .setPosition(15, 7, 0)
            .toArray();
        const original = source.meshes[0].positions.slice();
        const result = knitDocument(kernel, source, options);
        const exported = readPackage(writePackage(result));
        const mesh = exported.meshes[0];
        assert.ok(mesh.indices.length > source.meshes[0].indices.length);
        assert.deepEqual(source.meshes[0].positions, original);
        assert.deepEqual(
            exported.instances[0].matrix,
            new Matrix4().makeTranslation(15, 7, 0).toArray()
        );
        assert.deepEqual(new Set(mesh.colors), new Set(source.meshes[0].colors));
        const solid = solidFromMesh(mesh);
        try {
            assert.equal(solid.status(), 'NoError');
            assert.equal(solid.boundingBox().min[2], 0);
            assert.ok(solid.volume() > 2000);
            const layer = solid.slice(5);
            try {
                assert.ok(layer.numVert() > 40);
            } finally {
                layer.delete();
            }
        } finally {
            solid.delete();
        }
    } finally {
        cube.delete();
    }
});

test('贯穿孔在针织后仍有内外两条切片轮廓', () => {
    const outer = kernel.Manifold.cylinder(8, 8, 8, 36);
    const bore = kernel.Manifold.cylinder(8, 4, 4, 36);
    const ring = outer.subtract(bore);
    try {
        const mesh = knitDocument(kernel, documentFor(ring), options).meshes[0];
        const solid = solidFromMesh(mesh);
        const layer = solid.slice(4);
        try {
            assert.equal(solid.genus(), 1);
            assert.equal(layer.toPolygons().length, 2);
        } finally {
            layer.delete();
            solid.delete();
        }
    } finally {
        ring.delete();
        outer.delete();
        bore.delete();
    }
});

test('开口 STL 和无效针距会终止转换', () => {
    const text =
        'solid open\nfacet normal 0 0 1\nouter loop\nvertex 0 0 0\nvertex 1 0 0\nvertex 0 1 0\nendloop\nendfacet\nendsolid open';
    const source = readStl(new TextEncoder().encode(text).buffer, 'open.stl');
    assert.throws(() => knitDocument(kernel, source, options));
    assert.throws(() => knitDocument(kernel, source, { ...options, pitch: 0 }), /针距/);
});
