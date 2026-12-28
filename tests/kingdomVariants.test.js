import { Object3D } from 'three';
import test from 'node:test';
import assert from 'node:assert/strict';

import { skillMarks } from '../src/config/skillMarks.js';
import { skillShows } from '../src/config/skillShows.js';
import { armyDeck, generals, weaponRange } from '../src/config/kingdomsArmy.js';
import { cardRule, courtRoles, skillRules } from '../src/config/kingdomsDeck.js';
import { seededRandom } from '../src/utils/games/session.js';
import { createGame } from '../src/services/games/kingdoms.js';
import { newRecord } from '../src/utils/games/arcadeRecords.js';
import { skillMotions } from '../src/services/games/skillMotions.js';
import { ArcadeSession } from '../src/services/games/ArcadeSession.js';
import { command } from '../src/services/games/kingdoms/siege.js';
import { runTurns } from '../src/services/games/kingdoms/turns.js';
import { damage, loseLife, blocksSlash } from '../src/services/games/kingdoms/combat.js';
import { useSkill, drawPhase, activeSkills } from '../src/services/games/kingdoms/generals.js';
import { KingdomTable } from '../src/services/games/kingdoms/KingdomTable.js';

test('牌面说明 · 两套牌堆的每一种手牌都有规则，武器射程与实际配置一致', () => {
    for (const [mode, count] of [
        ['classic', 32],
        ['army', 43]
    ]) {
        const names = new Set(armyDeck(mode).map((card) => card.name));
        assert.equal(names.size, count);
        for (const name of names) {
            const rule = cardRule(name);
            assert.ok(rule, name);
            assert.doesNotMatch(rule, /undefined/);
            if (weaponRange[name]) assert.ok(rule.startsWith('攻击范围 ' + weaponRange[name]));
        }
    }
    assert.match(cardRule('赤兔'), /减 1/);
    assert.match(cardRule('的卢'), /加 1/);
});

test('新将 · 平面印记齐全，3D 道具任意采样均可重播且有独立的动作', () => {
    for (const [hero, skill] of generals.slice(25)) {
        const show = skillShows[skill];
        assert.ok(skillMarks[skill].startsWith('M'), hero);
        for (const i of show.props.keys()) {
            const actor = new Object3D();
            const sample = (t) => {
                skillMotions[skill](actor, i, t);
                actor.updateMatrix();
                const values = actor.matrix.toArray();
                assert.ok(values.every(Number.isFinite), hero);
                return values;
            };
            const middle = sample(0.5);
            assert.notDeepEqual(sample(1), sample(0), hero);
            assert.deepEqual(sample(0.5), middle, hero);
        }
    }
});

function opening(hero, variant = 'duel') {
    const table = new KingdomTable(hero, 'army', () => 0.999, { variant });
    table.round = 1;
    table.used = new Set();
    return table;
}

function resolve(steps, select = (options) => options[0]) {
    let current = steps.next();
    while (!current.done) {
        current = steps.next(select(current.value.actions));
    }
}

function defeat(table, seat) {
    resolve(loseLife(table, seat, 8), (options) => options.find((a) => a.name === '放弃'));
}

test('八人身份 · 阵营配比、指定身份、座次环绕、阵亡后距离与身份隐藏', () => {
    const table = opening('刘备', 'court');
    assert.deepEqual(
        table.seats.map((s) => s.role),
        courtRoles
    );
    assert.deepEqual(table.order(6), [6, 7, 0, 1, 2, 3, 4, 5]);
    assert.ok(table.has(0, '激将'));
    assert.equal(table.seats[0].hp, 5);
    assert.equal(table.distance(0, 6), 2);
    defeat(table, 7);
    assert.equal(table.distance(0, 6), 1);
    assert.equal(table.result, '');
    const game = createGame('刘备', 'army', seededRandom(332), { variant: 'court', role: '忠臣' });
    assert.equal(game.view().playerRole, '忠臣');
    assert.ok(!game.view().skillText.includes('激将'));
    assert.equal(game.view().board.filter((p) => p.sub.includes('身份未明')).length, 6);
});

