import test from 'node:test';
import assert from 'node:assert/strict';

import { blends, pinyinTopics } from '../src/config/pinyin.js';
import { collections } from '../src/config/poetry.js';
import { marketGames } from '../src/config/mathMarket.js';
import { natureStories, natureChapters } from '../src/config/natureStories.js';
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
        ...natureChapters.map((item) => item.keys)
    ];
    for (const keys of groups) assert.equal(new Set(keys).size, keys.length);
});

test('图卡挑战记录不会解锁故事步骤，也不会覆盖原有印章', () => {
    const store = new Map();
    globalThis.localStorage = {
        getItem: (key) => store.get(key) ?? null,
        setItem: (key, value) => store.set(key, value)
    };
    const { progress } = readLesson('nature', natureChapters);
    const clues = new Set();
    for (const story of natureStories) {
        const record = progress.sections[story.id];
        const [first, second] = story.steps;
        record.at = first.name;
        record.reached = second.name;
        record.stars = ['印章', '排序'];
        for (const step of story.steps) {
            assert.ok(step.clue?.length > 5);
            clues.add(step.clue);
            record.stars.push('线索' + step.name);
        }
    }
    assert.equal(clues.size, 20);
    assert.equal(saveLesson('nature', progress), true);
    assert.deepEqual(readLesson('nature', natureChapters).progress, progress);
});

test('十册诗集每册有四幅不同的画，补句和诗意逐句对应', () => {
    assert.equal(collections.length, 10);
    assert.equal(new Set(collections.map((book) => book.short)).size, collections.length);
    const pictures = new Set();
    for (const { poems } of collections) {
        assert.equal(poems.length, 4);
        for (const poem of poems) {
            assert.equal(poem.lines.length, 4);
            assert.equal(poem.notes.length, 4);
            assert.ok(poem.clue.hint.length > 0);
            assert.ok(poem.clue.lines.length > 0);
            for (const index of poem.clue.lines) assert.ok(poem.lines[index]);
            pictures.add(poem.scene);
        }
        for (let i = 1; i < 4; i++) assert.equal(new Set(poems.map((p) => p.lines[i])).size, 4);
    }
    assert.equal(pictures.size, 40);
});

test('分点心覆盖两人三人、整分和有余数，盘子足够大', () => {
    const picnic = marketGames.find((item) => item.share);
    assert.equal(picnic.items.length, 12);
    assert.ok(picnic.items.some(({ total, count }) => total % count === 2));
    for (const { count, total } of picnic.items) {
        assert.ok(count === 2 || count === 3);
        assert.ok(Math.floor(total / count) > 0 && Math.floor(total / count) <= 6);
    }
});
