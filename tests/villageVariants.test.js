import test from 'node:test';
import assert from 'node:assert/strict';

import { villageDeck } from '../src/config/arcadeModes.js';
import { seededRandom } from '../src/utils/games/session.js';
import { createGame } from '../src/services/games/werewolf.js';
import { newRecord } from '../src/utils/games/arcadeRecords.js';
import { ArcadeSession } from '../src/services/games/ArcadeSession.js';
import { readVillage, possiblePacks } from '../src/utils/games/villageReasoning.js';

// 固定 0–3 为狼，4–7 为预、女、守、白，8–11 为平民，便于核对每个阶段的信息隔离。
function moon(badge = false, pair = 'guard') {
    return createGame(() => 0.999, { variant: 'moon', badge, pair });
}

function play(game, kind, target) {
    const a = game.actions().find((item) => item.kind === kind && item.target === target);
    assert.ok(a, game.view().status + ' ' + kind + ' ' + target);
    game.play(a);
}

function dawn(game, guard = 8, knife = 8, potion = '跳过', target) {
    if (guard == null) play(game, '跳过');
    else play(game, '守护', guard);
    play(game, '袭击', knife);
    play(game, '跳过');
    play(game, potion, target);
}

function skip(game, phase) {
    let n = 0;
    while (game.view().status.includes(phase)) {
        play(game, '跳过');
        assert.ok(++n <= 12);
    }
    return n;
}

test('狼人杀 · 所有村落和四神组合均可指定合法身份，不暴露其他村民和夜间目标', () => {
    for (const variant of ['dusk', 'village', 'moon']) {
        for (const pair of ['guard', 'hunter', 'fool']) {
            const deck = villageDeck(variant, pair);
            for (const role of new Set(deck)) {
                const game = createGame(seededRandom(88), { variant, pair, role });
                const { board, playerRole } = game.view();
                assert.equal(board.length, deck.length);
                assert.equal(playerRole, role);
                if (role === '狼人')
                    assert.equal(board.filter((p) => p.sub === '狼人').length, deck.length / 3);
                else assert.ok(board.slice(1).every((p) => p.sub === '在场'));
            }
        }
    }
    const game = moon();
    assert.equal(game.view().status, '夜间行动中');
    play(game, '守护', 9);
    assert.equal(game.view().turn, 0);
    assert.ok(!game.view().history.some((row) => row.includes('守护')));
});

test('守卫禁止连守，同守同救反而出局，守护不挡毒', () => {
    const both = moon();
    dawn(both, 8, 8, '解药', 8);
    assert.ok(both.view().board[8].dead);
    const poison = moon();
    dawn(poison, 9, 8, '毒药', 9);
    assert.ok(poison.view().board[9].dead && poison.view().board[8].dead);
    const guard = moon();
    dawn(guard);
    assert.ok(guard.view().board.every((p) => !p.dead));
    assert.equal(skip(guard, '白天发言'), 12);
    assert.equal(skip(guard, '放逐投票'), 12);
    assert.equal(guard.view().night, true);
    assert.ok(!guard.actions().some((a) => a.target === 8));
    assert.ok(guard.actions().some((a) => a.kind === '守护' && a.target === 6));
});

test('白痴翻牌后仍能发言，不能投票、再被放逐或保留警徽', () => {
    const game = moon(true);
    dawn(game);
    for (let i = 0; i < 12; i++) play(game, i === 7 ? '上警' : '不上警');
    assert.equal(game.view().sheriff, 7);
    play(game, '顺序');
    assert.equal(skip(game, '白天发言'), 12);
    for (let i = 0; i < 12; i++) {
        if (i === 7) play(game, '跳过');
        else play(game, '投票', 7);
    }
    assert.equal(game.view().sheriff, -1);
    assert.equal(game.view().board[7].sub, '白痴');
    assert.ok(!game.view().board[7].dead);
    dawn(game, 9, 9);
    assert.equal(skip(game, '白天发言'), 12);
    assert.ok(!game.actions().some((a) => a.target === 7));
    assert.equal(skip(game, '放逐投票'), 11);
});

