import test from 'node:test';
import assert from 'node:assert/strict';

import { blends, pinyinTopics } from '../src/config/pinyin.js';
import { collections } from '../src/config/poetry.js';
import { marketGames } from '../src/config/mathMarket.js';
import { natureStories } from '../src/config/natureStories.js';
import { readLesson, saveLesson } from '../src/services/learning/lessonLog.js';

const chapters = [
    { id: '鱼', keys: ['卵', '小鱼', '成鱼'] },
    { id: '花', keys: ['叶', '花'] }
];

test('读档过滤旧题、重复星星和已移除的章节，回看时保留最远进度', () => {
    const store = new Map();
    globalThis.localStorage = {
        getItem: (key) => store.get(key) ?? null,
        setItem: (key, value) => store.set(key, value)
    };
    const { progress } = readLesson('story', chapters);
    progress.active = '失效';
    progress.sections.鱼 = { at: '不存在', reached: '成鱼', stars: ['卵', '卵', '过期'] };
    progress.sections.花 = { at: '花', reached: '过期', stars: 4 };
    assert.equal(saveLesson('story', progress), true);
    const restored = readLesson('story', chapters).progress;
    assert.equal(restored.active, '鱼');
    assert.deepEqual(restored.sections.鱼, { at: '卵', reached: '成鱼', stars: ['卵'] });
    assert.deepEqual(restored.sections.花, { at: '花', reached: '花', stars: [] });
    assert.deepEqual(readLesson('other', chapters).progress.sections.鱼.stars, []);
});

test('无法访问本地记录时仍能从头开始', () => {
    globalThis.localStorage = {
        getItem: () => '{',
        setItem: () => {
            throw Error('quota');
        }
    };
    const { progress, available } = readLesson('course', chapters);
    assert.equal(available, false);
    assert.equal(progress.sections.鱼.at, '卵');
    assert.equal(saveLesson('course', progress), false);
});

test('同一分类的题目标识不冲突', () => {
    const cards = [
        blends,
        ...pinyinTopics.map((topic) => topic.sections.flatMap((entry) => entry.cards))
    ];
    const groups = [
        ...cards.map((items) => items.map((card) => card.symbol)),
        collections.flatMap((book) => book.poems.map((item) => item.title)),
        ...marketGames.map((game) => game.items.map((item) => JSON.stringify(item))),
        ...natureStories.map((item) => [...item.steps.map((step) => step.name), '答题', '印章'])
    ];
    for (const keys of groups) assert.equal(new Set(keys).size, keys.length);
});
