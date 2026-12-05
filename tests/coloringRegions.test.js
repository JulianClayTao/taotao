import test from 'node:test';
import assert from 'node:assert/strict';

import { coloringRegions } from '../src/utils/quantization/coloringRegions.js';

const palette = [
    [255, 245, 220],
    [45, 90, 80],
    [60, 100, 90]
];

test('标准底图去除杂点但保留主体，色板仅包含仍可涂的颜色', () => {
    const cells = new Uint8Array(48 * 48);
    for (let row = 12; row < 36; row++) cells.fill(1, row * 48 + 12, row * 48 + 36);
    cells[3] = 2;
    cells[20 * 48 + 20] = 2;
    const result = coloringRegions(cells, 48, palette);
    assert.equal(result.regions.length, 2);
    assert.equal(result.colors.length, 2);
    assert.equal(cells[3], 0);
    assert.equal(cells[20 * 48 + 20], 1);
    assert.match(result.regions[0][1], /Z M|ZM/);
    assert.equal(result.regions[1][1], 'M12 12L36 12L36 36L12 36Z');
});

test('保留细节时不跨对角连接，强合并时相同边长选颜色更近的一侧', () => {
    const cells = new Uint8Array(48 * 48);
    cells.fill(1, 48 * 24);
    cells.fill(2, 48 * 23 + 16, 48 * 23 + 26);
    cells.fill(2, 48 * 24 + 16, 48 * 24 + 26);
    const fine = coloringRegions(cells.slice(), 48, palette, 'standard');
    assert.equal(fine.regions.length, 3);
    const large = coloringRegions(cells, 48, palette, 'large');
    assert.equal(large.regions.length, 2);
    assert.equal(cells[48 * 23 + 18], 1);
    const diagonal = coloringRegions(Uint8Array.from([0, 1, 1, 0]), 2, palette, 'detail');
    assert.equal(diagonal.regions.length, 4);
});

test('全是碎块也能归并，单格画布有完整外轮廓', () => {
    const cells = Uint8Array.from(
        { length: 48 * 48 },
        (_, index) => (index + Math.floor(index / 48)) % 2
    );
    const raw = coloringRegions(cells.slice(), 48, palette, 'detail');
    const merged = coloringRegions(cells, 48, palette, 'large');
    assert.equal(raw.regions.length, cells.length);
    assert.ok(merged.regions.length <= Math.floor(cells.length / Math.ceil(cells.length / 70)));
    const one = coloringRegions(Uint8Array.of(0), 1, palette);
    assert.equal(one.detail, 'M0 0L1 0L1 1L0 1Z');
});
