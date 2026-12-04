import test from 'node:test';
import assert from 'node:assert/strict';
import { strToU8, zipSync } from 'three/addons/libs/fflate.module.js';

import { CORE, MATERIAL } from '../src/utils/threeMf/config/format.js';
import { readPackage } from '../src/utils/threeMf/io/readPackage.js';
import { writePackage } from '../src/utils/threeMf/io/writePackage.js';
import { meshBatches } from '../src/utils/threeMf/preview/meshBatches.js';

const production = 'http://schemas.microsoft.com/3dmanufacturing/production/2015/06';
const vertices =
    '<vertices><vertex x="0" y="0" z="0"/><vertex x="1" y="0" z="0"/><vertex x="0" y="1" z="0"/></vertices>';
const face = '<triangle v1="0" v2="1" v3="2"';
const build = '<build><item objectid="1"/></build>';

function archive(parts) {
    return zipSync(
        Object.fromEntries(Object.entries(parts).map(([name, xml]) => [name, strToU8(xml)]))
    );
}

function meshObject(triangle, properties = '') {
    return `<object id="1" ${properties}><mesh>${vertices}<triangles>${triangle}/></triangles></mesh></object>`;
}

test('预览按完整三角面分块，保留跨块法线、单色透明度与逐顶点颜色', () => {
    const red = 0xff000080;
    const green = 0x00ff00ff;
    const mesh = {
        positions: new Float64Array([0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1]),
        indices: new Uint32Array([0, 1, 2, 0, 3, 1]),
        colors: new Uint32Array([red, red, red, red, green, red])
    };
    for (const knit of [false, true]) {
        const palette = new Map();
        const [first, second] = meshBatches(mesh, palette, knit, 1);
        const [whole] = meshBatches(mesh, new Map(), knit);
        assert.deepEqual([...first.points, ...second.points], [...whole.points]);
        assert.deepEqual([...first.normals, ...second.normals], [...whole.normals]);
        assert.equal(first.rgba, red);
        assert.equal(first.shades, null);
        assert.equal(first.transparent, true);
        assert.equal(second.transparent, true);
        assert.deepEqual(second.shades, whole.shades.subarray(12));
        assert.deepEqual([...palette.keys()], [red, green]);
    }
});

test('包关系、跨部件局部 ID、非毫米单位、嵌套实例和渐变颜色可往返', () => {
    const document = readPackage(
        archive({
            '_rels/.rels':
                '<Relationships><Relationship Type="http://schemas.microsoft.com/3dmanufacturing/2013/01/3dmodel" Target="/Parts/root.model"/></Relationships>',
            'Parts/root.model': `<model xmlns="${CORE}" xmlns:prod="${production}" requiredextensions="prod" unit="inch">
            <resources><object id="1"><components><component prod:path="../Meshes/m.model" objectid="1" transform="1 0 0 0 1 0 0 0 1 0 1 0"/></components></object></resources>
            <build><item objectid="1" transform="1 0 0 0 1 0 0 0 1 2 0 0"/><item objectid="1"/></build></model>`,
            'Meshes/m.model': `<model xmlns="${CORE}" xmlns:mat="${MATERIAL}" unit="centimeter"><resources>
            <mat:colorgroup id="2"><mat:color color="#ff000080"/><mat:color color="#00ff00"/><mat:color color="#0000ff"/></mat:colorgroup>
            ${meshObject(face + ' p2="1" p3="2"', 'pid="2" pindex="0"')}</resources><build/></model>`
        })
    );
    assert.equal(document.meshes.length, 1);
    const mesh = document.meshes[0];
    assert.deepEqual([...mesh.positions], [0, 0, 0, 10, 0, 0, 0, 10, 0]);
    assert.deepEqual([...mesh.colors], [0xff000080, 0x00ff00ff, 0x0000ffff]);
    assert.deepEqual(
        document.instances.map(({ matrix }) => matrix.slice(12, 15)),
        [
            [50.8, 25.4, 0],
            [0, 25.4, 0]
        ]
    );
    assert.deepEqual(readPackage(writePackage(document)), document);
});