test('双人协力 · 存活队友获得补牌，双方仅剩一人时仍能按盟友立场获胜', () => {
    const table = opening('孙权', 'pairs');
    assert.equal(table.seats[0].hp, 4);
    assert.ok(!table.has(0, '救援'));
    assert.equal(table.attitude(0, 2), 1);
    assert.equal(table.attitude(0, 3), -1);
    defeat(table, 0);
    assert.equal(table.seats[2].hand.length, 6);
    assert.equal(table.result, '');
    defeat(table, 3);
    assert.equal(table.result, '');
    defeat(table, 1);
    assert.equal(table.result, '赤翼胜利');
    const duel = opening('鲁肃');
    defeat(duel, 0);
    assert.equal(duel.result, '玄羽胜利');
});

test('新将 · 技能说明、演出配置、卡牌消耗、施放次数和受伤响应', () => {
    for (const [hero, skill] of generals.slice(25)) {
        assert.ok(skillRules[skill], hero);
        assert.ok(skillShows[skill].motion, hero);
    }
    const guard = opening('曹仁');
    resolve(damage(guard, 0, 1, 1));
    assert.equal(guard.seats[0].hp, 4);
    assert.equal(guard.seats[0].hand.length, 3);
    resolve(damage(guard, 0, 1, 1));
    assert.equal(guard.seats[0].hp, 3);
    const bow = opening('黄忠');
    assert.equal(bow.range(0), 3);
    const rally = opening('袁绍');
    rally.seats[0].hand = [];
    rally.round = 2;
    resolve(drawPhase(rally, 0));
    assert.equal(rally.seats[0].hand.length, 3);
    const cards = armyDeck();
    for (const hero of ['姜维', '鲁肃', '徐晃', '蔡文姬']) {
        const game = opening(hero);
        const own = game.seats[0],
            other = game.seats[1];
        own.hand = [cards.find((c) => c.suit === '♥'), cards.find((c) => c.suit === '♠')];
        other.hp--;
        other.linked = true;
        const action = activeSkills(game, 0)[0];
        resolve(useSkill(game, 0, action));
        assert.equal(activeSkills(game, 0).length, 0);
        assert.equal(game.cues[0].name, own.skills[0]);
        if (hero === '姜维') assert.equal(own.hand.length, 3);
        if (hero === '鲁肃') assert.deepEqual([own.hand.length, other.hand.length], [4, 5]);
        if (hero === '徐晃') {
            assert.equal(other.hand.length, 2);
            assert.equal(own.hand[0].suit, '♥');
        }
        if (hero === '蔡文姬') {
            assert.equal(other.hp, other.max);
            assert.equal(other.linked, false);
            assert.equal(own.hand[0].suit, '♠');
        }
    }
});

test('并锋允许第二次出杀，弦鸣首杀对手牌充足的目标增伤', () => {
    for (const hero of ['太史慈', '黄忠']) {
        const table = opening(hero);
        const cards = armyDeck();
        table.seats[0].hand = cards.filter((c) => c.name === '杀').slice(0, 3);
        table.seats[1].hand = cards.filter((c) => c.name === '杀').slice(3, 7);
        const turns = runTurns(table);
        let current = turns.next();
        const total = hero === '太史慈' ? 2 : 1;
        for (let i = 0; i < total; i++) {
            const strike = current.value.actions.find((a) => a.name === '杀');
            assert.ok(strike);
            current = turns.next(strike);
            while (current.value.phase !== '出牌') {
                const skip = current.value.actions.find((a) => a.name === '放弃');
                current = turns.next(skip);
            }
        }
        assert.ok(!current.value.actions.some((a) => a.name === '杀'));
        assert.equal(table.seats[1].hp, 2);
        assert.ok(table.cues.some((c) => c.name === table.seats[0].skills[0]));
    }
});

test('四套赛制 · 托管生成的行动用原始随机序列重放，不能借回放查看隐蔽手牌', (t) => {
    t.mock.method(Math, 'random', seededRandom(430));
    for (const variant of ['identity', 'court', 'duel', 'pairs'])
        for (const mode of ['classic', 'army']) {
            const game = new ArcadeSession(
                'kingdoms',
                newRecord('kingdoms', { mode, hero: '姜维', setup: { variant } })
            );
            const first = game.snapshot;
            while (!game.snapshot.result && game.cursor < 2500)
                game.play(game.snapshot.turn ? 'bot' : 'assist');
            assert.match(game.snapshot.result, /胜利/);
            const replay = new ArcadeSession('kingdoms', structuredClone(game.record), true);
            assert.deepEqual(replay.snapshot, first);
            assert.ok(replay.snapshot.board.every((p) => !p.hand));
            replay.seek(game.cursor);
            assert.deepEqual(replay.snapshot, game.snapshot);
            assert.equal(replay.canUndo, false);
        }
});

