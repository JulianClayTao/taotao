import test from 'node:test';
import assert from 'node:assert/strict';

import { tableCourse, timesCourse, divisionCourse } from '../src/config/factors.js';
import { chant, factorPlan, factorChoices } from '../src/utils/learning/factorPlan.js';
import { practicePath } from '../src/utils/learning/practicePath.js';

test('九九表能正反查全部 81 对因数，同一句口诀只占一颗星，两种练习都可直达', () => {
    const stars = new Set();
    assert.equal(tableCourse.items.length, 81);
    const expected = [
        '一一得一',
        '一二得二 二二得四',
        '一三得三 二三得六 三三得九',
        '一四得四 二四得八 三四十二 四四十六',
        '一五得五 二五一十 三五十五 四五二十 五五二十五',
        '一六得六 二六十二 三六十八 四六二十四 五六三十 六六三十六',
        '一七得七 二七十四 三七二十一 四七二十八 五七三十五 六七四十二 七七四十九',
        '一八得八 二八十六 三八二十四 四八三十二 五八四十 六八四十八 七八五十六 八八六十四',
        '一九得九 二九十八 三九二十七 四九三十六 五九四十五 六九五十四 七九六十三 八九七十二 九九八十一'
    ];
    for (const { size, groups, key, star } of tableCourse.items) {
        const a = Math.min(size, groups);
        const b = Math.max(size, groups);
        assert.equal(chant(size, groups), expected[b - 1].split(' ')[a - 1]);
        assert.equal(star, a + '×' + b);
        stars.add(star);
        assert.ok(timesCourse.items.some((item) => item.key === key));
        assert.ok(divisionCourse.items.some((item) => item.key === size * groups + '÷' + groups));
    }
    assert.equal(stars.size, 45);
});

for (const course of [timesCourse, divisionCourse]) {
    test(course.name + '八关从平分和连加到整十整百，所有演示、单位、答案和选项一致', () => {
        const { items, topics } = course;
        assert.equal(topics.length, 8);
        const keys = items.map((item) => item.key);
        assert.equal(new Set(keys).size, items.length);
        for (const topic of topics) {
            const count = items.filter((item) => item.kind === topic.kind).length;
            assert.ok(count > 0 && count <= 16);
        }
        for (const [index, item] of items.entries()) {
            const { size, groups, unit, divide } = item;
            const { expression, steps, answer } = factorPlan(item);
            assert.equal(expression.replaceAll(' ', ''), item.key);
            assert.ok(groups >= 1 && groups <= 9 && size >= 0 && size <= 9);
            assert.ok(size * groups * unit <= 1000);
            assert.equal(answer, divide ? size * unit : size * unit * groups);
            assert.equal(steps.at(-1).answer, answer);
            let placed = 0;
            for (const step of steps) {
                assert.equal(step.before, placed);
                assert.ok(step.after >= placed);
                placed = step.after;
                assert.doesNotMatch(step.prompt + step.explanation, /NaN|undefined/);
                const choices = factorChoices(step.answer, step.unit);
                assert.equal(new Set(choices).size, 3);
                assert.ok(choices.includes(step.answer));
                assert.ok(choices.every((n) => Number.isInteger(n) && n >= 0 && n <= 1000));
                if (step.line.includes('□')) {
                    assert.equal(step.line, groups + ' × □ = ' + size * groups);
                    assert.equal(groups * step.answer, size * groups);
                    continue;
                }
                const tokens = step.line.split(' ');
                let value = Number(tokens[0]);
                for (let j = 1; j < tokens.length; j += 2) {
                    const n = Number(tokens[j + 1]);
                    if (tokens[j] === '+') value += n;
                    if (tokens[j] === '−') value -= n;
                    if (tokens[j] === '×') value *= n;
                    if (tokens[j] === '÷') value /= n;
                }
                assert.equal(value, step.answer, step.line);
            }
            assert.equal(placed, divide || !size ? size : groups);
            const { next } = practicePath(course, index, keys.slice(0, index + 1));
            assert.equal(next.item, items[(index + 1) % items.length]);
        }
    });
}
