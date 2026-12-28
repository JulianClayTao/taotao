import test from 'node:test';
import assert from 'node:assert/strict';

import { seededRandom } from '../src/utils/games/session.js';
import { scoreRails, railOccupation } from '../src/utils/games/railControl.js';
import {
    checkedAt,
    coveredMoves,
    xiangqiPiece,
    coveredTargets
} from '../src/utils/games/coveredMoves.js';
import { newRecord } from '../src/utils/games/arcadeRecords.js';
import { arrangedGame } from '../src/services/games/arrangedArmy.js';
import { createCoveredChess } from '../src/services/games/coveredChess.js';
import { ArcadeSession } from '../src/services/games/ArcadeSession.js';
import { describeSquare } from '../src/utils/games/boardCoordinates.js';

test('揭棋 · 不同暗子顺序的开局、选项、提示完全一致，落子后才见真身', () => {
    const a = createCoveredChess(seededRandom(1));
    const b = createCoveredChess(seededRandom(2));
    const initial = a.view();
    assert.equal(a.actions().length, 44);
    assert.deepEqual(initial.tally.scores, [15, 15]);
    assert.deepEqual(initial, b.view());
    assert.deepEqual(a.actions(), b.actions());
    assert.deepEqual(a.choose(a.actions(), 'hard'), b.choose(b.actions(), 'hard'));
    assert.deepEqual(a.view(), initial);
    assert.match(describeSquare('xiangqi', initial, 81), /借俥/);
    for (const game of [a, b]) {
        game.play(game.actions().find((m) => m.from === 64 && m.to === 1));
        assert.deepEqual(game.view().tally.scores, [14, 14]);
        assert.match(game.view().event.text, /暗获/);
        assert.equal(game.view().reveal.at, 1);
        assert.ok(!game.view().board[1].hidden);
    }
    assert.notDeepEqual(a.view().event.text, b.view().event.text);
});

test('揭棋 · 黑方翻盘，敌方暗获不公开，续玩重建揭子和已知子池', () => {
    const data = {
        ...newRecord('xiangqi', { setup: { variant: 'covered', side: 1 } }),
        startedAt: 1,
        seed: 123,
        key: '1-123'
    };
    const s = new ArcadeSession('xiangqi', data);
    const index = s.options.findIndex((m) => m.source === 25 && m.target === 88);
    assert.ok(index >= 0);
    data.steps.push({ index, by: 'bot' });
    s.seek(1);
    assert.match(s.snapshot.event.text, /收走暗子/);
    assert.doesNotMatch(s.snapshot.event.text, /暗获士/);
    assert.equal(s.snapshot.board[88].label, '炮');
    assert.equal(s.snapshot.playerSide, 1);
    // 对手揭一、暗获一。自己只知道对方公开的那一枚。
    assert.equal(s.snapshot.remaining[0].炮, 1);
    assert.equal(
        Object.values(s.snapshot.remaining[1]).reduce((n, x) => n + x, 0),
        15
    );
    assert.deepEqual(s.snapshot.tally.scores, [14, 14]);
    const hint = s.suggest();
    const loaded = new ArcadeSession('xiangqi', JSON.parse(JSON.stringify(data)));
    assert.deepEqual(loaded.snapshot, s.snapshot);
    assert.deepEqual(loaded.suggest(), hint);
    s.play('assist');
    assert.equal(s.record.steps[1].index, hint.index);
    s.undo();
    assert.deepEqual(s.snapshot, loaded.snapshot);
});

test('揭棋 · 借位士象有限，明士象越界，马腿、象眼、炮架与将帅照面', () => {
    const board = Array(90).fill(null);
    board[66] = xiangqiPiece(0, 'a', true);
    assert.ok(!coveredTargets(board, 66).includes(56));
    board[66] = xiangqiPiece(0, 'a');
    assert.ok(coveredTargets(board, 66).includes(56));
    board[45] = xiangqiPiece(0, 'b', true);
    assert.ok(!coveredTargets(board, 45).includes(29));
    board[45] = xiangqiPiece(0, 'b');
    assert.ok(coveredTargets(board, 45).includes(29));
    board[37] = xiangqiPiece(1, 'r');
    assert.ok(!coveredTargets(board, 45).includes(29));
    board[46] = xiangqiPiece(0, 'n', true);
    assert.ok(!coveredTargets(board, 46).includes(27));
    board.fill(null);
    board[4] = xiangqiPiece(1, 'k');
    board[85] = xiangqiPiece(0, 'k');
    assert.equal(checkedAt(board, 0), 85);
    board[40] = xiangqiPiece(0, 'r', true);
    assert.equal(checkedAt(board, 0), -1);
    assert.ok(!coveredMoves(board, 0).some((m) => m.source === 40 && m.target === 41));
    board[40] = xiangqiPiece(1, 'c');
    assert.equal(checkedAt(board, 0), -1);
    board[49] = xiangqiPiece(0, 'p');
    assert.equal(checkedAt(board, 0), 85);
});

test('枢纽争夺 · 双方同时计分，达标同分继续，高分先胜', () => {
    const settled = scoreRails([7, 6], [1, 2], 8);
    assert.deepEqual(settled, { scores: [8, 8], winner: null });
    assert.deepEqual(scoreRails(settled.scores, [3, 2], 8), { scores: [11, 10], winner: 0 });
    assert.equal(scoreRails([7, 7], [1, 2], 8).winner, 1);
});

test('枢纽争夺 · 棋手不在轮中获分，退场后跳过红军，轮次仍一次结清', () => {
    const game = arrangedGame(seededRandom(2), { variant: 'front', open: true, points: 18 });
    const opening = [
        0, 3, 38, 36, 34, 41, 45, 22, 39, 49, 44, 13, 59, 52, 49, 1, 42, 51, 48, 18, 28, 55, 44
    ];
    let scores = [0, 0];
    for (const [i, index] of opening.entries()) {
        game.play(game.actions()[index]);
        const { board, tally, sites } = game.view();
        assert.equal(sites.length, 5);
        if (i > 0 && i % 4 === 0)
            scores = scoreRails(scores, railOccupation(board, sites), 18).scores;
        assert.deepEqual(tally.scores, scores);
    }
    assert.ok(!game.view().board.some((p) => p?.side === 0));
    assert.equal(game.view().result, '');
    assert.equal(game.view().turn, 2);
    for (const next of [3, 1]) {
        game.play(game.actions()[0]);
        const { board, turn, sites, tally } = game.view();
        assert.equal(turn, next);
        if (next === 1) scores = scoreRails(scores, railOccupation(board, sites), 18).scores;
        assert.deepEqual(tally.scores, scores);
    }
});