test('身份推断 · 根据公开行为判断敌我，不读取藏在座次里的忠反身份', () => {
    const table = opening('刘备', 'court');
    assert.equal(table.seats[0].role, '主公');
    assert.equal(table.attitude(0, 1), 0);
    assert.equal(table.attitude(0, 3), 0);

    table.observe(3, 0, '桃');
    table.observe(1, 0, '火杀');
    assert.ok(table.attitude(0, 1) < 0);
    assert.ok(table.attitude(0, 3) > 0);
    assert.ok(table.attitude(4, 1) > 0);
    assert.ok(table.attitude(4, 3) < 0);

    table.observe(2, 1, '决斗');
    assert.ok(table.attitude(0, 2) > 0);
    const before = table.seats[2].reputation;
    table.observe(2, 2, '归雁');
    table.observe(2, 0, '无中生有');
    assert.equal(table.seats[2].reputation, before);
});

test('出杀决策 · 仁王盾、藤甲、青釭剑和转化杀的判定同实际结算', () => {
    const black = { suit: '♠' };
    const red = { suit: '♦' };
    assert.equal(blocksSlash('', '仁王盾', '雷杀', [black]), true);
    assert.equal(blocksSlash('', '仁王盾', '杀', [red, black]), false);
    assert.equal(blocksSlash('', '仁王盾', '杀', []), false);
    assert.equal(blocksSlash('', '藤甲', '杀', [red]), true);
    assert.equal(blocksSlash('', '藤甲', '火杀', [black]), false);
    for (const armor of ['仁王盾', '藤甲']) {
        assert.equal(blocksSlash('青釭剑', armor, '杀', [black]), false);
    }
});

test('赤壁 · 军令按轮补充、护盾不叠加、消耗一次；承伤后守将进入破釜', () => {
    const table = new KingdomTable('赵云', 'army', () => 0.999, {
        variant: 'siege',
        partner: '华佗'
    });
    assert.equal(table.seats[2].name, '华佗');
    assert.equal(table.seats[1].hand.length, 6);
    const order = (name, target) =>
        resolve(command(table, 0), (actions) =>
            actions.find((a) => a.name === name && a.target === target)
        );
    order('列盾', 0);
    assert.deepEqual(table.siege.shields, [0]);
    assert.equal(table.siege.orders, 1);
    const next = command(table, 0);
    const choices = next.next().value.actions;
    assert.ok(!choices.some((a) => a.name === '列盾' && a.target === 0));
    next.next(choices.find((a) => a.name === '运粮'));
    assert.equal(table.seats[0].hand.length, 5);
    assert.equal(table.seats[2].hand.length, 5);
    resolve(damage(table, 0, 1, 2));
    assert.equal(table.seats[0].hp, 3);
    assert.deepEqual(table.siege.shields, []);
    order('蓄令');
    order('蓄令');
    const boss = table.seats[1];
    boss.hp = Math.floor(boss.max / 2) + 1;
    order('借风', 1);
    assert.equal(table.siege.orders, 0);
    assert.equal(table.siege.fury, true);
    table.recover(1, 3);
    assert.equal(table.attackLimit(1), 2);
    defeat(table, 0);
    assert.equal(command(table, 2).next().value.actor, 2);
});

test('赤壁 · 军争和经典版中途恢复，托管决策、发令和出生阵容可回放', () => {
    for (const mode of ['army', 'classic']) {
        const data = newRecord('kingdoms', {
            hero: '黄忠',
            mode,
            setup: { variant: 'siege', partner: '华佗' }
        });
        const game = new ArcadeSession('kingdoms', data);
        assert.equal(game.snapshot.siege.orders, 2);
        assert.equal(game.snapshot.phase, '赤壁军令');
        while (!game.snapshot.result && game.cursor < 2500) {
            game.play(game.snapshot.turn ? 'bot' : 'assist', undefined, 'hard');
            if (game.cursor % 27 === 1) {
                const copy = new ArcadeSession('kingdoms', JSON.parse(JSON.stringify(game.record)));
                assert.deepEqual(copy.snapshot, game.snapshot);
            }
        }
        assert.ok(game.snapshot.result);
        const replay = new ArcadeSession('kingdoms', JSON.parse(JSON.stringify(data)), true);
        replay.seek(data.cursor);
        assert.deepEqual(replay.snapshot, game.snapshot);
    }
});
