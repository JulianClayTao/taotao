import test from 'node:test';
import assert from 'node:assert/strict';

import {
    chapters,
    missions,
    legacyKey,
    maxBlocks,
    blankGarden,
    lessonsPerChapter
} from '../src/config/coding.js';
import { examples } from '../src/config/codeExamples.js';
import {
    dailyLevel,
    firstSteps,
    calendarDay,
    practiceList,
    recordAttempt
} from '../src/utils/learning/coach.js';
import {
    paintTile,
    evaluateRun,
    gardenIssue,
    validGarden,
    resizeGarden,
    traceProgram,
    validProgram
} from '../src/utils/learning/program.js';
import { loadBook, saveBook, newProject, readProject } from '../src/services/learning/codeBook.js';

const solutions = [
    ...[
        '333',
        '11333',
        '32332',
        '0220011',
        '113323',
        '2200102',
        '33223311',
        '11100220011',
        '113022333113',
        '0220003323',
        '2200110022',
        '23311220010022',
        '33222033331112222',
        '33133111302220011100',
        '11002211332233311',
        '22000001122332200',
        '311332211133',
        '311011333223311'
    ].map((path) => [...path].map(Number)),
    ...[
        [{ repeat: 5, body: [3] }],
        [{ repeat: 3, body: [3, 2] }, 3],
        [
            { repeat: 4, body: [0] },
            { repeat: 3, body: [1] }
        ],
        [{ repeat: 2, body: [3] }, 1, 1, 3, 3, 1],
        [{ repeat: 3, body: [3, 1] }, 3, 3],
        [{ repeat: 4, body: [3] }, 2, 2, { repeat: 4, body: [0] }, 2, 2, 3, 3, 3, 3],
        [{ repeat: 4, body: [3, 5] }],
        [{ repeat: 4, body: [0, 5] }],
        [{ repeat: 4, body: [3, 6] }, 2, 2],
        [3, { repeat: 3, body: [2, 7] }, 3],
        [{ repeat: 5, body: [3, 5] }],
        [{ repeat: 4, body: [2, 4] }],
        [3, 3, 3],
        [3, 3, 2, 2, 3],
        [0, 0, 1, 1, 0, 0],
        [{ repeat: 2, body: [3, 3, 2] }],
        [{ repeat: 4, body: [3, 6] }],
        [0, 1, 0, 0, 1, 0]
    ],
    ...[
        '333',
        '3332',
        '320023',
        '002323',
        '3333002002',
        '32023331',
        '333333',
        '333000',
        '330023321',
        '2210222',
        '3330000333323',
        '33100332330012002',
        '333',
        '32323',
        '3333220000',
        '11330222331132',
        '223233101133',
        '3222330111333222',
        '333223',
        '1313',
        '313231',
        '000110',
        '233322000',
        '231101331',
        '3333',
        '22113333',
        '22333311',
        '113322332',
        '00221100',
        '1133233122',
        '322000',
        '3333333',
        '333000',
        '332200330333',
        '33323',
        '3332200033333'
    ].map((path) => [...path].map(Number))
];

test('每关都能用合法程序过关，修理小镇的初始程序确实有错', () => {
    assert.equal(missions.length, chapters.length * lessonsPerChapter);
    assert.equal(new Set(missions.map((task) => task.rows.join('/'))).size, missions.length);
    for (const [i, { rows, starter, name }] of missions.entries()) {
        assert.ok(validGarden(rows, true), name);
        assert.equal(gardenIssue(rows), '', name);
        const program = solutions[i];
        assert.ok(validProgram(program), name);
        const copy = readProject({ name, rows, blocks: program });
        assert.deepEqual(copy.rows, rows);
        assert.notEqual(copy.rows, rows);
        assert.notEqual(copy.blocks, program);
        assert.equal(evaluateRun(copy.rows, traceProgram(copy.rows, copy.blocks), -1), '', name);
        const frames = traceProgram(rows, program);
        assert.equal(evaluateRun(rows, frames, i), '', name);
        if (i < 18)
            assert.equal(frames.filter((item) => item.picked).length, Math.floor(i / 6) + 1);
        if (starter) {
            assert.ok(validProgram(starter), name);
            assert.ok(evaluateRun(rows, traceProgram(rows, starter), i), name);
        }
    }
});

