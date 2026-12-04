import { SaxesParser } from 'saxes';

import { CORE, MATERIAL, PRODUCTION, UNIT_SCALE } from '../config/format.js';

// SAX 按块读取，网格不生成 XML 节点树；关闭标签也用于维护元数据的作用域。
export function readXml(bytes, open, close, onPercent) {
    const parser = new SaxesParser({ xmlns: true });
    parser.on('doctype', () => {
        throw new Error('3MF XML 不支持 DTD');
    });
    parser.on('opentag', open);
    if (close) parser.on('closetag', close);
    const decoder = new TextDecoder('utf-8', { fatal: true });
    let lastPercent = -1;
    for (let offset = 0; offset < bytes.length; offset += 65536) {
        const end = Math.min(offset + 65536, bytes.length);
        parser.write(decoder.decode(bytes.subarray(offset, end), { stream: true }));
        if (onPercent) {
            const percent = Math.floor((100 * end) / bytes.length);
            if (lastPercent !== percent) onPercent(percent);
            lastPercent = percent;
        }
    }
    parser.write(decoder.decode()).close();
}

export function attr(tag, key) {
    return tag.attributes[key]?.value;
}

function number(value) {
    if (!value?.trim() || !Number.isFinite(Number(value))) throw new Error('模型含无效数值');
    return Number(value);
}

function index(value) {
    const result = number(value);
    if (!Number.isSafeInteger(result) || result < 0) throw new Error('无效的模型索引');
    return result;
}

function reference(tag, scale) {
    const source = attr(tag, 'transform');
    let matrix;
    if (source !== undefined) {
        const values = source.trim().split(/\s+/).map(number);
        if (values.length !== 12) throw new Error('3MF 变换矩阵需要 12 个数值');
        const [a, b, c, d, e, f, g, h, i, x, y, z] = values;
        matrix = [a, b, c, 0, d, e, f, 0, g, h, i, 0, x * scale, y * scale, z * scale, 1];
    }
    const path = Object.values(tag.attributes).find(
        (a) => a.uri === PRODUCTION && a.local === 'path'
    );
    return { id: attr(tag, 'objectid'), path: path?.value, matrix };
}

export function readModel(bytes, onPercent) {
    const objects = new Map();
    const properties = new Map();
    const build = [];
    let scale, object, colors;
    readXml(
        bytes,
        (tag) => {
            const name = tag.local;
            if (
                (tag.uri === MATERIAL && name === 'colorgroup') ||
                (tag.uri === CORE && name === 'basematerials')
            ) {
                colors = [];
                properties.set(attr(tag, 'id'), colors);
                return;
            }
            if (
                colors &&
                ((tag.uri === MATERIAL && name === 'color') ||
                    (tag.uri === CORE && name === 'base'))
            ) {
                colors.push(attr(tag, 'color') ?? attr(tag, 'displaycolor'));
                return;
            }
            if (tag.uri !== CORE) return;
            switch (name) {
                case 'model':
                    scale = UNIT_SCALE.get(attr(tag, 'unit') ?? 'millimeter');
                    if (!scale) throw new Error('不支持的 3MF 长度单位');
                    for (const prefix of (attr(tag, 'requiredextensions') || '')
                        .trim()
                        .split(/\s+/)
                        .filter(Boolean)) {
                        if (![PRODUCTION, MATERIAL].includes(tag.ns[prefix])) {
                            throw new Error('不支持的 3MF 必需扩展：' + prefix);
                        }
                    }
                    break;
                case 'object': {
                    const id = attr(tag, 'id');
                    if (!id || objects.has(id)) throw new Error('对象 ID 缺失或重复');
                    object = {
                        id,
                        name: attr(tag, 'name'),
                        pid: attr(tag, 'pid'),
                        pindex: attr(tag, 'pindex'),
                        components: []
                    };
                    objects.set(id, object);
                    break;
                }
                case 'mesh':
                    if (!object) throw new Error('3MF 网格缺少所属对象');
                    object.mesh = {
                        positions: [],
                        indices: [],
                        paint: new Map(),
                        styles: new Map()
                    };
                    break;
                case 'vertex':
                    if (!object?.mesh) throw new Error('3MF 顶点缺少所属网格');
                    for (const axis of ['x', 'y', 'z'])
                        object.mesh.positions.push(number(attr(tag, axis)) * scale);
                    break;
                case 'triangle': {
                    const mesh = object?.mesh;
                    if (!mesh) throw new Error('3MF 三角面缺少所属网格');
                    const face = mesh.indices.length / 3;
                    for (const key of ['v1', 'v2', 'v3']) mesh.indices.push(index(attr(tag, key)));
                    const paint =
                        attr(tag, 'paint_color') ??
                        Object.values(tag.attributes).find((a) => a.local === 'mmu_segmentation')
                            ?.value;
                    if (paint) mesh.paint.set(face, paint);
                    if (
                        tag.attributes.pid ||
                        tag.attributes.p1 ||
                        tag.attributes.p2 ||
                        tag.attributes.p3
                    ) {
                        mesh.styles.set(
                            face,
                            ['pid', 'p1', 'p2', 'p3'].map((key) => attr(tag, key))
                        );
                    }
                    break;
                }
                case 'component':
                    if (!object) throw new Error('3MF 组件引用缺少所属对象');
                    object.components.push(reference(tag, scale));
                    break;
                case 'item':
                    build.push(reference(tag, scale));
                    break;
            }
        },
        (tag) => {
            if (tag.uri === CORE && tag.local === 'object') object = null;
            if (tag.local === 'colorgroup' || tag.local === 'basematerials') colors = null;
        },
        onPercent
    );
    if (!scale) throw new Error('缺少 3MF 模型根元素');
    return { objects, properties, build };
}
