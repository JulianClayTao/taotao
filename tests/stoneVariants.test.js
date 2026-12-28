import test from 'node:test';
import assert from 'node:assert/strict';

import { createGame as go } from '../src/services/games/go.js';
import { blackMove, forbiddenAt } from '../src/utils/games/renju.js';
import { seededRandom } from '../src/utils/games/session.js';
import { createGame as gomoku } from '../src/services/games/gomoku.js';
import { readBoard } from '../src/utils/games/goReading.js';
import {
    neighbors,
    placement,
    scoreArea,
    signature,
    starPoints
} from '../src/utils/games/liberties.js';
import { fieldMarks } from '../src/utils/games/fieldMarks.js';

function diagram(black, white = []) {
    const board = Array(225).fill(null);
    for (const [x, y] of black) board[y * 15 + x] = 0;
    for (const [x, y] of white) board[y * 15 + x] = 1;
    return board;
}

function at(game, target) {
    const choice = game.actions().find((a) => a.target === target);
    assert.ok(choice, '落点 ' + target);
    game.play(choice);
}

test('黑方禁手 · 一个活四、同线四四、三三与长连分开判定，恰好五连优先', () => {
    const horizontal = (xs) => xs.map((x) => [x, 7]);
    assert.equal(blackMove(diagram(horizontal([5, 6, 8])), 112), '');
    assert.equal(blackMove(diagram(horizontal([4, 6, 8, 10])), 112), '四四');
    assert.equal(blackMove(diagram(horizontal([4, 5, 6, 8, 9])), 112), '长连');
    const cross = [
        [6, 7],
        [8, 7],
        [7, 6],
        [7, 8]
    ];
    assert.equal(blackMove(diagram(cross), 112), '三三');
    assert.equal(
        blackMove(
            diagram(cross, [
                [5, 7],
                [9, 7]
            ]),
            112
        ),
        ''
    );
    const both = diagram([...horizontal([4, 5, 6, 8, 9]), [7, 5], [7, 6], [7, 8], [7, 9]]);
    assert.equal(blackMove(both, 112), '五连');
    assert.equal(forbiddenAt(both, 112), '');
    assert.equal(both[112], null);
});

test('黑方禁手 · 唯一延伸点会长连时为假活三，试落后原盘保持不变', () => {
    const forbiddenColumn = [4, 5, 6, 8, 9].map((y) => [9, y]);
    const board = diagram([[6, 7], [8, 7], [7, 6], [7, 8], ...forbiddenColumn], [[4, 7]]);
    const before = [...board];
    assert.equal(blackMove(board, 112), '');
    assert.deepEqual(board, before);
});

test('禁手点有明确标记，手动、提示、托管共用合法列表，白方不受限制', () => {
    const game = gomoku({ variant: 'renju' });
    for (const t of [111, 0, 113, 15, 97, 35, 127, 62]) at(game, t);
    const position = game.view();
    assert.equal(position.blocked.find((p) => p.at === 112).reason, '三三禁手');
    assert.equal(fieldMarks(position).get(112), 'forbidden');
    assert.ok(!game.actions().some((a) => a.target === 112));
    game.play({ target: 112, label: 'H8' });
    for (const level of ['easy', 'medium', 'hard']) {
        const options = game.actions();
        const choice = game.choose(options, level);
        assert.ok(options.includes(choice));
        assert.notEqual(choice.target, 112);
        assert.deepEqual(game.view(), position);
    }
    at(game, 60);
    assert.ok(game.actions().some((a) => a.target === 112));
});

test('交换开局 · 摆三手的范围限制、选色权和白方第四手适用于双方', () => {
    for (const side of [0, 1])
        for (const swap of [true, false]) {
            const game = gomoku({ variant: 'swap', side, restricted: true });
            assert.equal(game.actions().length, 1);
            assert.equal(game.view().turn, side);
            at(game, 112);
            assert.equal(game.actions().length, 8);
            assert.equal(game.view().turn, side);
            at(game, 113);
            assert.equal(game.actions().length, 23);
            at(game, 142);
            assert.equal(game.view().turn, 1 - side);
            assert.equal(game.actions().length, 2);
            game.play(game.actions().find((a) => a.kind === (swap ? 'swap' : 'keep')));
            const player = swap ? 1 - side : side;
            assert.equal(game.view().playerSide, player);
            assert.equal(game.view().turn, 1 - player);
            assert.equal(game.view().activeSide, 1);
            at(game, 95);
            assert.equal(game.view().board[95].side, 1);
        }
});

