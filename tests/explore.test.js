import test from 'node:test';
import assert from 'node:assert/strict';

import { buildModes } from '../src/config/explore/site.js';
import { places, worldModes } from '../src/config/explore/atlas.js';
import { phases, planets, spaceModes } from '../src/config/explore/solar.js';
import { readLesson, saveLesson } from '../src/services/learning/lessonLog.js';
import { phasePath, orbitPointAt } from '../src/utils/learning/explore/orbits.js';
import { exploreChapters } from '../src/utils/learning/explore/chapters.js';
import {
    liftTest,
    beamTypes,
    slopeTest,
    bridgeTest,
    bridgeSections
} from '../src/utils/learning/explore/mechanics.js';

const courses = [worldModes, spaceModes, buildModes];

test('三馆九种玩法共 168 关，各难度的存档键稳定、关卡有题目和提示', () => {
    let total = 0;
    for (const modes of courses) {
        const chapters = exploreChapters(modes, 0);
        assert.equal(new Set(chapters.map((g) => g.id)).size, 9);
        for (const { keys, tasks } of chapters) {
            assert.ok(keys.length >= 6);
            assert.equal(new Set(keys).size, tasks.length);
            for (const task of tasks) assert.ok(task.prompt && task.hint && task.title);
            total += keys.length;
        }
    }
    assert.equal(total, 168);
});

test('首次难度参考年级，换年级后仍能找回原来关卡，重复星章只记一次', (t) => {
    const memory = new Map();
    const old = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
    Object.defineProperty(globalThis, 'localStorage', {
        value: {
            getItem: (key) => memory.get(key) ?? null,
            setItem: (key, value) => memory.set(key, value)
        },
        configurable: true
    });
    t.after(() => {
        if (old) Object.defineProperty(globalThis, 'localStorage', old);
        else delete globalThis.localStorage;
    });
    for (const modes of courses) {
        assert.deepEqual(
            [0, 1, 2, 3, 4, 5, 6].map((y) => exploreChapters(modes, y)[0].level),
            [0, 0, 1, 1, 1, 2, 2]
        );
        const chapters = exploreChapters(modes, 5);
        const course = modes[0].id;
        const { progress } = readLesson(course, chapters);
        const { id, keys } = chapters[1];
        progress.active = id;
        progress.sections[id].at = keys[2];
        progress.sections[id].stars = [keys[1], keys[1], '已移除'];
        assert.ok(saveLesson(course, progress));
        const saved = readLesson(course, exploreChapters(modes, 1)).progress;
        assert.equal(saved.active, id);
        assert.equal(saved.sections[id].at, keys[2]);
        assert.deepEqual(saved.sections[id].stars, [keys[1]]);
    }
});

test('地标与动物覆盖七大洲，坐标可用，所有航线都能用候选站点按顺序完成', () => {
    const continent = (id) => places[id].region.split(' · ').at(-1);
    assert.equal(new Set(places.map((p) => continent(p.id))).size, 7);
    for (const place of places) {
        assert.ok(Math.abs(place.lat) <= 90 && Math.abs(place.animalLat) <= 90);
        assert.ok(Math.abs(place.lon) <= 180 && Math.abs(place.animalLon) <= 180);
        assert.ok(place.note && place.habitat && place.animal && place.icon);
    }
    for (const mode of worldModes) {
        for (const { order, options } of mode.rounds.flat()) {
            assert.equal(new Set(options).size, options.length);
            assert.equal(new Set(order).size, order.length);
            assert.ok(order.every((id) => options.includes(id) && places[id]));
            if (mode.id === 'wild')
                assert.equal(new Set(options.map(continent)).size, options.length);
        }
    }
    const routes = worldModes[2].rounds[2];
    for (const [i, field, direction] of [
        [0, 'lat', -1],
        [1, 'lat', -1],
        [2, 'lon', 1],
        [3, 'lat', 1],
        [4, 'lat', 1],
        [5, 'lon', 1]
    ]) {
        const values = routes[i].order.map((id) => places[id][field]);
        assert.deepEqual(
            values,
            [...values].sort((a, b) => direction * (a - b))
        );
    }
});

test('行星数据由近到远，圈数与天数吻合，月相沿逆时针方向变化', () => {
    assert.equal(planets.length, 8);
    planets.slice(1).forEach((p, i) => {
        assert.ok(p.distance > planets[i].distance);
        assert.ok(p.days > planets[i].days);
    });
    const [visits, moon, races] = spaceModes;
    for (const tier of visits.rounds)
        assert.deepEqual(
            tier.map((task) => task.target),
            planets.map((p) => p.id)
        );
    for (const task of races.rounds.flat()) {
        assert.ok(task.target < 4);
        assert.equal(Math.round(planets[task.target].days * task.laps), task.days, task.title);
    }
    assert.equal(new Set(moon.rounds.flat().map((task) => phases[task.target])).size, 8);
    assert.equal(orbitPointAt(0.25, 141, 181, 194), 'translate(181 53)');
    assert.equal(phasePath(0), '');
    assert.equal(phasePath(2), phasePath(6));
    assert.match(phasePath(4), /A50 50 0 0 1 0 -50Z$/);
});

test('逐关搭桥，最便宜的合格方案可通车，缺梁和超支都要提示', () => {
    for (const task of buildModes[0].rounds.flat()) {
        const deck = task.spans.map((span) =>
            beamTypes.findIndex((b) => b.strength >= task.load * span)
        );
        assert.ok(deck.every((type) => type > 0));
        const parts = bridgeSections(task, deck);
        const result = bridgeTest(task, parts);
        assert.ok(result.ok, task.title);
        assert.match(result.message, /最少/);
        const missing = bridgeSections(task, [0, ...deck.slice(1)]);
        assert.equal(bridgeTest(task, missing).ok, false);
        assert.ok(Math.abs(parts[2].x + parts[2].width - 678) < 0.01);
    }
    const task = buildModes[0].rounds[0][0];
    assert.match(bridgeTest(task, bridgeSections(task, [4, 4, 4])).message, /超出预算/);
});

test('穷举吊车承重绳段和可拉距离，每关均能在拉力与绳长限制内停靠', () => {
    for (const task of buildModes[1].rounds.flat()) {
        let solved = false;
        for (const lines of [1, 2, 4]) {
            for (let rope = 0; rope <= Math.min(task.limit, lines * 5); rope++) {
                const result = liftTest(task, lines, rope);
                const expected = task.force * lines >= task.load && rope === task.height * lines;
                assert.equal(result.ok, expected);
                if (result.ok) solved = true;
            }
        }
        assert.ok(solved, task.title);
        assert.equal(liftTest(task, 1, task.limit + 1).ok, false);
    }
});

test('穷举整米坡道和可用推力，只有能推上去的最短坡道才获星', () => {
    for (const task of buildModes[2].rounds.flat()) {
        const good = new Set();
        assert.equal(slopeTest(task, task.height + 1, task.load).ok, false);
        assert.equal(slopeTest(task, task.limit + 1, task.force).ok, false);
        for (let length = task.height + 1; length <= task.limit; length++) {
            for (let push = 1; push <= task.force; push++) {
                const result = slopeTest(task, length, push);
                assert.equal(result.travel === 1, push * length >= task.load * task.height);
                if (result.ok) good.add(length);
            }
        }
        assert.deepEqual(
            [...good],
            [Math.ceil((task.height * task.load) / task.force)],
            task.title
        );
    }
});