test('paint_color 按指定边和子节点顺序切分，并保持相邻面的连接', () => {
    const pair = vertices.replace('</vertices>', '<vertex x="1" y="1" z="0"/></vertices>');
    const document = readPackage(
        archive({
            '3D/3dmodel.model': `<model xmlns="${CORE}"><resources><object id="1"><mesh>${pair}<triangles>
            ${face} paint_color="841"/><triangle v1="1" v2="3" v3="2"/></triangles></mesh></object></resources>${build}</model>`,
            'Metadata/project_settings.config': '{"filament_colour":["#ff0000","#00ff00"]}',
            'Metadata/model_settings.config':
                '<config><object id="1"><metadata key="extruder" value="2"/></object></config>'
        })
    );
    const mesh = document.meshes[0];
    assert.deepEqual([...mesh.positions.slice(12)], [0.5, 0.5, 0]);
    assert.equal(mesh.indices.length, 12);
    const red = [...mesh.indices].filter((_, i) => mesh.colors[i] === 0xff0000ff);
    assert.deepEqual(red, [4, 2, 0]);
    assert.equal(mesh.colors.filter((c) => c === 0x00ff00ff).length, 9);
    const roundtrip = readPackage(writePackage(document)).meshes[0];
    assert.deepEqual(roundtrip.indices, mesh.indices);
    assert.deepEqual(roundtrip.colors, mesh.colors);
});

test('MakeNow 实体槽和虚拟槽按声明顺序解析，默认耗材和逐面颜色可往返', () => {
    const triangles = [face + '/>', face + ' paint_color="3C"/>', face + ' paint_color="4"/>'];
    const settings = {
        filament_colour: ['#ff0000', '#00ff00', '#0000ff', '#ffffff'],
        mixed_filament_definitions:
            '1,2,1,1,75,0,g,w,m2,d0,o0,u9,c,p0,e0,i0;' +
            '1,2,1,1,50,0,g1|2|3,w10/30/60,m0,d0,o0,u2,c,p0,e0,i0'
    };
    const parts = {
        '3D/3dmodel.model': `<model xmlns="${CORE}"><resources><object id="1"><mesh>${vertices}<triangles>${triangles.join('')}</triangles></mesh></object></resources>${build}</model>`,
        'Metadata/model_settings.config':
            '<config><object id="1"><metadata key="extruder" value="5"/></object></config>',
        'Metadata/project_settings.config': JSON.stringify(settings)
    };
    const document = readPackage(archive(parts));
    const expected = [0x40bf00ff, 0x1a4d99ff, 0xff0000ff].flatMap((color) => Array(3).fill(color));
    assert.deepEqual([...document.meshes[0].colors], expected);
    assert.deepEqual(readPackage(writePackage(document)), document);

    settings.mixed_filament_definitions = '1,7,1,1,75,0,g,w,m2';
    parts['Metadata/project_settings.config'] = JSON.stringify(settings);
    assert.throws(() => readPackage(archive(parts)), /无效的实体耗材槽/);
});

test('Core 基础材质与无涂色网格独立于切片器工程配置', () => {
    const document = readPackage(
        archive({
            '3D/3dmodel.model': `<model xmlns="${CORE}"><resources><basematerials id="2"><base name="clay" displaycolor="#904020"/></basematerials>
            ${meshObject(face, 'pid="2" pindex="0"')}</resources>${build}</model>`
        })
    );
    assert.deepEqual([...document.meshes[0].colors], Array(3).fill(0x904020ff));
});

test('循环组件引用和残缺的涂色树返回明确错误', () => {
    const parse = (object) =>
        readPackage(
            archive({
                '3D/3dmodel.model': `<model xmlns="${CORE}"><resources>${object}</resources>${build}</model>`
            })
        );
    assert.throws(
        () => parse('<object id="1"><components><component objectid="1"/></components></object>'),
        /循环引用/
    );
    assert.throws(() => parse(meshObject(face + ' paint_color="1"')), /编码不完整/);
});