test('警长退水、平票加赛、1.5 票归票、警徽移交和警徽撕毁', () => {
    for (const transfer of [true, false]) {
        const game = moon(true);
        dawn(game);
        for (let i = 0; i < 12; i++) play(game, i < 3 ? '上警' : '不上警');
        assert.equal(skip(game, '竞选发言'), 3);
        play(game, '留警');
        play(game, '留警');
        play(game, '退水');
        assert.deepEqual(game.view().candidates, [0, 1]);
        for (let i = 2; i < 12; i++) {
            assert.equal(game.view().turn, i);
            assert.equal(game.view().votes.length, 0);
            play(game, '选警长', i % 2);
        }
        assert.equal(game.view().votes.length, 10);
        assert.ok(game.view().votes.every((vote) => vote.weight === 1));
        assert.equal(skip(game, '警长加赛发言'), 2);
        for (let i = 2; i < 12; i++) play(game, '选警长', 0);
        assert.equal(game.view().sheriff, 0);
        play(game, '逆序');
        assert.equal(game.view().turn, 11);
        assert.equal(skip(game, '白天发言'), 12);
        // 其余玩家都弃票，警长的一票应压过一张普通票。
        play(game, '投票', 8);
        play(game, '投票', 9);
        assert.equal(skip(game, '放逐投票'), 10);
        assert.ok(game.view().board[8].dead);
        assert.ok(!game.view().board[9].dead);
        dawn(game, 9, 9);
        play(game, '顺序');
        assert.equal(skip(game, '白天发言'), 11);
        play(game, '跳过');
        for (let i = 1; i < 11; i++) play(game, '投票', 0);
        assert.match(game.view().status, /警徽移交/);
        if (transfer) play(game, '移交警徽', 3);
        else play(game, '撕徽');
        assert.equal(game.view().sheriff, transfer ? 3 : -1);
        const old = game
            .view()
            .votes.find((vote) => vote.night === 1 && !vote.electing && vote.voter === 0);
        assert.equal(old.weight, 1.5);
        assert.equal(old.t, 8);
        assert.equal(game.view().night, true);
    }
});

test('猎人被毒不能开枪，夜袭阵亡先开枪再进入白天', () => {
    const poison = moon(false, 'hunter');
    dawn(poison, 9, 9, '毒药', 6);
    assert.match(poison.view().status, /白天发言/);
    const shot = moon(false, 'hunter');
    dawn(shot, 9, 6);
    assert.match(shot.view().status, /猎人开枪/);
    play(shot, '开枪', 0);
    assert.ok(shot.view().board[0].dead);
    assert.match(shot.view().status, /白天发言/);
});

test('狼人杀 · 六人和十二人警长局完整托管与多次跳步回放', (t) => {
    t.mock.method(Math, 'random', seededRandom(841));
    for (const variant of ['moon', 'dusk']) {
        const game = new ArcadeSession(
            'werewolf',
            newRecord('werewolf', { setup: { variant, badge: true } })
        );
        const images = [game.snapshot];
        while (!game.snapshot.result && game.cursor < 450) {
            game.play(game.snapshot.turn ? 'bot' : 'assist');
            images.push(game.snapshot);
        }
        assert.ok(game.snapshot.result);
        const replay = new ArcadeSession('werewolf', structuredClone(game.record), true);
        for (const n of [game.cursor, 5, 13, 2, game.cursor]) {
            replay.seek(n);
            assert.deepEqual(replay.snapshot, images[n]);
        }
    }
});

test('议事记录 · 仅显示已公开的报验和自己的查验，发言前查验不会外泄', () => {
    const wolf = moon();
    play(wolf, '守护', 8);
    play(wolf, '袭击', 8);
    play(wolf, '查验', 0);
    play(wolf, '跳过');
    assert.ok(
        wolf.view().board.every((seat) => seat.inspection === undefined && !seat.claims.length)
    );
    for (let i = 0; i < 4; i++) play(wolf, '跳过');
    play(wolf, '报查验', 0);
    assert.deepEqual(wolf.view().board[4].claims, [{ target: 0, wolf: true }]);
    assert.equal(wolf.view().board[0].inspection, undefined);

    const seer = createGame(() => 0.999, { variant: 'moon', role: '预言家', badge: false });
    play(seer, '守护', 8);
    play(seer, '袭击', 8);
    play(seer, '查验', 1);
    assert.equal(seer.view().board[1].inspection, true);
    assert.equal(seer.view().board[0].claims.length, 0);
});