test('小溪和越界停止执行，重复经过的胡萝卜只采一次', () => {
    const rows = ['SC~', '..H'];
    assert.match(traceProgram(rows, [0])[0].error, /草地/);
    assert.match(traceProgram(rows, [1])[0].error, /草地/);
    const steps = traceProgram(rows, [3, 3, 2]);
    assert.match(steps.at(-1).error, /小溪/);
    assert.equal(steps.length, 2);
    assert.equal(steps.at(-1).at, 1);
    const roundTrip = traceProgram(rows, [3, 0, 3, 2, 3]);
    assert.equal(roundTrip.filter((frame) => frame.picked).length, 1);
    assert.equal(evaluateRun(rows, roundTrip, 0), '');
    assert.match(evaluateRun(rows, traceProgram(rows, [2, 3, 3]), 0), /剩/);
});

test('循环和条件要求执行到对应语句，记录每轮判断和跳过', () => {
    const rows = missions[24].rows;
    const plain = traceProgram(rows, [3, 3, 1, 3, 3]);
    assert.match(evaluateRun(rows, plain, 24), /花朵/);
    assert.match(evaluateRun(rows, plain, 18), /重复/);
    const frames = traceProgram(rows, solutions[24]);
    assert.deepEqual(
        frames.filter((f) => f.conditional).map((f) => [f.round, f.skip]),
        [
            [1, true],
            [2, false],
            [3, true],
            [4, true]
        ]
    );
    assert.equal(frames.at(-1).at, 4);
    assert.equal(evaluateRun(rows, frames, 24), '');
});

test('移动起点或小屋不破坏唯一性，检查被小溪隔开的目标', () => {
    const big = resizeGarden(blankGarden, 7, 6);
    assert.ok(validGarden(big));
    assert.deepEqual(resizeGarden(big, 5, 4), blankGarden);
    assert.equal(resizeGarden(paintTile(big, 41, 'F'), 5, 4), null);
    const moved = paintTile(blankGarden, 0, 'S');
    assert.equal(moved[2][0], '.');
    assert.equal(blankGarden[2][0], 'S');
    assert.equal(paintTile(moved, 0, 'C'), moved);
    assert.ok(validGarden(paintTile(moved, 9, 'H')));
    assert.match(gardenIssue(['S~.H', '.~C.', '.~..']), /小屋/);
    assert.match(gardenIssue(['S~.C', 'H~..', '.~..']), /胡萝卜/);
});

test('作品文件限制尺寸、次数和嵌套层数，只接受积木数据', () => {
    const item = newProject(1);
    assert.deepEqual(readProject(item), item);
    assert.equal(readProject({ ...item, rows: ['..', 'SS', 'HH'] }), null);
    assert.equal(readProject({ ...item, rows: ['S.C.H', '.....', '..<..'] }), null);
    for (const blocks of [
        [{ repeat: 0, body: [1] }],
        [{ repeat: 9, body: [1] }],
        [{ repeat: 2, body: [{ repeat: 2, body: [1] }] }],
        [null],
        [9],
        ['1'],
        Array(maxBlocks + 1).fill(0)
    ]) {
        assert.equal(readProject({ ...item, blocks }), null);
    }
});

test('从游乐园复制星星和关卡，重载时保留新进度和作品且不修改旧档', (t) => {
    const old = JSON.stringify({
        positions: [11, 5, 3, 2],
        stars: ['path-1', 'path-1', 'scale-3', 'path-17', 'path-18']
    });
    const storage = new Map([[legacyKey, old]]);
    const original = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
    Object.defineProperty(globalThis, 'localStorage', {
        configurable: true,
        value: {
            getItem: (key) => storage.get(key) ?? null,
            setItem: (key, value) => storage.set(key, value)
        }
    });
    t.after(() => {
        if (original) Object.defineProperty(globalThis, 'localStorage', original);
        else delete globalThis.localStorage;
    });
    const book = loadBook();
    assert.deepEqual(book.stars, [1, 17]);
    assert.equal(book.level, 11);
    book.stars.push(24);
    book.level = 24;
    book.projects.push(newProject(1));
    book.drafts[24] = solutions[24];
    recordAttempt(book, 4, false, 20111);
    recordAttempt(book, 5, true, 20111);
    assert.ok(saveBook(book));
    assert.deepEqual(loadBook(), book);
    assert.equal(storage.get(legacyKey), old);
});

