import test from 'node:test';
import assert from 'node:assert/strict';

import { markListening, listeningBooks, listeningRound } from '../src/utils/learning/listening.js';

test('七个年级的 168 句听辨各有三个不同的中文选项，本课与随机练习不跨年级', () => {
    assert.equal(listeningBooks.length, 7);
    for (const { cards, keys } of listeningBooks) {
        assert.equal(new Set(keys).size, 24);
        const section = { stars: keys.slice(5), pending: [] };
        for (const card of cards) {
            const set = listeningRound(cards, section, card.title, 'lesson');
            assert.equal(set.length, 3);
            assert.ok(set.includes(card));
            assert.equal(new Set(card.choices).size, 3);
            assert.ok(card.choices.includes(card.meaning));
        }
        const mixed = listeningRound(cards, section, '', 'mix');
        assert.deepEqual(new Set(mixed.map((item) => item.line)), new Set(keys.slice(0, 5)));
        assert.equal(listeningRound(cards, { stars: keys }, '', 'mix').length, 5);
    }
});

test('只保留教材中的错句，重复加入不叠加，独立听对逐句移出', () => {
    const { cards, restore, keys } = listeningBooks[4];
    const section = restore(keys, { pending: ['旧课', ...keys.slice(0, 7), keys[2]] });
    assert.equal(section.pending.length, 7);
    assert.equal(listeningRound(cards, section, '', 'retry').length, 5);
    for (const line of keys) {
        markListening(section, line, false);
        markListening(section, line, false);
        assert.equal(section.pending.filter((x) => x === line).length, 1);
        markListening(section, line, true);
    }
    assert.deepEqual(listeningRound(cards, section, '', 'retry'), []);
    assert.deepEqual(restore(keys, { pending: 42 }), { pending: [] });
});