test('提示依据 · 平民可质疑对自己的假报，不能用未公开的查验信息', () => {
    const game = createGame(() => 0.999, { variant: 'moon', badge: false, role: '平民' });
    play(game, '守护', 9);
    play(game, '袭击', 9);
    play(game, '查验', 1);
    play(game, '跳过');
    const doubt = { kind: '质疑', target: 1 };
    assert.doesNotMatch(game.explain(doubt), /查验|是狼人/);
    play(game, '跳过');
    play(game, '假报查杀', 0);
    play(game, '跳过');
    play(game, '跳过');
    assert.match(game.explain(doubt), /身份冲突/);
    assert.doesNotMatch(game.explain(doubt), /已查验/);
    play(game, '报查验', 1);
    assert.equal(game.view().board[1].inspection, undefined);
    assert.deepEqual(game.view().board[4].claims, [{ target: 1, wolf: true }]);
});

// 固定席位从狼王起，依次为三狼、预女猎墓与四民。指定身份仅交换玩家与对应席。
function eclipse(role = '狼王', badge = false) {
    return createGame(() => 0.999, { variant: 'eclipse', role, badge });
}

function voteOut(game, seat) {
    skip(game, '白天发言');
    let votes = 0;
    while (game.view().status.includes('放逐投票')) {
        if (game.view().turn === seat) play(game, '跳过');
        else play(game, '投票', seat);
        assert.ok(++votes <= 12);
    }
    assert.ok(votes > 0);
}

test('蚀月 · 狼王与猎人可以双向连锁，开枪后再判胜并进入下一阶段', () => {
    const king = eclipse();
    assert.equal(king.view().board.filter((p) => p.sub === '狼人').length, 3);
    assert.equal(king.actions().filter((a) => a.kind === '袭击').length, 8);
    play(king, '袭击', 8);
    play(king, '跳过');
    play(king, '跳过');
    voteOut(king, 0);
    assert.equal(king.view().turn, 0);
    assert.match(king.view().status, /狼王反击/);
    const pick = king.choose(king.actions(), 'hard');
    assert.ok(pick.target >= 4);
    play(king, '反击', 6);
    assert.match(king.view().status, /猎人开枪/);
    play(king, '开枪', 1);
    assert.equal(king.view().night, true);
    for (const seat of [0, 1, 6, 8]) assert.equal(king.view().board[seat].dead, true);
    const hunter = eclipse();
    play(hunter, '袭击', 6);
    play(hunter, '跳过');
    play(hunter, '跳过');
    play(hunter, '开枪', 0);
    assert.match(hunter.view().status, /狼王反击/);
    play(hunter, '跳过');
    assert.match(hunter.view().status, /白天发言/);
});

test('蚀月 · 中毒狼王不能带人，预言家验狼王计入狼队', () => {
    const game = eclipse('预言家');
    play(game, '袭击', 8);
    play(game, '查验', 4);
    assert.equal(game.view().board[4].inspection, true);
    play(game, '毒药', 4);
    assert.match(game.view().status, /白天发言/);
    assert.ok(game.view().board[4].dead);
    assert.equal(game.view().board[4].sub, '已出局');
    assert.ok(!game.view().history.some((t) => t.includes('狼王')));
});

test('蚀月 · 墓讯仅告知在场守墓人，狼队假报与真实私查分开', () => {
    const game = eclipse('守墓人');
    play(game, '袭击', 8);
    play(game, '跳过');
    play(game, '跳过');
    voteOut(game, 1);
    assert.equal(game.view().night, true);
    assert.equal(game.view().board[1].inspection, true);
    assert.ok(!game.view().history.some((t) => t.includes('墓讯')));
    play(game, '袭击', 9);
    play(game, '跳过');
    play(game, '跳过');
    play(game, '报墓讯', 1);
    assert.deepEqual(game.view().board[0].obituaries, [{ target: 1, wolf: true }]);
    play(game, '假报好人', 1);
    assert.deepEqual(game.view().board[2].obituaries, [{ target: 1, wolf: false }]);
    assert.equal(game.view().board[1].inspection, true);
    const other = eclipse('平民');
    play(other, '袭击', 9);
    play(other, '跳过');
    play(other, '跳过');
    voteOut(other, 1);
    assert.equal(other.view().board[1].inspection, undefined);
    assert.ok(!other.view().detail.includes('墓讯'));
    assert.deepEqual(other.view().exiles, [{ night: 1, target: 1 }]);
});

