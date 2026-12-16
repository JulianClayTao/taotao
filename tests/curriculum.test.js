import test from 'node:test';
import assert from 'node:assert/strict';

import { paths, years, validYear } from '../src/config/curriculum/paths.js';
import { matchesTrial, describeTrial, experimentsFor } from '../src/utils/learning/evidence.js';
import {
    arrange,
    schedule,
    dueTitles,
    nextLesson,
    routeYears,
    sentencePieces
} from '../src/utils/learning/curriculum.js';
import { alphabet } from '../src/config/curriculum/alphabet.js';
import { journeys } from '../src/config/curriculum/journeys.js';
import { dialogues } from '../src/config/curriculum/dialogues.js';

test('每个年级的语文、英语、科学和实践课内容可演示、重组和检验', () => {
    let count = 0;
    for (const path of paths) {
        const chapters = routeYears(path.id);
        assert.equal(chapters.length, years.length);
        for (const [grade, chapter] of chapters.entries()) {
            assert.equal(
                chapter.units.length,
                { english: 8, laboratory: 7, projects: 7, music: 4, art: 4, hobbies: 4 }[path.id] ??
                    6
            );
            assert.equal(new Set(chapter.keys).size, chapter.units.length);
            for (const item of chapter.units) {
                count++;
                assert.ok(item.guide && item.title);
                if (path.id === 'english') {
                    assert.equal(item.cards.length, 3);
                    for (const [sentence, meaning] of item.cards) {
                        assert.ok(meaning);
                        const pieces = sentencePieces(sentence, grade);
                        assert.ok(pieces.length >= 2 && pieces.length <= 6, sentence);
                        assert.equal(pieces.join(' '), sentence);
                        assert.notDeepEqual(arrange(pieces), pieces);
                    }
                    continue;
                }
                assert.ok(item.project);
                if (path.id === 'music') {
                    assert.match(item.score, /^[0-7]{4,8}$/);
                    continue;
                }
                if (item.park) {
                    assert.equal(path.id, 'projects');
                    assert.equal(item.park.goals.length, 2);
                    continue;
                }
                if (path.id === 'projects' || path.id === 'art') {
                    assert.equal(item.steps.length, 3);
                    continue;
                }
                if (path.id === 'hobbies' && item.pattern) {
                    assert.ok(['flight', 'loom'].includes(item.kind));
                    continue;
                }
                if (path.id === 'hobbies') assert.equal(item.trials.length, 2);
                else if (path.id === 'laboratory') assert.ok(item.lab);
                else {
                    assert.equal(new Set(item.lines).size, 3);
                    assert.ok(item.clue && item.lines[item.evidence]);
                }
                assert.ok(item.reason && item.question);
                assert.equal(new Set(item.choices).size, 3);
            }
        }
    }
    assert.equal(count, 280);
});

