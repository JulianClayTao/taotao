import test from 'node:test';
import assert from 'node:assert/strict';

import { yearMap } from '../src/services/learning/yearMap.js';
import { interests, studyRoute } from '../src/utils/learning/studyRoute.js';

test('不同兴趣推荐本年级的三门不同课程，优先已开始的作品，不改地图顺序', () => {
    for (let year = 0; year < 7; year++) {
        const map = yearMap(year, 12);
        const original = map.groups.map((item) => item.id);
        for (const choice of interests) {
            const results = studyRoute(map, choice.id);
            const ids = results.map((item) => item.link.name);
            assert.equal(new Set(ids).size, 3);
            assert.ok(results.every((item) => item.hint && item.link.query.year === String(year)));
            if (choice.courses.length) assert.deepEqual(new Set(ids), new Set(choice.courses));
        }
        assert.deepEqual(
            map.groups.map((item) => item.id),
            original
        );
        const target = map.groups.find((group) => group.id === 'art').lessons.at(-1);
        target.inProgress = true;
        assert.ok(
            studyRoute(map, 'invent').some(
                (item) => item.link === target.link && item.reason === '接着做'
            )
        );
    }
});

test('优先本方向待练，保留原题编号，全部完成后只保留待复习任务', () => {
    const map = yearMap(3, 12);
    const link = { name: 'numbers', query: { topic: '题号#8' } };
    map.reviews = [{ link: { name: 'english' } }, { link }];
    assert.equal(studyRoute(map, 'discover')[0].link, link);
    for (const group of map.groups) for (const item of group.lessons) item.done = true;
    assert.equal(studyRoute(map, 'invent').length, 1);
    map.reviews = [];
    assert.deepEqual(studyRoute(map, 'bad'), []);
});
