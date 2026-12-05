import test from 'node:test';
import assert from 'node:assert/strict';

import { armyDeck, generals } from '../src/config/kingdomsArmy.js';
import { createGame } from '../src/services/games/kingdoms.js';
import { forms, damage, respond, useForm } from '../src/services/games/kingdoms/combat.js';
import { trick } from '../src/services/games/kingdoms/tricks.js';
import { KingdomTable } from '../src/services/games/kingdoms/KingdomTable.js';

test('点将后苦肉可以进入求桃，求桃期间不能提前领取两张牌', (t) => {
    // 固定洗牌顺序，直接从黄盖主公的第一回合检查连续主动发动。
    t.mock.method(Math, 'random', () => 0.999);
    const game = createGame('黄盖');
    const opening = game.view();
    assert.equal(opening.board[0].label, '黄盖');
    assert.equal(new Set(opening.board.map((p) => p.label)).size, 5);
    assert.equal(opening.turn, 0);
    for (let i = 0; i < 5; i++) {
        const previous = game.view().board[0].note.match(/手牌 (\d+)/)[1];
        game.play(game.actions().find((a) => a.name === '苦肉'));
        const next = game.view();
        const hand = Number(next.board[0].note.match(/手牌 (\d+)/)[1]);
        assert.equal(hand, Number(previous) + (i === 4 ? 0 : 2));
        assert.equal(next.cues[0].kind, 'skill');
    }
    assert.deepEqual(
        game.view().cues.map((c) => c.kind),
        ['skill', 'dying']
    );
    for (let i = 0; i < 5; i++) {
        assert.deepEqual(game.view().rescue, { victim: 0, responder: i, needed: 1 });
        game.play(game.actions().find((a) => a.name === '放弃'));
    }
    assert.ok(game.view().board[0].dead);
    assert.equal(game.view().rescue, null);
});

test('两副牌的印刷点数、实体编号和版本隔离', () => {
    const classic = armyDeck('classic'),
        army = armyDeck('army');
    assert.equal(classic.length, 108);
    assert.equal(army.length, 160);
    const key = (c) => c.suit + c.rank + c.name;
    const remaining = army.map(key);
    for (const c of classic) {
        const slot = remaining.indexOf(key(c));
        assert.notEqual(slot, -1);
        remaining.splice(slot, 1);
    }
    assert.equal(remaining.length, 52);
    for (const [deck, count] of [
        [classic, 4],
        [army, 7]
    ]) {
        assert.equal(deck.filter((c) => c.name === '无懈可击').length, count);
        assert.equal(new Set(deck.map((c) => c.id)).size, deck.length);
        assert.ok(deck.every((c) => c.rank >= 1 && c.rank <= 13));
    }
    assert.equal(
        classic.some((c) => ['雷杀', '火杀', '酒', '铁索连环'].includes(c.name)),
        false
    );
});

function fixture() {
    const m = new KingdomTable(null, 'army');
    m.turn = 0;
    for (const s of m.seats) {
        s.skills = [];
        s.hand = [];
        s.hp = s.max = 4;
    }
    return m;
}

test('连续无懈按奇偶抵消，五谷对下个席位重新开启响应', () => {
    const m = fixture();
    // 固定明牌，避免先选到无懈可击而合法产生第四次响应。
    m.deck = armyDeck()
        .filter((c) => c.name === '杀')
        .slice(0, 2);
    const counters = armyDeck().filter((c) => c.name === '无懈可击');
    m.seats[1].hand.push(counters[0]);
    m.seats[3].hand.push(counters[1], counters[2]);
    const g = trick(m, 0, '五谷丰登', [0, 1], []);
    let s = g.next();
    function choose(name) {
        const a = s.value.actions.find((o) => o.name === name);
        assert.ok(a);
        s = g.next(a);
    }
    assert.equal(s.value.actor, 1);
    choose('无懈可击');
    choose('无懈可击');
    choose('放弃');
    assert.equal(s.value.phase, '分牌');
    choose('选牌');
    choose('无懈可击');
    assert.ok(s.done);
    assert.equal(m.seats[0].hand.length, 1);
    assert.equal(m.seats[1].hand.length, 0);
    assert.equal(m.revealed.length, 0);
});

