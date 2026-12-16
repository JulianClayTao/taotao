import test from 'node:test';
import assert from 'node:assert/strict';

import { paths, years, validYear } from '../src/config/curriculum/paths.js';
import {
    arrange,
    schedule,
    dueTitles,
    nextLesson,
    routeYears,
    sentencePieces
} from '../src/utils/learning/curriculum.js';

test('每个年级的语文、英语、科学和实践课内容可演示、重组和检验', () => {
    let count = 0;
    for (const path of paths) {
        const chapters = routeYears(path.id);
        assert.equal(chapters.length, years.length);
        for (const [grade, chapter] of chapters.entries()) {
            assert.equal(chapter.units.length, path.id === 'english' ? 8 : 6);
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
                if (path.id === 'projects') {
                    assert.equal(item.steps.length, 3);
                    continue;
                }
                if (path.id === 'laboratory') assert.ok(item.lab);
                else assert.equal(item.lines.length, 3);
                assert.ok(item.reason && item.question);
                assert.equal(new Set(item.choices).size, 3);
            }
        }
    }
    assert.equal(count, 182);
});

test('掌握后间隔复习，重复作答不提前跳级，提示后回到待练，作品损坏时恢复其余内容', () => {
    const chapter = routeYears('reading')[2];
    const [a, b] = chapter.keys;
    const entry = chapter.restore(chapter.keys, {
        records: {
            [a]: { note: '小书', checks: 9, lines: [{}, null, { color: 0, d: 'M2 3 L4 5' }] },
            bad: {}
        }
    });
    assert.deepEqual(entry.records[a], { note: '小书', lines: [{ color: 0, d: 'M2 3 L4 5' }] });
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
