import test from 'node:test';
import assert from 'node:assert/strict';

import { createGame as go } from '../src/services/games/go.js';
import { battle, createGame as junqi } from '../src/services/games/junqi.js';
import { createGame as gomoku } from '../src/services/games/gomoku.js';
import { camps, linked, railway } from '../src/utils/games/armyBoard.js';
import { createGame as kingdoms } from '../src/services/games/kingdoms.js';
import { createGame as werewolf } from '../src/services/games/werewolf.js';
import { createChessMatch } from '../src/services/games/chessMatch.js';

function play(game, match) {
    const a = game.actions().find(match);
    assert.ok(a, '预期行动必须合法');
    game.play(a);
}
function at(game, target) {
    play(game, (a) => a.target === target);
}

test('身份局从发牌、公开主公到身份结算', () => {
    const game = kingdoms();
    const opening = game.view();
    assert.equal(opening.board.length, 5);
    assert.equal(opening.board.filter((p) => p.sub.includes('主公')).length, 1);
    assert.ok(opening.board.filter((p) => p.sub.includes('身份未明')).length >= 3);
    for (let i = 0; !game.view().result && i < 3000; i++) {
        const options = game.actions();
        assert.ok(options.length);
        game.play(game.choose(options));
    }
    const final = game.view();
    assert.match(final.result, /胜利/);
    assert.ok(final.board.every((p) => !p.sub.includes('未明')));
});

test('狼人杀首日平票只由候选人以外的玩家复投', () => {
    const game = werewolf();
    for (let i = 0; !game.view().status.includes('放逐投票') && i < 30; i++) {
        const options = game.actions();
        game.play(options.find((a) => a.kind === '跳过') || options[0]);
    }
    assert.match(game.view().status, /放逐投票/);
    const [a, b] = game.view().board.flatMap((p, i) => (p.dead ? [] : [i]));
    while (game.view().status.includes('放逐投票')) {
        const voter = game.view().turn;
        if (voter === a || voter === b) at(game, voter === a ? b : a);
        else play(game, (x) => x.kind === '跳过');
    }
    assert.match(game.view().status, /平票复投/);
    while (game.view().status.includes('平票复投')) {
        assert.ok(![a, b].includes(game.view().turn));
        assert.deepEqual(
            game
                .actions()
                .filter((x) => x.target !== undefined)
                .map((x) => x.target),
            [a, b]
        );
        play(game, (x) => x.kind === '跳过');
    }
    assert.equal(game.view().round, 2);
    for (let i = 0; !game.view().result && i < 240; i++) {
        const options = game.actions();
        game.play(game.choose(options));
    }
    assert.match(game.view().result, /胜利/);
});

test('象棋初始走法、马腿与对将约束', () => {
    const game = createChessMatch('xiangqi');
    assert.equal(game.actions().length, 44);
    assert.equal(game.view().board.filter(Boolean).length, 32);
    play(game, (m) => m.from === 'b0' && m.to === 'c2');
    assert.equal(game.view().board[65].type, 'n');
    const screen = createChessMatch('xiangqi', '4k4/9/9/9/9/4R4/9/9/9/4K4 w - - 0 1');
    assert.ok(!screen.actions().some((m) => m.from === 'e4' && m.to === 'd4'));
    const blocked = createChessMatch('xiangqi', '4k4/9/9/9/4P4/9/9/9/1P7/1N2K4 w - - 0 1');
    assert.ok(!blocked.actions().some((m) => m.from === 'b0' && m.to === 'c2'));
});

test('翻棋暗面保密、行营和铁路线、工兵排雷与炸弹兑子', () => {
    const game = junqi();
    const opening = game.view();
    assert.equal(game.actions().length, 50);
    assert.ok(
        opening.board.filter(Boolean).every((p) => p.hidden && p.label === '?' && p.side === 2)
    );
    assert.equal(camps.size, 10);
    assert.ok(linked(5, 11));
    assert.ok(railway(25, 30));
    assert.ok(!linked(26, 31));
    assert.ok(!railway(0, 5));
    assert.equal(battle(2, 1), 1);
    assert.equal(battle(10, 1), -1);
    assert.equal(battle(11, 10), 0);
    assert.equal(battle(5, 5), 0);
    at(game, 0);
    assert.equal(game.view().turn, 1);
    assert.equal(game.view().board.filter((p) => p && !p.hidden).length, 1);
});

test('国际象棋将死、易位、吃过路兵与四种升变', () => {
    const game = createChessMatch('chess');
    assert.equal(game.actions().length, 20);
    for (const san of ['f3', 'e5', 'g4', 'Qh4#']) play(game, (m) => m.label === san);
    assert.match(game.view().result, /黑方胜.*将死/);
    const castle = createChessMatch('chess', 'r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1');
    play(castle, (m) => m.label === 'O-O');
    assert.equal(castle.view().board[61].type, 'r');
    const promo = createChessMatch('chess', '7k/P7/8/8/8/8/8/7K w - - 0 1');
    assert.deepEqual(
        promo
            .actions()
            .filter((m) => m.from === 'a7')
            .map((m) => m.promotion)
            .sort(),
        ['b', 'n', 'q', 'r']
    );
    const ep = createChessMatch('chess');
    for (const san of ['e4', 'a6', 'e5', 'd5', 'exd6']) play(ep, (m) => m.label === san);
    assert.equal(ep.view().board[27], null);
});

test('五子棋连珠提示只看上一手，斜向连续且不能跨行', () => {
    const game = gomoku();
    assert.equal(game.view().connected, 0);
    for (const target of [14, 65, 15, 81, 16, 97]) {
        play(game, (a) => a.target === target);
        if (target === 15) assert.equal(game.view().connected, 1);
        if (target === 16) assert.equal(game.view().connected, 2);
    }
    assert.equal(game.view().connected, 3);
    assert.deepEqual(game.view().line, []);
});

test('五子棋电脑能挡必胜点并识别五连', () => {
    const game = gomoku();
    for (const t of [0, 30, 1, 33, 2, 36, 3]) at(game, t);
    assert.equal(game.choose(game.actions()).target, 4);
    at(game, 39);
    at(game, 4);
    assert.deepEqual(game.view().line, [0, 1, 2, 3, 4]);
    assert.equal(game.actions().length, 0);
});

test('围棋提子、禁全局同形与双停后的整块标记、恢复和结算', () => {
    const game = go();
    for (const t of [10, 11, 12, 19, 2, 21, 80, 29, 20]) at(game, t);
    assert.equal(game.view().board[11], null);
    assert.ok(!game.actions().some((a) => a.target === 11));
    const pass = () => play(game, (a) => a.kind === 'pass');
    pass();
    pass();
    at(game, 20);
    assert.equal(game.view().board[20].dead, true);
    play(game, (a) => a.kind === 'resume');
    assert.equal(game.view().board[20].dead, false);
    assert.equal(game.view().turn, 1);
    pass();
    pass();
    play(game, (a) => a.kind === 'accept');
    assert.match(game.view().result, /胜/);
});
