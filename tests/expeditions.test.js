import test from 'node:test';
import assert from 'node:assert/strict';

import { trash, waters, creatures, oceanModes } from '../src/config/explore/ocean.js';
import { layers, organs, bodyModes } from '../src/config/explore/anatomy.js';
import { eras, bones, dinosaurs, fossilModes } from '../src/config/explore/fossils.js';
import { saveYear } from '../src/services/learning/years.js';
import { readPassport, readShowcase, saveShowcase } from '../src/services/learning/passport.js';
import { readLesson, saveLesson } from '../src/services/learning/lessonLog.js';
import { exploreChapters } from '../src/utils/learning/explore/chapters.js';
import { buildBody } from '../src/utils/learning/explore/bodyShape.js';

function installStorage(t) {
    const previous = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
    const values = new Map();
    Object.defineProperty(globalThis, 'localStorage', {
        configurable: true,
        value: {
            getItem: (key) => values.get(key) ?? null,
            setItem: (key, value) => values.set(key, value)
        }
    });
    t.after(() => {
        if (previous) Object.defineProperty(globalThis, 'localStorage', previous);
        else delete globalThis.localStorage;
    });
    return values;
}

test('新三馆共 270 关，不同起始年级共享题目与进度键', () => {
    for (const modes of [fossilModes, bodyModes, oceanModes]) {
        const base = exploreChapters(modes, 0);
        assert.equal(base.length, 9);
        for (const chapter of base) {
            assert.equal(new Set(chapter.keys).size, 10);
            assert.equal(chapter.tasks.length, 10);
            for (const task of chapter.tasks) {
                assert.equal(task.level, chapter.level);
                assert.ok(task.title && task.hint && task.prompt);
            }
        }
        for (const [level, year] of [0, 2, 5].entries()) {
            const groups = exploreChapters(modes, year);
            assert.equal(groups[0].level, level);
            for (const chapter of groups) {
                assert.deepEqual(chapter.keys, base.find((g) => g.id === chapter.id).keys);
            }
        }
    }
});

test('每种恐龙可挖掘、拼装、归档，标本特征与时代线索可区分', () => {
    assert.equal(new Set(dinosaurs.map((d) => d.name)).size, 30);
    for (const mode of fossilModes) {
        assert.deepEqual(
            mode.rounds.flat().map((t) => t.specimen),
            dinosaurs
        );
        for (const { specimen, choices, parts, level } of mode.rounds.flat()) {
            assert.ok(eras[specimen.era] && specimen.clue && specimen.fact);
            if (parts) {
                assert.equal(parts.length, [3, 4, 6][level]);
                assert.equal(new Set(parts).size, parts.length);
                assert.ok(parts.every((id) => bones[id]));
                continue;
            }
            assert.equal(new Set(choices).size, level + 3);
            assert.ok(choices.includes(specimen));
            if (mode.id === 'era')
                assert.equal(choices.filter((v) => v.era === specimen.era).length, 1);
        }
    }
});

test('三层人体模型的可拾取部件与器官清单一致', () => {
    assert.equal(organs.length, 15);
    for (const layer of layers.keys()) {
        const { model, parts } = buildBody(layer);
        const ids = organs.filter((o) => o.layer === layer).map((o) => o.id);
        assert.deepEqual(new Set(parts.keys()), new Set(ids));
        for (const [id, meshes] of parts) {
            assert.ok(meshes.length);
            for (const mesh of meshes) {
                assert.ok(mesh.isMesh && mesh.parent === model);
                assert.equal(mesh.userData.organ, id);
            }
        }
    }
});

test('体内路线能按序点完，实验目标能用整数步长达到', () => {
    const [, travel, experiments] = bodyModes;
    for (const { order, choices, level } of travel.rounds.flat()) {
        assert.equal(new Set(choices).size, order.length + Number(level > 0));
        assert.ok(order.every((step) => choices.includes(step)));
    }
    for (const { unit, organ, value, initial, each, target } of experiments.rounds.flat()) {
        assert.ok(organ.fact);
        assert.ok(value > initial && value <= unit.limit);
        assert.equal(target / each, value);
    }
});

test('潜艇能到达五个深度带，探照目标形态唯一，回收不会误收动物', () => {
    const [dive, light, reef] = oceanModes;
    assert.equal(new Set(creatures.map((v) => v.name)).size, 30);
    const zones = new Set();
    for (const { animal, start } of dive.rounds.flat()) {
        const depth = animal.depth;
        assert.ok(depth > start);
        assert.equal((depth - start) % 10, 0);
        zones.add(waters.findLast(([, min]) => depth >= min));
    }
    assert.deepEqual(zones, new Set(waters));
    for (const { level, options, animal } of light.rounds.flat()) {
        assert.equal(new Set(options.map((v) => v.shape)).size, level + 3);
        assert.ok(options.includes(animal));
    }
    for (const { options, targets, level, animal } of reef.rounds.flat()) {
        assert.ok(options.includes(animal));
        assert.equal(new Set(options).size, options.length);
        assert.equal(targets.length, 1 + level);
        assert.ok(targets.every((v) => trash.includes(v) && options.includes(v)));
        if (level < 2)
            assert.deepEqual(
                options.filter((v) => trash.includes(v)),
                targets
            );
    }
});

test('护照按年级引导，兼容原有星章，多个玩法解锁同一张卡，展柜剔除无效收藏', (t) => {
    const storage = installStorage(t);
    saveYear('5');
    saveLesson('world', { sections: { 'find-0': { stars: ['无效题名'] } } });
    const halls = readPassport();
    assert.equal(
        halls.reduce((n, h) => n + h.total, 0),
        438
    );
    assert.equal(
        halls.reduce((n, h) => n + h.cards.length, 0),
        138
    );
    assert.ok(halls.every((h) => h.found === 0 && h.next.level === 2));
    const world = halls.find((h) => h.course === 'world').cards[0].link;
    saveLesson('world', {
        sections: { [world.chapter]: { stars: [world.key, world.key, '无效题名'] } }
    });
    const chapters = exploreChapters(fossilModes, 0);
    const { progress } = readLesson('fossil', chapters);
    for (const group of chapters.slice(0, 3)) progress.sections[group.id].stars.push(group.keys[0]);
    const live = readPassport('fossil', progress);
    const hall = live.find((h) => h.course === 'fossil');
    assert.equal(hall.count, 3);
    assert.equal(hall.found, 1);
    assert.equal(hall.recent, 'fossil-三角龙');
    assert.equal(live.find((h) => h.course === 'world').count, 1);
    assert.equal(readPassport()[0].count, 0);
    saveShowcase(['未知卡', hall.recent, hall.recent, 'fossil-霸王龙']);
    assert.deepEqual(readShowcase(hall.cards), [hall.recent]);
    for (const group of chapters) progress.sections[group.id].stars = group.keys;
    saveLesson('fossil', progress);
    const restored = readPassport()[0];
    assert.equal(restored.found, 30);
    assert.equal(restored.next, undefined);
    const ids = restored.cards.map((card) => card.id);
    saveShowcase(ids);
    assert.deepEqual(readShowcase(restored.cards), ids.slice(0, 6));
    storage.set('taotao.learn.showcase.v1', '{');
    assert.deepEqual(readShowcase(restored.cards), []);
});
