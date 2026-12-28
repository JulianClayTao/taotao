import test from 'node:test';
import assert from 'node:assert/strict';

import {
    testimony,
    inferLinks,
    patrolChoices,
    consistentLinks,
    pairInformation
} from '../src/utils/games/patrol.js';
import { gameRegistry } from '../src/config/gameRegistry.js';
import { seededRandom } from '../src/utils/games/session.js';
import { tableChoices, actionTargets } from '../src/utils/games/tableInput.js';
import { createGame as wolves } from '../src/services/games/werewolf.js';
import { newRecord } from '../src/utils/games/arcadeRecords.js';
import { ArcadeSession } from '../src/services/games/ArcadeSession.js';
import { damage, strike } from '../src/services/games/kingdoms/combat.js';
import { plansFor, stratagem, strategyView } from '../src/services/games/kingdoms/stratagem.js';
import { KingdomTable } from '../src/services/games/kingdoms/KingdomTable.js';

function freshTable() {
    const table = new KingdomTable('关羽', 'army', seededRandom(15), { variant: 'stratagem' });
    for (const seat of table.seats) {
        seat.hand = [];
        seat.skills = [];
        seat.hp = seat.max = 5;
    }
    table.round = 1;
    return table;
}

function duel(table, left, right) {
    const gen = stratagem(table);
    const own = gen.next().value;
    assert.equal(own.actor, 0);
    const rival = gen.next(own.actions.find((a) => a.name === left)).value;
    assert.equal(rival.actor, 1);
    assert.ok(gen.next(rival.actions.find((a) => a.name === right)).done);
    return strategyView(table);
}

test('双将斗策 · 三策循环相克，平局同时生效，下一轮分别禁用上次的选择', () => {
    for (const [left, right] of [
        ['破军', '调粮'],
        ['调粮', '固守'],
        ['固守', '破军']
    ]) {
        for (const [a, b, winner] of [
            [left, right, 0],
            [right, left, 1],
            [left, left, null]
        ]) {
            const table = freshTable();
            const view = duel(table, a, b);
            assert.equal(view.history[0].winner, winner);
            assert.equal(view.count, 1);
            assert.equal(view.counters, Number(winner === 0));
            for (const [i, choice] of [a, b].entries()) {
                const won = winner === null || winner === i;
                assert.equal(table.seats[i].hand.length, won && choice === '调粮' ? 2 : 0);
                assert.equal(view.active[i], won && choice !== '调粮' ? choice : null);
                const legal = plansFor(table, i);
                assert.equal(legal.length, 2);
                assert.ok(!legal.some((p) => p.name === choice));
            }
            const next = stratagem(table);
            next.next();
            assert.deepEqual(table.strategy.active, [null, null]);
        }
    }
});

test('双将斗策 · 后选 AI 与用户帧均不能读取本轮尚未揭晓的另一策', () => {
    const base = newRecord('kingdoms', { setup: { variant: 'stratagem' } });
    const scores = [];
    for (const index of [0, 1, 2]) {
        const s = new ArcadeSession('kingdoms', structuredClone(base));
        s.play('human', index);
        assert.deepEqual(s.frame().options, []);
        assert.deepEqual(s.frame().snapshot.strategy.history, []);
        scores.push(s.options.map(({ name, score, prediction }) => [name, score, prediction]));
        s.play('bot', null, 'hard');
        assert.equal(s.snapshot.strategy.count, 1);
        assert.equal(s.frame().moment, s.snapshot.strategy.history[0].signal);
    }
    assert.deepEqual(scores[0], scores[1]);
    assert.deepEqual(scores[1], scores[2]);
});

test('双将斗策 · 固守只抵一次，破军不能绕过藤甲，杀实际命中后才消耗加伤', () => {
    const table = freshTable();
    duel(table, '固守', '破军');
    assert.ok(damage(table, 0, 1, 1).next().done);
    assert.equal(table.seats[0].hp, 5);
    assert.ok(damage(table, 0, 1, 1).next().done);
    assert.equal(table.seats[0].hp, 4);
    duel(table, '破军', '调粮');
    table.seats[1].equip.防具 = { name: '藤甲' };
    assert.ok(strike(table, 0, 1, '杀', []).next().done);
    assert.equal(table.strategy.active[0], '破军');
    delete table.seats[1].equip.防具;
    assert.ok(strike(table, 0, 1, '杀', []).next().done);
    assert.equal(table.seats[1].hp, 3);
    assert.equal(table.strategy.active[0], null);
    assert.ok(strike(table, 0, 1, '杀', []).next().done);
    assert.equal(table.seats[1].hp, 2);
});

