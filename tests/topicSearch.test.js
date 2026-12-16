import test from 'node:test';
import assert from 'node:assert/strict';

import { paths, years } from '../src/config/curriculum/paths.js';
import { gradeUnits } from '../src/utils/learning/gradePlan.js';
import { routeYears } from '../src/utils/learning/curriculum.js';
import { findTopics } from '../src/utils/learning/topicSearch.js';

test('全年级每个课名可直达，数学同一课三档只列一次并从入门开始', () => {
    for (const [year, label] of years.entries()) {
        const matches = findTopics(label);
        assert.equal(matches.filter((item) => item.year === year).length, 55);
        for (const path of paths) {
            for (const topic of routeYears(path.id)[year].keys) {
                const results = findTopics(topic, year);
                const match = results.find((item) => item.id === path.id && item.title === topic);
                assert.deepEqual(match.link, {
                    name: path.id,
                    query: { year: String(year), topic }
                });
            }
        }
        const math = findTopics('数学', year).filter((item) => item.id === 'numbers');
        assert.deepEqual(
            math.map((item) => item.link.query.topic),
            gradeUnits[year].map((tasks) => tasks[0].key)
        );
    }
});

test('英文例句、中译、正文和多关键词可以跨年级搜索，支持全角输入', () => {
    assert.match(findTopics('  英语   ＲＡＢＢＩＴ ')[0].excerpt, /A rabbit/);
    assert.equal(findTopics('一只兔子')[0].title, '小动物来了');
    assert.equal(findTopics('３年级 科学 发芽')[0].title, '公平的发芽实验');
    assert.equal(findTopics('草丛里传来喵喵声', 0)[0].title, '小猫找妈妈');
    assert.equal(findTopics('齿轮').filter((item) => item.id === 'hobbies').length, 7);
    assert.deepEqual(findTopics('二年级 湿衣服', 6), []);
    assert.deepEqual(findTopics('   '), []);
});
