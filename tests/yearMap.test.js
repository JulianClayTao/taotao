import test from 'node:test';
import assert from 'node:assert/strict';

import { gradeCourse } from '../src/config/primaryMath.js';
import { gradeUnits } from '../src/utils/learning/gradePlan.js';
import { yearMap } from '../src/services/learning/yearMap.js';
import { routeYears } from '../src/utils/learning/curriculum.js';
import { studyRoute } from '../src/utils/learning/studyRoute.js';
import { readRoute, startRoute } from '../src/services/learning/routeLog.js';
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

test('出发时才固定路线，进度来自课表，日期、年级与兴趣互不覆盖', (t) => {
    const store = localBook(t);
    for (let year = 0; year < 7; year++) {
        const map = yearMap(year, 10);
        const stops = studyRoute(map, 'mix');
        assert.equal(readRoute(map, 'mix'), undefined);
        assert.ok(startRoute(map, 'mix', stops));
        assert.equal(readRoute(map, 'words'), undefined);
        const [english, reading] = stops;
        saveLesson('english', { sections: { [year]: { stars: [english.title] } } });
        saveLesson('reading', {
            sections: {
                [year]: {
                    stars: [reading.title],
                    records: { [reading.title]: { stage: 0, due: 10, note: '我的笔记' } }
                }
            }
        });
        const result = readRoute(yearMap(year, 10), 'mix');
        assert.deepEqual(
            result.map((s) => s.title),
            stops.map((s) => s.title)
        );
        assert.deepEqual(
            result.map((s) => s.done),
            [true, false, false]
        );
        assert.equal(result[1].link.query.mode, 'review');
        assert.equal(readRoute(yearMap(year, 11), 'mix'), undefined);
    }
    const routes = [...store].filter(([key]) => key.includes('route.v1'));
    assert.equal(routes.length, 7);
    for (const [, value] of routes) assert.doesNotMatch(value, /我的笔记|hint|guide/);
});

test('数学原题必须独立练过，不能用另一个难度的星星或其他练习顶替', (t) => {
    localBook(t);
    const [a, b] = gradeUnits[1][2].map((task) => task.key);
    const record = (stars, review) =>
        saveLesson('numbers', {
            sections: { [gradeCourse]: { stars, review } }
        });
    record([a], [b + '#8', b + '#3']);
    const map = yearMap(1, 10);
    assert.ok(startRoute(map, 'discover', studyRoute(map, 'discover')));
    const first = () => readRoute(yearMap(1, 10), 'discover')[0];
    record([a, b], [b + '#8']);
    assert.equal(first().done, false);
    assert.equal(first().link.query.topic, b + '#8');
    record([a, b], [b + '#3']);
    assert.equal(first().done, true);
    assert.equal(first().link.query.topic, b);
});

test('草稿收录后点亮本次创作，原来的课程星星不能代替收录', (t) => {
    localBook(t);
    const key = routeYears('hobbies')[0].keys[2];
    const record = (scratch) =>
        saveLesson('hobbies', {
            sections: {
                0: { stars: [key], records: { [key]: { draft: { code: '1010' }, scratch } } }
            }
        });
    record('0110');
    const map = yearMap(0, 7);
    startRoute(map, 'discover', studyRoute(map, 'discover'));
    const craft = () =>
        readRoute(yearMap(0, 7), 'discover').find((item) => item.link.name === 'hobbies');
    assert.equal(craft().done, false);
    record(undefined);
    assert.equal(craft().done, true);
});

test('小作家短文与笔记分开恢复，只有短文的作品也能从作品展和分享会找到', (t) => {
    localBook(t);
    const station = yearMap(1, 10).stations.find((item) => item.link.name === 'reading');
    const [other, invalid, blank] = routeYears('reading')[1].keys.filter(
        (key) => key !== station.title
    );
    saveLesson('reading', {
        sections: {
            1: {
                records: {
                    [station.title]: { writing: '我也来讲故事。' },
                    [other]: { writing: '木'.repeat(400), note: '我的画' },
                    [invalid]: { writing: [1] },
                    [blank]: { writing: '  ' }
                }
            }
        }
    });
    const map = yearMap(1, 10);
    assert.equal(map.works.length, 2);
    const draft = map.works.find((item) => item.title === other);
    assert.equal(draft.record.writing.length, 360);
    assert.equal(draft.record.note, '我的画');
    assert.equal(
        map.stations.find((item) => item.title === station.title).work.writing,
        '我也来讲故事。'
    );
    assert.equal(yearMap(2, 10).works.length, 0);
    assert.equal(map.done, 0);
});