test('掌握后间隔复习，重复作答不提前跳级，提示后回到待练，作品损坏时恢复其余内容', () => {
    const chapter = routeYears('reading')[2];
    const [a, b] = chapter.keys;
    const entry = chapter.restore(chapter.keys, {
        records: {
            [a]: {
                note: '小书',
                height: 9999,
                checks: 9,
                lines: [{}, null, { color: 0, d: 'M2 3 L4 5' }]
            },
            [b]: { height: 720 },
            bad: {}
        }
    });
    assert.deepEqual(entry.records[a], { note: '小书', lines: [{ color: 0, d: 'M2 3 L4 5' }] });
    assert.equal(entry.records[b].height, 720);
    assert.equal(entry.records.bad, undefined);
    Object.assign(entry, { stars: [a], at: a });
    assert.equal(nextLesson(entry, chapter), b);
    const row = entry.records[a];
    schedule(row, true, 10);
    schedule(row, true, 10);
    assert.equal(row.due, 11);
    assert.deepEqual(dueTitles(entry, 10), []);
    assert.deepEqual(dueTitles(entry, 11), [a]);
    schedule(row, true, 11);
    assert.equal(row.due, 14);
    schedule(row, false, 12);
    assert.deepEqual(dueTitles(entry, 12), [a]);
    schedule(row, true, 12);
    assert.equal(row.due, 13);
    assert.equal(validYear('6'), true);
    for (const id of ['07', '-1', null, 'abc', [], 3]) assert.equal(validYear(id), false);
});
test('所有年级的实验都有可达到的观察条件和具体记录', () => {
    const limits = {
        start: [0, 12],
        inlet: [0, 4],
        outlet: [0, 4],
        beats: [1, 6],
        distance: [3, 11],
        a: [0, 3],
        b: [0, 3],
        left: [1, 3],
        right: [1, 3],
        rotation: [0, 4],
        phase: [0, 2],
        freq: [1, 3],
        amp: [1, 3]
    };
    for (const [grade, chapter] of routeYears('laboratory').entries()) {
        for (const { lab } of chapter.units) {
            const trials = experimentsFor(lab, grade);
            assert.ok(trials.length);
            for (const goal of trials) {
                assert.ok(matchesTrial(goal, goal));
                assert.ok(!matchesTrial(goal, {}));
                assert.ok(describeTrial(lab, goal));
                for (const [name, value] of Object.entries(goal)) {
                    if (['wet', 'light'].includes(name)) {
                        assert.equal(typeof value, 'boolean');
                        continue;
                    }
                    const [min, max] = limits[name];
                    assert.ok(value >= min && value <= max);
                }
            }
        }
    }
});
test('七条跨学科路线的每一站都属于对应学段，最后一站留下作品', () => {
    assert.equal(journeys.length, years.length);
    for (const [grade, trail] of journeys.entries()) {
        assert.equal(trail.length, 5);
        assert.equal(trail.at(-1)[0], 'projects');
        for (const [id, key, tip] of trail) {
            assert.ok(routeYears(id)[grade].keys.includes(key), key);
            assert.ok(tip);
        }
    }
});
test('字母例词按顺序覆盖大小写字母，X 练习词尾', () => {
    assert.equal(alphabet.length, 26);
    for (const [i, [word, meaning]] of alphabet.entries()) {
        assert.ok(meaning);
        const letter = String.fromCharCode(97 + i);
        assert.equal(i === 23 ? word.at(-1) : word[0], letter);
    }
});

test('英语对话按年级衔接课题，每幕两条故事线可分别记星和重听', () => {
    const chapters = routeYears('english');
    assert.equal(dialogues.length, chapters.length);
    for (const [grade, scenes] of dialogues.entries()) {
        const lines = new Set();
        assert.equal(scenes.length, 3);
        assert.equal(new Set(scenes.map((item) => item.prompt)).size, scenes.length);
        for (const scene of scenes) {
            assert.ok(chapters[grade].keys.includes(scene.title), scene.title);
            assert.ok(scene.prompt && scene.meaning);
            assert.equal(scene.paths.length, 2);
            assert.notEqual(scene.paths[0].reply, scene.paths[1].reply);
            for (const path of scene.paths) {
                lines.add(path.line);
                assert.ok(path.line && path.meaning && path.reply && path.translation);
                assert.ok(path.answer && path.answerMeaning && path.other);
                assert.notEqual(path.answer, path.other);
                assert.ok(path.hint && path.ending);
            }
        }
        assert.equal(lines.size, 6);
    }
});

test('排序题空数据和单项不添加空白块，也不修改原题', () => {
    assert.deepEqual(arrange([]), []);
    const source = Object.freeze(['一']);
    assert.deepEqual(arrange(source), ['一']);
    const pair = Object.freeze(['先', '后']);
    assert.deepEqual(arrange(pair), ['后', '先']);
});

test('阅读的两次提示对应本篇原文，三排仿写词句能组成八种不同的短文', () => {
    const cards = new Set();
    for (const chapter of routeYears('reading')) {
        for (const item of chapter.units) {
            assert.ok(item.nudge && item.cue && item.proof && item.writing);
            assert.ok(
                item.lines.some((s) => s.includes(item.cue)),
                item.title
            );
            assert.ok(item.lines[item.evidence].includes(item.proof), item.title);
            assert.equal(item.phrases.length, 3);
            let versions = [''];
            for (const pair of item.phrases) {
                assert.equal(pair.length, 2);
                assert.ok(pair.every((piece) => piece.trim()));
                const next = [];
                for (const version of versions)
                    for (const piece of pair) next.push(version + piece);
                versions = next;
            }
            assert.equal(new Set(versions).size, 8);
            assert.ok(
                versions.every((text) => /[。！？]”?$/.test(text)),
                item.title
            );
            cards.add(item.writing);
        }
    }
    assert.equal(cards.size, 42);
});
