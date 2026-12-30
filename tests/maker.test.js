import test from 'node:test';
import assert from 'node:assert/strict';

import {
    levels,
    themes,
    questions,
    workshops,
    activities,
    starterLevel,
    topicMatcher,
    projectQuestions
} from '../src/config/maker/catalog.js';
import {
    newRound,
    hasCounts,
    readShelf,
    saveShelf,
    countLimit,
    readRounds,
    saveRounds,
    readDrawing,
    saveDrawing,
    compareCounts
} from '../src/services/learning/makerLog.js';

function setupStorage(t) {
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
}

test('十七个工坊各有 30 个项目，双条件演示和操作任务均有三档难度', () => {
    assert.equal(workshops.length, 17);
    assert.deepEqual(
        workshops.map((w) => w.groups.length),
        Array(17).fill(5)
    );
    assert.deepEqual(
        themes.map((g) => g.id),
        [
            'wick',
            'float',
            'shadow',
            'sound',
            'mix',
            'fold',
            'weave',
            'print',
            'paint',
            'wheel',
            'bridge',
            'ramp',
            'tower',
            'lever',
            'drop',
            'bee',
            'wind',
            'rain',
            'moon',
            'leaf',
            'pipe',
            'jug',
            'gear',
            'pack',
            'route',
            'mirror',
            'filter',
            'glide',
            'domino',
            'swing',
            'runoff',
            'dry',
            'layer',
            'sieve',
            'albedo',
            'rover',
            'eclipse',
            'solar',
            'chute',
            'stars',
            'canal',
            'echo',
            'beacon',
            'cargo',
            'drift',
            'cam',
            'belt',
            'slider',
            'marble',
            'crane',
            'rosette',
            'tiles',
            'blocks',
            'press',
            'fax',
            'meadow',
            'prints',
            'beak',
            'leap',
            'flock',
            'weigh',
            'ink',
            'stencil',
            'locate',
            'shelf',
            'jet',
            'vessel',
            'noria',
            'dew',
            'garden',
            'mason',
            'brace',
            'awning',
            'cube',
            'skyline',
            'pinhole',
            'bend',
            'gel',
            'vista',
            'reel',
            'spokes',
            'rail',
            'cross',
            'bus',
            'metro'
        ]
    );
    assert.equal(activities.length, 510);
    for (const group of themes) {
        if (group.tip) {
            assert.ok(group.tip.trim());
        } else {
            assert.equal(new Set(group.modes).size, 2);
            assert.ok(group.action.trim());
            assert.ok([0, 1].includes(group.observe.answer));
            assert.ok(group.observe.prompt.endsWith('？') && group.observe.hint);
        }
        for (const key of ['name', 'measure', 'demo', 'safety', 'materials'])
            assert.ok(group[key].trim());
        const rows = activities.filter((v) => v.group === group);
        assert.equal(
            rows.reduce((sum, row) => sum + row.questions.length, 0),
            20,
            group.name
        );
        assert.deepEqual(
            levels.map((_, n) => rows.filter((v) => v.level === n).length),
            [2, 2, 2]
        );
    }
    assert.deepEqual([...new Set(activities.map((v) => v.year))].sort(), [0, 1, 2, 3, 4, 5, 6]);
    for (const v of activities) {
        assert.equal(starterLevel(v.year), v.level);
        assert.ok(v.supply && v.prompt.endsWith('？'));
        assert.ok(v.measure.trim());
        assert.equal(v.steps.length, 3);
        assert.equal(new Set(v.options).size, 2);
        if (v.seconds) assert.ok([3, 10, 20, 30].includes(v.seconds));
        assert.ok(v.steps.every((s) => s.trim().length > 0));
    }
});

