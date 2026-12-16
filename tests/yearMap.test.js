import test from 'node:test';
import assert from 'node:assert/strict';

import { gradeCourse } from '../src/config/primaryMath.js';
import { gradeUnits } from '../src/utils/learning/gradePlan.js';
import { yearMap } from '../src/services/learning/yearMap.js';
import { routeYears } from '../src/utils/learning/curriculum.js';
import { saveLesson } from '../src/services/learning/lessonLog.js';

function localBook(t) {
    const memory = new Map();
    const original = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
    Object.defineProperty(globalThis, 'localStorage', {
        configurable: true,
        value: {
            getItem: (key) => memory.get(key) ?? null,
            setItem: (key, value) => memory.set(key, value)
        }
    });
    t.after(() => {
        if (original) Object.defineProperty(globalThis, 'localStorage', original);
        else delete globalThis.localStorage;
    });
    return memory;
}

test('每个年级可直达 56 课，空白进度不创建存档', (t) => {
    const memory = localBook(t);
    for (let year = 0; year < 7; year++) {
        const map = yearMap(year, 10);
        assert.equal(map.total, 56);
        assert.equal(map.done, 0);
        assert.equal(map.stations.length, 5);
        assert.deepEqual(
            map.island.map((item) => item.link.name),
            ['laboratory', 'projects']
        );
        assert.ok(map.island.every((item) => item.link.query.year === String(year)));
        for (const station of map.stations) {
            assert.match(station.question, /？$/);
            assert.equal(station.work, null);
        }
        assert.equal(map.works.length, 0);
        assert.equal(map.reviews.length, 0);
        for (const group of map.groups) {
            for (const item of group.lessons) {
                assert.equal(item.link.query.year, String(year));
                assert.equal(item.link.name, group.id);
            }
        }
    }
    assert.equal(memory.size, 0);
});

test('数学按主题去重，复习保留题号，跨年级和无效题号不进入列表', (t) => {
    localBook(t);
    const tasks = gradeUnits[2][4];
    const [a, b, c] = tasks.map((item) => item.key);
    const old = gradeUnits[0][0][0].key;
    const review = b + '#8';
    saveLesson('numbers', {
        sections: {
            [gradeCourse]: {
                stars: [a, b, a, old],
                review: [review, review, b + '#20', a, old, 'x']
            }
        }
    });
    const map = yearMap(2, 10);
    assert.equal(map.done, 1);
    assert.equal(map.reviews.length, 2);
    assert.equal(map.reviews[0].link.query.topic, review);
    assert.equal(map.reviews[1].link.query.topic, a);
    const math = map.groups.find((group) => group.id === 'numbers');
    assert.equal(math.lessons[4].detail, '★ 2 / 3');
    assert.equal(math.lessons[4].link.query.topic, c);
});

test('复习按到期日排序，过滤未来、旧课和无效作品，原有路线同步进度', (t) => {
    const memory = localBook(t);
    const [a, b, c] = routeYears('reading')[0].keys;
    const [d] = routeYears('music')[0].keys;
    saveLesson('reading', {
        sections: {
            0: {
                stars: [a],
                records: {
                    [a]: { due: 10, stage: 1, note: '第一次发现' },
                    [b]: { due: 9, stage: 0, lines: [{ color: 8, d: 'abc' }] },
                    [c]: { due: 11, stage: 1, note: '  ' },
                    旧课: { due: 5, stage: 1, note: '不可见' }
                }
            }
        }
    });
    saveLesson('music', { sections: { 0: { records: { [d]: { tune: '1010', tempo: 120 } } } } });
    const before = [...memory.entries()];
    const map = yearMap(0, 10);
    assert.deepEqual(
        map.reviews.map((row) => row.title),
        [b, a]
    );
    assert.ok(map.stations[0].done);
    assert.equal(map.works.length, 2);
    assert.equal(map.works[1].record.tempo, 120);
    assert.deepEqual(map.works[0].link.query, { year: '0', topic: a, mode: 'work' });
    assert.equal(yearMap(0, 11).reviews.length, 3);
    assert.deepEqual([...memory.entries()], before);
    memory.set('taotao.learn.lesson.v1.music', '{');
    const partial = yearMap(0, 10);
    assert.equal(partial.available, false);
    assert.equal(partial.works.length, 1);
});

test('兴趣社作品从地图回到创作，物理实验继续使用原有的复习和观察记录', (t) => {
    localBook(t);
    const [swing, , loom] = routeYears('hobbies')[2].keys;
    saveLesson('hobbies', {
        sections: {
            2: {
                stars: [loom],
                records: {
                    [swing]: { due: 20, stage: 0, evidence: ['我猜 · 一样长'] },
                    [loom]: { draft: { kind: 'loom', code: '110110', grade: 2 } }
                }
            }
        }
    });
    const map = yearMap(2, 20);
    assert.equal(map.done, 1);
    assert.equal(map.reviews[0].link.name, 'hobbies');
    assert.equal(map.works.length, 2);
    const craft = map.works.find((item) => item.title === loom);
    assert.equal(craft.link.query.mode, 'work');
    assert.equal(craft.record.draft.code, '110110');
    assert.equal(yearMap(1, 20).works.length, 0);
});

test('分享会只读取本年级五站的原始作品，未完成也能展示草稿，不更改星星', (t) => {
    const memory = localBook(t);
    const stations = yearMap(2, 10).stations;
    const records = [
        null,
        { evidence: ['晒过以后，水洼变小了。'] },
        { note: '我猜水蒸发了。' },
        { tune: '1010', tempo: 120 },
        { height: 320, lines: [{ color: 1, d: 'M1 1 L90 30' }] }
    ];
    for (const [i, station] of stations.entries()) {
        if (!records[i]) continue;
        saveLesson(station.link.name, {
            sections: { 2: { records: { [station.title]: records[i] } } }
        });
    }
    const before = [...memory];
    const map = yearMap(2, 10);
    assert.deepEqual(
        map.stations.map((item) => item.work),
        records
    );
    assert.ok(map.stations[0].cards.length);
    assert.ok(map.stations[3].score);
    assert.equal(map.done, 0);
    assert.ok(yearMap(3, 10).stations.every((item) => !item.work));
    assert.deepEqual([...memory], before);
});

test('尚未收录的草稿可从课表继续，不能替换已展示的作品', (t) => {
    localBook(t);
    const [, , loom, animation] = routeYears('hobbies')[0].keys;
    saveLesson('hobbies', {
        sections: {
            0: {
                records: {
                    [loom]: { scratch: '0110', draft: { code: '1010' } },
                    [animation]: { scratch: '4321' }
                }
            }
        }
    });
    const map = yearMap(0, 10);
    assert.equal(map.works.length, 1);
    assert.equal(map.works[0].record.draft.code, '1010');
    const lessons = map.groups.find((item) => item.id === 'hobbies').lessons;
    for (const item of lessons.slice(2)) {
        assert.equal(item.detail, '接着创作');
        assert.equal(item.link.query.mode, 'work');
    }
});
