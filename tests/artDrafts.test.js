import test from 'node:test';
import assert from 'node:assert/strict';

import { usePaintHistory } from '../src/hooks/usePaintHistory.js';
import { saveDraft, readDrafts } from '../src/services/learning/artDrafts.js';

test('草稿按内置画纸隔离，忽略非法颜色、尺寸和用户上传', () => {
    const memory = new Map();
    globalThis.localStorage = {
        getItem: (key) => memory.get(key) ?? null,
        setItem: (key, value) => memory.set(key, value),
        removeItem: (key) => memory.delete(key)
    };
    const sheets = [
        { id: 'fish', regions: [1, 2] },
        { id: 'car', regions: [1] }
    ];
    saveDraft('fish', [null, '#fab456']);
    saveDraft('car', ['url(#pattern)']);
    saveDraft('blank', [12, 0, 0, 255]);
    assert.equal(saveDraft('upload', ['#345321']), false);
    assert.deepEqual(readDrafts(sheets).drafts, { fish: [null, '#fab456'] });
    const pixels = Array(2560).fill(255);
    saveDraft('blank', pixels);
    memory.set('taotao.learn.art.v1.car', '{');
    assert.equal(readDrafts(sheets).selected, 'blank');
    assert.deepEqual(readDrafts(sheets).drafts.blank, pixels);
    saveDraft('blank', []);
    assert.equal(readDrafts(sheets).drafts.blank, undefined);
});

test('历史上限为45笔，撤销后另画一笔会丢弃旧分支', () => {
    let value = 0;
    const editor = usePaintHistory((previous) => {
        const next = value;
        value = previous;
        return next;
    });
    for (let i = 0; i < 50; i++) {
        editor.remember(value);
        value++;
    }
    assert.equal(editor.history.length, 45);
    editor.undo();
    editor.undo();
    assert.equal(value, 48);
    editor.redo();
    assert.equal(value, 49);
    editor.remember(value);
    value = 70;
    editor.redo();
    assert.equal(value, 70);
    editor.reset();
    assert.equal(editor.history.length, 0);
    assert.equal(editor.future.length, 0);
});