test('双影夜巡 · 参照、比对均排除本人，交换顺序不能重复验人', () => {
    const s = new ArcadeSession(
        'werewolf',
        newRecord('werewolf', { trial: { index: 0, legend: true } })
    );
    s.play('bot');
    assert.equal(s.snapshot.playerRole, '巡夜人');
    assert.equal(s.options.filter((a) => a.kind === '参照').length, 8);
    assert.ok(!s.options.some((a) => a.target === 0));
    const a = s.suggest();
    assert.match(a.reason, /26 种两人同阵营，30 种不同/);
    s.play('human', a.index);
    assert.equal(s.snapshot.patrol.anchor, a.target);
    assert.ok(s.snapshot.board[a.target].reference);
    assert.ok(!s.options.some((m) => m.target === 0 || m.target === a.target));
    const b = s.suggest();
    assert.ok(a.reason.includes(s.snapshot.board[b.target].label));
    assert.match(b.reason, /26 种两人同阵营，30 种不同/);
    s.play('human', b.index);
    const { claims, privateLinks, anchor } = s.snapshot.patrol;
    assert.equal(privateLinks.length, 1);
    assert.equal(claims.length, 0);
    assert.equal(anchor, null);
    assert.equal(s.frame().moment, '验影');
    const choices = patrolChoices(
        s.snapshot.board.map((p) => p.label),
        [a.target, b.target],
        privateLinks,
        b.target
    );
    assert.deepEqual(
        choices.map((m) => m.kind),
        ['跳过']
    );
});

test('双影夜巡 · 未公开的电脑巡查与目标不会出现在普通玩家帧或公开记录', () => {
    const game = wolves(seededRandom(88), { variant: 'patrol', role: '平民', badge: false });
    let saw = false;
    while (game.view().night) {
        const actions = game.actions();
        const act = actions[0];
        if (act.kind === '比对') saw = true;
        const view = game.view();
        assert.equal(view.status, '夜间行动中');
        assert.equal(view.turn, 1);
        assert.ok(!view.board.some((p) => p.reference || p.active));
        assert.deepEqual(view.patrol, { privateLinks: [], claims: [], anchor: null });
        game.play(act);
    }
    assert.ok(saw);
    assert.deepEqual(game.view().patrol.privateLinks, []);
    assert.ok(!game.view().history.some((line) => line.includes('你的巡查')));
});

test('双影夜巡 · 伪证只含可选公开关系，每夜限额和互换顺序均生效', () => {
    const names = ['我', '甲', '乙', '丙'];
    const claims = [{ speaker: 0, a: 1, b: 2, same: false, night: 1 }];
    const statements = (night) => testimony(names, [1, 2, 3], [], claims, 0, night, true);
    assert.equal(statements(1).length, 0);
    const list = statements(2);
    assert.equal(list.length, 4);
    assert.ok(list.every((a) => a.link.b === 3));
    assert.deepEqual(Object.keys(list[0].link).sort(), ['a', 'b', 'same']);
    const view = new ArcadeSession(
        'werewolf',
        newRecord('werewolf', { trial: { legend: true, index: 1 } })
    );
    for (let i = 0; i < 60 && !view.snapshot.result; i++) {
        const option = view.frame().options.find((a) => a.pair);
        if (option) {
            const focus = option.pair.b;
            const visible = tableChoices(
                gameRegistry.werewolf,
                view.frame().options,
                view.snapshot,
                { source: null, focus }
            );
            assert.ok(visible.buttons.some((a) => a.index === option.index));
            assert.ok(visible.buttons.every((a) => actionTargets(a).includes(focus)));
            const suggestion = view.suggest({ source: null, target: focus });
            assert.ok(actionTargets(suggestion).includes(focus));
            view.play('human', option.index);
            const claim = view.snapshot.patrol.claims.find((c) => c.speaker === 0);
            assert.deepEqual(claim, { ...option.pair, night: 1, speaker: 0 });
            assert.equal(view.frame().moment, '对证');
            return;
        }
        const action = view.options.find((a) => a.kind === '上警') ?? view.options[0];
        view.apply(action, { by: view.snapshot.turn ? 'bot' : 'human' });
    }
    assert.fail('应当有冒认选项');
});

test('双影夜巡 · 私查沿相同与不同关系传递，假证词不能直接确定阵营', () => {
    const links = [
        { a: 1, b: 2, same: false },
        { a: 2, b: 3, same: false },
        { a: 4, b: 2, same: true }
    ];
    const deductions = inferLinks(links);
    assert.equal(deductions.length, 3);
    assert.ok(deductions.some((l) => l.a === 1 && l.b === 3 && l.same));
    assert.ok(deductions.some((l) => l.a === 1 && l.b === 4 && !l.same));
    const mask = (1 << 1) | (1 << 3);
    assert.equal(consistentLinks(mask, links, [{ speaker: 1, a: 2, b: 3, same: true }], 0), true);
    assert.equal(consistentLinks(mask, links, [{ speaker: 2, a: 1, b: 3, same: true }], 0), false);
    assert.equal(consistentLinks(mask, null, [{ speaker: 2, a: 1, b: 3, same: true }], null), true);
    assert.equal(pairInformation([2, 8], 1, 2), 0.5);
    assert.equal(pairInformation([2, 4], 1, 2), 0);
});
