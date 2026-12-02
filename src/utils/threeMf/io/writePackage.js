import { strToU8, zipSync } from 'three/addons/libs/fflate.module.js';

import { CORE, MATERIAL, MODEL_PART, RELATIONSHIPS_PART } from '../config/format.js';

const header = '<?xml version="1.0" encoding="UTF-8"?>';
const modelType = 'application/vnd.ms-package.3dmanufacturing-3dmodel+xml';
const relType = 'http://schemas.openxmlformats.org/package/2006/relationships';
const modelRel = 'http://schemas.microsoft.com/3dmanufacturing/2013/01/3dmodel';
const escapeXml = (text) =>
    text
        .replaceAll('&', '&amp;')
        .replaceAll('"', '&quot;')
        .replaceAll('<', '&lt;')
        .replaceAll('>', '&gt;');

// 颜色资源和几何在实例之间共享；矩阵直接写回 3MF 毫米/Z 向上坐标系。
export function writePackage({ meshes, instances }) {
    const palette = new Map();
    for (const mesh of meshes) {
        for (const color of mesh.colors) if (!palette.has(color)) palette.set(color, palette.size);
    }
    const chunks = [],
        lines = [];

    function line(text) {
        lines.push(text);
        if (lines.length === 4096) {
            chunks.push(lines.join('\n') + '\n');
            lines.length = 0;
        }
    }

    line(header);
    line(`<model xmlns="${CORE}" xmlns:m="${MATERIAL}" unit="millimeter" xml:lang="en-US">`);
    line('<resources><m:colorgroup id="1">');
    for (const color of palette.keys())
        line(`<m:color color="#${color.toString(16).padStart(8, '0')}"/>`);
    line('</m:colorgroup>');
    const names = new Map(instances.map((item) => [item.mesh, item.name]));
    meshes.forEach(({ positions, indices, colors }, mesh) => {
        line(
            `<object id="${mesh + 2}" type="model" name="${escapeXml(names.get(mesh))}" pid="1" pindex="0"><mesh><vertices>`
        );
        for (let i = 0; i < positions.length; i += 3) {
            line(`<vertex x="${positions[i]}" y="${positions[i + 1]}" z="${positions[i + 2]}"/>`);
        }
        line('</vertices><triangles>');
        for (let i = 0; i < indices.length; i += 3) {
            const p1 = palette.get(colors[i]);
            const other =
                colors[i] === colors[i + 1] && colors[i] === colors[i + 2]
                    ? ''
                    : ` p2="${palette.get(colors[i + 1])}" p3="${palette.get(colors[i + 2])}"`;
            line(
                `<triangle v1="${indices[i]}" v2="${indices[i + 1]}" v3="${indices[i + 2]}" pid="1" p1="${p1}"${other}/>`
            );
        }
        line('</triangles></mesh></object>');
    });
    line('</resources><build>');
    for (const item of instances) {
        const transform = item.matrix.filter((_, index) => index % 4 !== 3).join(' ');
        line(`<item objectid="${item.mesh + 2}" transform="${transform}"/>`);
    }
    line('</build></model>');
    chunks.push(lines.join('\n'));
    return zipSync(
        {
            '[Content_Types].xml': strToU8(
                header +
                    `<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="model" ContentType="${modelType}"/></Types>`
            ),
            [RELATIONSHIPS_PART]: strToU8(
                header +
                    `<Relationships xmlns="${relType}"><Relationship Id="model" Type="${modelRel}" Target="/${MODEL_PART}"/></Relationships>`
            ),
            [MODEL_PART]: strToU8(chunks.join(''))
        },
        { level: 6 }
    );
}