test('蚀月 · 各身份自动对局、夜间信息隔离与逐步回放', () => {
    for (const [index, role] of [...new Set(villageDeck('eclipse'))].entries()) {
        const data = {
            ...newRecord('werewolf', { setup: { variant: 'eclipse', role, badge: true } }),
            startedAt: 1,
            key: '1-' + index,
            seed: index
        };
        const m = new ArcadeSession('werewolf', data);
        const first = m.snapshot;
        assert.equal(first.playerRole, role);
        const allies = role === '狼王' || role === '狼人';
        assert.equal(first.board.filter((p) => p.sub === '在场').length, allies ? 8 : 11);
        while (!m.snapshot.result && m.cursor < 1200) {
            m.play(m.snapshot.turn ? 'bot' : 'assist', undefined, 'hard');
        }
        assert.ok(m.snapshot.result, role);
        const replay = new ArcadeSession('werewolf', JSON.parse(JSON.stringify(data)), true);
        assert.deepEqual(replay.snapshot, first);
        replay.seek(data.cursor);
        assert.deepEqual(replay.snapshot, m.snapshot);
    }
});

test('蚀月 · 假报金水对外展示为相同的公开证词，不透露查验和阵营', () => {
    const game = eclipse('平民');
    play(game, '袭击', 9);
    play(game, '查验', 2);
    play(game, '跳过');
    play(game, '跳过');
    play(game, '假报金水', 2);
    const { board, event } = game.view();
    assert.deepEqual(board[1].claims, [{ target: 2, wolf: false }]);
    assert.equal(board[2].sub, '在场');
    assert.equal(board[2].inspection, undefined);
    assert.match(event.text, /是好人/);
    assert.doesNotMatch(event.text, /假报/);
});

test('推理 · 证词与自己的身份冲突时优先识别冒认者，交叉核对公开票型', () => {
    assert.equal(possiblePacks(12).length, 495);
    const data = {
        packs: possiblePacks(9),
        seats: 9,
        actor: 0,
        role: '平民',
        night: 1,
        known: new Map(),
        reports: new Map([[2, new Map([[0, true]])]]),
        obituaries: new Map(),
        nights: [],
        votes: [],
        level: 'hard'
    };
    const first = readVillage(data);
    assert.equal(first[0], 0);
    assert.equal(first[2], 1);
    assert.equal(first[1], first[4]);
    data.votes.push({ voter: 4, t: 2, electing: false });
    const second = readVillage(data);
    assert.ok(second[4] < second[1]);
    const game = eclipse('平民');
    play(game, '袭击', 9);
    play(game, '跳过');
    play(game, '跳过');
    play(game, '跳过');
    play(game, '假报查杀', 0);
    skip(game, '白天发言');
    assert.equal(game.choose(game.actions(), 'hard').target, 1);
});

test('蚀月 · 同一批固定发牌可产生两边获胜的终局，狼队不得从投票前看到其他选票', (t) => {
    t.mock.method(Math, 'random', seededRandom(330));
    const results = new Set();
    for (let seed = 1; seed <= 24; seed++) {
        const m = createGame(seededRandom(seed), { variant: 'eclipse', badge: !!(seed % 2) });
        for (let step = 0; step < 600 && !m.view().result; step++) {
            const prev = m.view();
            m.play(m.choose(m.actions(), 'hard'));
            if (prev.status.includes('放逐投票') && m.view().status.includes('放逐投票')) {
                assert.deepEqual(m.view().votes, prev.votes);
            }
        }
        assert.ok(m.view().result);
        results.add(m.view().result);
    }
    assert.ok(results.has('狼人阵营胜利') && results.has('好人阵营胜利'));
});