test('1700 个问题能往返到对应的实践课，支持搜索材料和生活现象', () => {
    assert.equal(questions.length, 1700);
    for (const list of [activities, questions]) {
        assert.equal(new Set(list.map((v) => v.id)).size, list.length);
        assert.equal(new Set(list.map((v) => v.title)).size, list.length);
    }
    for (const project of activities) {
        const related = projectQuestions(project);
        assert.ok([3, 4].includes(related.length));
        for (const q of related) {
            assert.equal(q.project, project);
            assert.ok(q.title.endsWith('？') && q.answer.trim());
            assert.ok(topicMatcher(project.title)(q));
            assert.ok(topicMatcher(q.title)(q));
        }
    }
    assert.ok(topicMatcher('塑料片  纸巾')(activities[0]));
    assert.equal(questions.find(topicMatcher('潜艇为什么'))?.project.title, '小盖子变船');
    assert.equal(questions.filter(topicMatcher('  ')).length, questions.length);
    assert.equal(activities.find(topicMatcher('交通小镇 地铁 六站'))?.title, '六站快线');
});

test('项目完成进度和科普阅读进度相互独立，读取时去重并清理失效标识', (t) => {
    setupStorage(t);
    const id = activities.at(-1).id;
    assert.ok(saveShelf('trials', { done: [id, id], last: id }));
    assert.equal(saveShelf('maker', { done: [id, id, 'retired'], last: 'retired' }), true);
    assert.equal(saveShelf('why', { done: [id], last: questions[0].id }), true);
    assert.deepEqual(readShelf('trials', activities), { done: [id], last: id });
    assert.deepEqual(readShelf('maker', activities), { done: [id], last: null });
    assert.deepEqual(readShelf('why', questions), { done: [], last: questions[0].id });
});

test('实测数量区分空格和零，数值相同与不确定也能记录，改进不覆盖上一轮', (t) => {
    setupStorage(t);
    const bridge = activities.find((v) => v.group.id === 'bridge');
    assert.ok(hasCounts(bridge));
    assert.equal(compareCounts([null, 0]), -1);
    assert.equal(compareCounts([3, 0]), 0);
    assert.equal(compareCounts([0, 2]), 1);
    assert.equal(compareCounts([0, 0]), 2);
    const round = {
        ...newRound(),
        guess: 0,
        checks: 7,
        finished: true,
        step: 3,
        counts: [0, 0],
        result: 2
    };
    const uncertain = { ...round, counts: [null, null], result: 3, change: '换一种折法' };
    const pending = { ...newRound(), step: 1, guess: 1, checks: 3 };
    assert.ok(saveRounds(bridge.id, [round, uncertain, pending]));
    assert.deepEqual(readRounds(bridge), [round, uncertain, pending]);
    saveRounds(bridge.id, [null, { ...round, counts: [countLimit(bridge) + 1, -1] }]);
    const [clean] = readRounds(bridge);
    assert.equal(clean.finished, false);
    assert.equal(clean.result, -1);
    assert.deepEqual(clean.counts, [null, null]);
    assert.deepEqual(readRounds(activities[0]), [newRound()]);
});

test('摆钟的十秒计次允许相同读数，海绵小镇仅水账本需要输入格数', (t) => {
    setupStorage(t);
    const swing = activities.find((row) => row.group.id === 'swing');
    assert.equal(swing.seconds, 10);
    assert.equal(hasCounts(swing), true);
    const round = {
        ...newRound(),
        step: 3,
        finished: true,
        guess: 0,
        checks: 7,
        result: 2,
        counts: [8, 8]
    };
    assert.ok(saveRounds(swing.id, [round]));
    assert.deepEqual(readRounds(swing), [round]);
    const rows = activities.filter((row) => row.group.id === 'runoff');
    assert.equal(rows[4].seconds, 10);
    assert.deepEqual(rows.map(hasCounts), [false, false, false, false, false, true]);
});

test('笔记按轮次隔离并沿用画板的笔迹校验，存储不可写时返回失败', (t) => {
    setupStorage(t);
    const stroke = { color: 1, d: 'M1 2 L3 4' };
    assert.ok(saveDrawing('bridge.0', { note: '纸桥', lines: [stroke, { ...stroke, d: 'bad' }] }));
    assert.deepEqual(readDrawing('bridge.0'), { note: '纸桥', lines: [stroke] });
    assert.deepEqual(readDrawing('bridge.1'), {});
    localStorage.setItem = () => {
        throw new Error('quota');
    };
    assert.equal(saveDrawing('bridge.0', {}), false);
    assert.equal(saveRounds(activities[0].id, [newRound()]), false);
});
