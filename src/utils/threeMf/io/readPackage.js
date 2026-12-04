import { Matrix4 } from 'three';
import { strFromU8, unzipSync } from 'three/addons/libs/fflate.module.js';

import { attr, readXml, readModel } from './modelXml.js';
import { rgba, buildMesh } from './paintMesh.js';
import { MODEL_PART, RELATIONSHIPS_PART } from '../config/format.js';
import { filamentPalette } from './filamentPalette.js';

const SETTINGS_PARTS = new Set([
    RELATIONSHIPS_PART,
    'metadata/slic3r_pe.config',
    'metadata/model_settings.config',
    'metadata/project_settings.config'
]);

// 引用相对于所属 XML 部件解析。只在压缩包内查找，不请求外部 URL。
function resolvePart(owner, target) {
    if (!target || /^(\w+:|\/\/)/.test(target)) throw new Error('无效的 3MF 部件路径：' + target);
    const parts = target.startsWith('/') ? [] : owner.split('/').slice(0, -1);
    for (const segment of target.replaceAll('\\', '/').split('/')) {
        if (!segment || segment === '.') continue;
        if (segment === '..') {
            if (!parts.length) throw new Error('3MF 部件路径越界');
            parts.pop();
        } else parts.push(segment);
    }
    return parts.join('/').toLowerCase();
}

function slicerSettings(parts) {
    const project = parts.get('metadata/project_settings.config');
    const config = project ? JSON.parse(strFromU8(project).replace(/^\uFEFF/, '')) : {};
    if (!config || typeof config !== 'object' || Array.isArray(config)) {
        throw new Error('3MF 工程设置应为 JSON 对象');
    }
    let palette = config.filament_colour;
    if (palette != null && !Array.isArray(palette)) {
        throw new Error('3MF 耗材色表应为数组');
    }
    const prusaConfig = parts.get('metadata/slic3r_pe.config');
    if (!palette?.length && prusaConfig) {
        const match = strFromU8(prusaConfig).match(/^\s*;?\s*filament_colour\s*=\s*([^\r\n]+)/im);
        palette = match?.[1].trim().split(';');
    }
    const physical = (palette ?? []).map((color) => (color ? rgba(color) : undefined));
    const colorAt = filamentPalette(physical, config.mixed_filament_definitions);
    const objects = new Map();
    const metadata = parts.get('metadata/model_settings.config');
    if (!metadata) return { colorAt, objects };
    let object, part;
    readXml(
        metadata,
        (tag) => {
            if (tag.local === 'object') {
                object = { parts: new Map() };
                objects.set(attr(tag, 'id'), object);
            } else if (tag.local === 'part' && object) {
                part = {};
                object.parts.set(attr(tag, 'id'), part);
            } else if (tag.local === 'metadata' && object) {
                const target = part ?? object;
                if (attr(tag, 'key') === 'name') target.name = attr(tag, 'value');
                if (attr(tag, 'key') === 'extruder') target.slot = Number(attr(tag, 'value'));
            }
        },
        (tag) => {
            if (tag.local === 'part') part = null;
            if (tag.local === 'object') object = null;
        }
    );
    return { colorAt, objects };
}

export function readPackage(bytes, report) {
    let totalSize = 0;
    const files = unzipSync(bytes, {
        filter(entry) {
            const name = entry.name.toLowerCase();
            if (!name.endsWith('.model') && !SETTINGS_PARTS.has(name)) return false;
            totalSize += entry.originalSize;
            if (totalSize > 512 * 1024 * 1024) throw new Error('模型解压后超过 512 MB');
            return true;
        }
    });
    const parts = new Map(
        Object.entries(files).map(([name, data]) => [resolvePart('', name), data])
    );
    let root;
    const rels = parts.get(RELATIONSHIPS_PART);
    if (rels) {
        readXml(rels, (tag) => {
            if (
                tag.local === 'Relationship' &&
                attr(tag, 'Type')?.endsWith('/3dmodel') &&
                attr(tag, 'TargetMode') !== 'External'
            ) {
                root ??= resolvePart('', attr(tag, 'Target'));
            }
        });
    }
    root ??= MODEL_PART.toLowerCase();
    const models = new Map(),
        meshIds = new Map();
    const meshes = [],
        instances = [];
    const settings = slicerSettings(parts);

    function model(path) {
        if (!models.has(path)) {
            const bytes = parts.get(path);
            if (!bytes) throw new Error('找不到模型部件：' + path);
            const stage = '解析部件 · ' + path.split('/').pop();
            models.set(path, readModel(bytes, report && ((percent) => report(stage, percent))));
            report?.('组装几何与颜色');
        }
        return models.get(path);
    }

    const ancestors = new Set();

    function visit(owner, ref, parent, settingsObject, inheritedSlot) {
        const path = ref.path ? resolvePart(owner, ref.path) : owner;
        const source = model(path);
        const object = source.objects.get(ref.id);
        const key = path + '#' + ref.id;
        if (!object) throw new Error('找不到模型对象：' + key);
        if (ancestors.has(key)) throw new Error('模型组件存在循环引用：' + key);
        const matrix = ref.matrix
            ? parent.clone().multiply(new Matrix4().fromArray(ref.matrix))
            : parent;
        const part = settingsObject?.parts.get(ref.id);
        const slot = part?.slot || inheritedSlot;
        if (object.mesh) {
            const variant = key + ':' + slot;
            if (!meshIds.has(variant)) {
                meshIds.set(variant, meshes.length);
                meshes.push(buildMesh(object, source.properties, settings.colorAt, slot));
            }
            instances.push({
                mesh: meshIds.get(variant),
                matrix: matrix.toArray(),
                name: part?.name || object.name || settingsObject?.name || 'Object ' + ref.id
            });
        } else {
            if (!object.components.length) throw new Error('对象缺少网格或组件：' + key);
            ancestors.add(key);
            for (const component of object.components)
                visit(path, component, matrix, settingsObject, slot);
            ancestors.delete(key);
        }
    }

    for (const item of model(root).build) {
        const settingsObject = settings.objects.get(item.id);
        visit(root, item, new Matrix4(), settingsObject, settingsObject?.slot || 1);
    }
    if (!instances.length) throw new Error('3MF 的 build 中没有可显示的实例');
    return { meshes, instances };
}