test('机关只改变当前帧，锁和箱子不能被直接越过', () => {
    const lamps = traceProgram(['S*H.', '....', '....'], [3, 0, 3, 3]);
    assert.equal(lamps[0].board.lights.size, 1);
    assert.equal(lamps.at(-1).board.lights.size, 0);
    assert.match(evaluateRun(['S*H.', '....', '....'], lamps, 48), /星星/);
    assert.match(traceProgram(['SBDH', '..TK', '....'], [3])[0].error, /木箱/);
    assert.match(traceProgram(['SDHK', '....', '....'], [3])[0].error, /钥匙/);
    const slide = traceProgram(['SIIC', '..H.', '....'], [3]);
    assert.equal(slide[0].at, 3);
    assert.ok(slide[0].picked);
    assert.equal(traceProgram(['SP~H', '~~~P', '....'], [3])[0].at, 7);
    assert.equal(validGarden(['SP~H', '~~~P', '....']), false);
});

test('成长记录按自然日去重，补练成功移除待练习，示范不计入', () => {
    const date = calendarDay(new Date(2026, 10, 1, 23, 59));
    assert.equal(calendarDay(new Date(2026, 10, 2)), date + 1);
    const book = { attempts: {}, practice: {}, days: [], daily: null };
    const today = dailyLevel(date);
    recordAttempt(book, -1, true, date);
    assert.deepEqual(book.days, []);
    recordAttempt(book, today, false, date);
    assert.deepEqual(practiceList(book), [today]);
    recordAttempt(book, today, true, date);
    recordAttempt(book, today, true, date);
    assert.equal(book.daily, date);
    assert.deepEqual(book.days, [date]);
    assert.deepEqual(practiceList(book), []);
    assert.equal(firstSteps([3, 3, 3]).run, true);
    assert.equal(firstSteps([3, 1]).edit, 1);
});

test('机关草稿可以存到一半，试玩时提示缺少的搭档，合法传送可以跨过小溪', () => {
    const project = newProject(1);
    project.rows = ['SP~H', '~~~~', '....'];
    assert.deepEqual(readProject(project), project);
    assert.match(gardenIssue(project.rows), /成对/);
    assert.match(gardenIssue(['SB.H', '....', '....']), /圆靶/);
    assert.match(gardenIssue(['ST.H', '....', '....']), /木箱/);
    assert.match(gardenIssue(['SD.H', '....', '....']), /钥匙/);
    assert.match(gardenIssue(['SDKH', '~~~~', '....']), /拿不到/);
    const paired = paintTile(project.rows, 7, 'P');
    assert.equal(gardenIssue(paired), '');
    assert.equal(paintTile(paired, 9, 'P'), paired);
    for (const code of ['B', 'T', 'K']) {
        const first = paintTile(blankGarden, 0, code);
        assert.equal(paintTile(first, 1, code)[0], '.' + code + '...');
        assert.equal(
            readProject({ ...project, rows: ['S' + code + code + 'H', '....', '....'] }),
            null
        );
    }
    assert.equal(readProject({ ...project, rows: ['SPPH', '...P', '....'] }), null);
});

test('教学演示与正式运行共用机关、重复和条件规则', () => {
    for (const demo of examples) {
        const program = demo.repeat ? [{ repeat: demo.repeat, body: demo.arrows }] : demo.arrows;
        assert.ok(demo.concept && demo.tip, demo.label);
        assert.ok(validProgram(program));
        assert.ok(validGarden(demo.rows, true));
        assert.equal(gardenIssue(demo.rows), '', demo.label);
        assert.equal(evaluateRun(demo.rows, traceProgram(demo.rows, program), -1), '', demo.label);
    }
});

test('十二个示范逐格预测按实际停留点判断，条件跳过与传送出口也能点中', () => {
    const targets = [
        [5, 6, 10],
        [1, 5, 6, 10],
        [5, 5, 6, 2, 3, 3],
        [3, 4],
        [9, 10, 11],
        [1, 2, 3],
        [1, 5],
        [1, 2, 3],
        [2, 3, 4],
        [4, 5, 6, 7, 3],
        [1, 5, 6, 7],
        [9, 5, 1, 2, 3]
    ];
    assert.equal(examples.length, targets.length);
    for (const [i, demo] of examples.entries()) {
        const blocks = demo.repeat ? [{ repeat: demo.repeat, body: demo.arrows }] : demo.arrows;
        const frames = traceProgram(demo.rows, blocks);
        assert.deepEqual(
            frames.map((frame) => frame.at),
            targets[i],
            demo.label
        );
    }
});