for (const size of [9, 13, 19]) {
    test(size + ' 路 · 让二至九子均落在星位，白先、贴点和双停后棋权正确', () => {
        for (let handicap = 2; handicap <= 9; handicap++) {
            const game = go({ variant: 'odds', size, handicap, side: 1 });
            const state = game.view();
            assert.equal(state.board.length, size * size);
            assert.equal(state.board.filter(Boolean).length, handicap);
            assert.equal(state.turn, 0);
            assert.equal(state.activeSide, 1);
            for (const point of starPoints(size, handicap))
                assert.equal(state.board[point].side, 0);
            const center = state.board[(size * size - 1) / 2];
            assert.equal(!!center, [5, 7, 9].includes(handicap));
            for (let k = 0; k < 2; k++) game.play(game.actions().find((a) => a.kind === 'pass'));
            assert.match(game.view().detail, /0\.5/);
            assert.equal(game.view().territory.length, size * size);
            game.play(game.actions().find((a) => a.kind === 'resume'));
            assert.equal(game.view().turn, 0);
        }
    });

    test(size + ' 路 · 批量枚举与逐点提子逐手对照，包括边角、禁入与历史局面', () => {
        const random = seededRandom(size);
        let board = Array(size * size).fill(null);
        const seen = new Set([signature(board)]);
        for (let hand = 0; hand < size * 5; hand++) {
            const side = hand % 2;
            const { moves } = readBoard(board, side, seen);
            const options = [...moves.keys()];
            if (hand % 7 === 0) {
                for (const t of board.keys()) {
                    const move = placement(board, t, side);
                    assert.equal(
                        moves.has(t),
                        !!move && !seen.has(signature(move.next)),
                        hand + '/' + t
                    );
                }
            }
            const t = options[Math.floor(random() * options.length)];
            board = placement(board, t, side).next;
            seen.add(signature(board));
        }
        assert.deepEqual(neighbors(size - 1, size), [size - 2, size * 2 - 1]);
        assert.equal(scoreArea(board).territory.length, board.length);
    });
}

test('大棋盘 · 提劫后不能立即还原，双方停着后本机玩家负责数子', () => {
    const game = go({ size: 19, side: 1 });
    for (const t of [20, 21, 22, 39, 2, 41, 360, 59, 40]) at(game, t);
    assert.deepEqual(game.view().captured, [21]);
    assert.ok(
        game
            .view()
            .blocked.find((p) => p.at === 21)
            .reason.includes('同形')
    );
    assert.equal(game.view().board[21], null);
    for (let k = 0; k < 2; k++) game.play(game.actions().find((a) => a.kind === 'pass'));
    assert.equal(game.view().turn, 0);
    assert.equal(game.view().territory[21], 0);
    at(game, 40);
    assert.ok(game.view().board[40].dead);
    const final = game.view();
    game.play(game.choose(game.actions(), 'hard'));
    assert.equal(final.territory[21], null);
    assert.match(game.view().result, /胜/);
});

test('五子棋 · 识别跳四和连续逼防，给出具体成五坐标且试算不改局面', () => {
    const game = gomoku();
    for (const target of [110, 109, 111, 17, 113, 54, 97, 31, 127, 62]) at(game, target);
    const before = game.view();
    const move = game.choose(game.actions(), 'hard');
    assert.equal(move.target, 112);
    assert.match(game.explain(move), /J8.*活三/);
    assert.deepEqual(game.view(), before);
    game.play(move);
    const block = game.choose(game.actions(), 'hard');
    assert.equal(block.target, 114);
    game.play(block);
    const fork = game.choose(game.actions(), 'hard');
    assert.match(game.explain(fork), /同时威胁/);
    game.play(fork);
    assert.equal(game.view().event.effect, '活四');
    for (let i = 0; i < 2; i++) game.play(game.choose(game.actions(), 'hard'));
    assert.equal(game.view().outcome, 'win');
    assert.equal(game.view().line.length, 5);
    const defense = gomoku();
    for (const target of [0, 110, 5, 111, 18, 113, 31, 114]) at(defense, target);
    for (const level of ['medium', 'hard']) {
        const choice = defense.choose(defense.actions(), level);
        assert.equal(choice.target, 112);
        assert.match(defense.explain(choice), /先封/);
    }
});

test('围棋 · 避开倒扑，打劫不会被当成可立即反提，查气不覆盖禁入标记', () => {
    const game = go();
    for (const t of [0, 2, 9, 10, 11, 18, 19, 80]) at(game, t);
    const before = game.view();
    const actions = game.actions();
    const bait = actions.find((a) => a.target === 1);
    assert.match(game.explain(bait), /提 1 子.*反提 3 子/);
    assert.notEqual(game.choose(actions, 'hard').target, 1);
    assert.deepEqual(game.view(), before);
    game.play(bait);
    at(game, 10);
    assert.deepEqual(
        game.view().captured.sort((a, b) => a - b),
        [0, 1, 9]
    );

    const ko = go({ size: 19 });
    for (const t of [20, 21, 22, 39, 2, 41, 360, 59]) at(ko, t);
    const take = ko.actions().find((a) => a.target === 40);
    assert.doesNotMatch(ko.explain(take), /倒扑/);
    ko.play(take);
    const marks = fieldMarks(ko.view(), { cells: new Set([40]), air: new Set([21]) });
    assert.equal(marks.get(21), 'forbidden');
    assert.equal(marks.get(40), 'chain');
});
