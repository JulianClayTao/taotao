import test from 'node:test';
import assert from 'node:assert/strict';

import { mail, rows, deliveries } from '../src/config/typing.js';
import { fingerFor, nextLetter, pinyinKeys, practiceKey } from '../src/utils/learning/keyboard.js';

test('定位键开始的 26 封信覆盖全部指法，拼音两组图卡不缺字', () => {
    const [letters, copy, spell] = deliveries;
    assert.deepEqual(letters.keys.slice(0, 2), ['F', 'J']);
    assert.equal(letters.keys.length, 26);
    assert.deepEqual([...letters.keys].sort(), [...rows.join('')].sort());
    for (const key of letters.keys) assert.ok(fingerFor(key));
    assert.equal(fingerFor('F'), '左手食指');
    assert.equal(fingerFor('J'), '右手食指');
    assert.equal(new Set(copy.keys).size, 48);
    assert.deepEqual(copy.keys, spell.keys);
    copy.keys.forEach((key, index) => {
        assert.equal(mail[key].index, index);
        assert.equal(mail[key].word[0], key);
        assert.ok(mail[key].sentence);
        assert.equal(new Set(mail[key].choices).size, 3);
        assert.ok(mail[key].choices.includes(mail[key].final));
        assert.match(mail[key].keys, /^[A-Z]{2,5}$/);
    });
});

test('声调无需输入，ü 和 u 在键盘上对应不同按键', () => {
    assert.equal(pinyinKeys('lǜ'), 'LV');
    assert.equal(pinyinKeys('lù'), 'LU');
    assert.equal(mail['青'].keys, 'QING');
    assert.equal(mail['猫'].keys, 'MAO');
});

test('仅处理练习键，忽略组合快捷键、输入法组字和持续长按', () => {
    const input = { key: 'f', code: 'KeyF' };
    for (const flag of ['altKey', 'ctrlKey', 'metaKey', 'isComposing', 'repeat']) {
        assert.equal(practiceKey({ ...input, [flag]: true }), '');
    }
    assert.equal(practiceKey(input), 'F');
    assert.equal(practiceKey({ key: 'w' }), 'W');
    assert.equal(practiceKey({ key: 'Delete' }), '');
    assert.equal(practiceKey({ key: 'Enter' }), 'Enter');
    assert.equal(practiceKey({ key: 'Backspace' }), 'Backspace');
});

test('按错保留正确前缀，退格不越界，投递完成后不再改写', () => {
    assert.equal(nextLetter('MAO', 0, 'M'), 1);
    assert.equal(nextLetter('MAO', 1, 'O'), 1);
    assert.equal(nextLetter('MAO', 1, 'Backspace'), 0);
    assert.equal(nextLetter('MAO', 0, 'Backspace'), 0);
    assert.equal(nextLetter('MAO', 2, 'O'), 3);
    assert.equal(nextLetter('MAO', 3, 'Backspace'), 3);
});