test('武圣主动出杀指向指定席，响应出杀只在发动席亮技', () => {
    const m = fixture();
    const seat = 2;
    m.seats[seat].skills = ['武圣'];
    m.seats[seat].hand = armyDeck()
        .filter((c) => c.suit === '♥' && c.name === '桃')
        .slice(0, 2);
    const attack = forms(m, seat, '杀')[0];
    assert.equal(useForm(m, seat, attack, 0).next().done, true);
    assert.equal(m.cues[1].attack, true);
    assert.deepEqual([m.cues[1].suit, m.cues[1].rank], [attack.cost[0].suit, attack.cost[0].rank]);
    const response = respond(m, seat, '杀', 1);
    const choice = response.next().value.actions.find((a) => a.skill === '武圣');
    assert.equal(response.next(choice).done, true);
    assert.equal(m.cues.at(-1).attack, undefined);
    assert.deepEqual(
        m.cues.map(({ kind, target }) => [kind, target]),
        [
            ['skill', 0],
            ['card', 0],
            ['skill', seat],
            ['card', 1]
        ]
    );
});

test('铁索属性伤害传导并重置；两次急救依序补足负体力', () => {
    const m = fixture();
    m.seats[1].linked = m.seats[2].linked = true;
    m.seats[1].hp = 1;
    m.seats[3].skills = ['急救'];
    m.seats[3].hand = armyDeck()
        .filter((c) => c.suit === '♥' && c.name === '杀')
        .slice(0, 2);
    const g = damage(m, 1, 0, 2, '火');
    let step = g.next(),
        saves = 0;
    while (!step.done) {
        const { actor, actions } = step.value;
        const action = actions.find((a) => a.name === (actor === 3 ? '桃' : '放弃'));
        assert.ok(action);
        step = g.next(action);
        if (actor === 3) {
            saves++;
            assert.equal(m.seats[1].hp, saves - 1);
        }
    }
    assert.equal(saves, 2);
    const heals = m.cues.filter((cue) => cue.name === '急救');
    assert.equal(heals.length, 2);
    for (const cue of heals)
        assert.deepEqual([cue.seat, cue.target, cue.convertedTo], [3, 1, '桃']);
    assert.equal(m.seats[2].hp, 2);
    assert.equal(m.seats[1].linked || m.seats[2].linked, false);
    assert.deepEqual(
        m.cues.map((c) => c.kind),
        ['dying', 'skill', 'card', 'skill', 'card', 'saved']
    );
});

test('二十五将分别在经典和军争实战至身份结算，验证牌、技能和转化特效', (t) => {
    let seed = 114;
    t.mock.method(
        Math,
        'random',
        () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
    );
    const played = new Set(),
        skills = new Set(),
        conversions = new Set();
    for (const mode of ['classic', 'army'])
        for (let j = 0; j < 100; j++) {
            const g = createGame(generals[j % generals.length][0], mode);
            let serial = 0;
            for (let n = 0; !g.view().result && n < 4500; n++) {
                const opts = g.actions(),
                    a = g.choose(opts, ['easy', 'medium', 'hard'][j % 3]);
                assert.ok(opts.includes(a));
                g.play(a);
                for (const cue of g.view().cues) {
                    assert.ok(cue.serial > serial);
                    serial = cue.serial;
                    if (cue.kind === 'card') played.add(cue.name);
                    if (cue.kind === 'skill') skills.add(cue.name);
                    if (cue.name === '龙胆') conversions.add(cue.convertedTo);
                }
            }
            assert.match(g.view().result, /胜利/);
        }
    assert.deepEqual(played, new Set(armyDeck().map((c) => c.name)));
    assert.deepEqual(conversions, new Set(['杀', '闪']));
    for (const name of ['武圣', '龙胆', '英姿', '集智', '咆哮', '马术', '急救', '枭姬', '苦肉'])
        assert.ok(skills.has(name), name);
});
