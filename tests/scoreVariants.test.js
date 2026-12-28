import test from 'node:test';
import assert from 'node:assert/strict';

import { createGame as go } from '../src/services/games/go.js';
import { createGame as gomoku } from '../src/services/games/gomoku.js';
import {
    pairProfile,
    pairReplies,
    capturedPairs,
    choosePairMove
} from '../src/utils/games/pairCapture.js';
import { createChessMatch } from '../src/services/games/chessMatch.js';
import { newRecord, validRecord } from '../src/utils/games/arcadeRecords.js';
import { ArcadeSession } from '../src/services/games/ArcadeSession.js';

function play(game, ...points) {
    for (const at of points) {
        const action = game
            .actions()
            .find((a) => a.target === at || a.kind === at || a.from + a.to === at);
        assert.ok(action, '缺少走法 ' + at);
        game.play(action);
    }
}

test('国际象棋 · 三次将军优先于重复，搜索与提示不修改真实计数', () => {
    const game = createChessMatch('chess', '4k3/8/8/8/8/8/R7/K7 w - - 0 1', { variant: 'checks' });
    play(game, 'a2e2', 'e8f8', 'e2f2', 'f8e8');
    const before = game.view();
    assert.equal(before.result, '');
    assert.deepEqual(before.tally.scores, [2, 0]);
    const best = game.choose(game.actions(), 'hard');
    assert.match(game.explain(best), /第三次/);
    assert.deepEqual(game.view(), before);
    game.play(best);
    assert.equal(game.view().outcome, 'win');
    assert.deepEqual(game.view().tally.scores, [3, 0]);
    assert.equal(game.view().event.effect, '三将');
});

test('国际象棋 · 双将最多一次，分数不同时相同棋面继续对局', () => {
    const game = createChessMatch('chess', '4k3/8/8/8/8/8/4B3/K3R3 w - - 0 1', {
        variant: 'checks',
        side: 1
    });
    play(game, 'e2b5');
    assert.equal(game.view().checked, 59);
    assert.deepEqual(game.view().tally.scores, [1, 0]);
    assert.equal(game.view().tally.side, 1);
    const cycle = createChessMatch('chess', '4k3/8/8/8/8/8/5R2/K7 w - - 0 1', {
        variant: 'checks'
    });
    play(cycle, 'f2e2', 'e8d8', 'e2f2', 'd8e8', 'f2e2', 'e8d8', 'e2f2', 'd8e8');
    assert.equal(cycle.view().result, '');
    assert.deepEqual(cycle.view().tally.scores, [2, 0]);
});

test('国际象棋 · 单象能争第三将，双裸王和棋，优先判将死', () => {
    const opts = { variant: 'checks' };
    const minor = createChessMatch('chess', '4k3/8/8/8/8/8/4B3/K7 w - - 0 1', opts);
    assert.equal(minor.view().result, '');
    const before = minor.view();
    minor.choose(minor.actions(), 'hard', 4000);
    assert.deepEqual(minor.view(), before);
    const bare = createChessMatch('chess', '4k3/8/8/8/8/8/8/K7 w - - 0 1', opts);
    assert.equal(bare.view().outcome, 'draw');
    const mate = createChessMatch('chess', undefined, opts);
    play(mate, 'f2f3', 'e7e5', 'g2g4', 'd8h4');
    assert.match(mate.view().result, /将死/);
    assert.deepEqual(mate.view().tally.scores, [0, 1]);
});

test('五子棋 · 交叉夹走两对，余子数与记分、悔棋和回放一致', () => {
    const s = new ArcadeSession(
        'gomoku',
        newRecord('gomoku', { setup: { variant: 'pairsCapture' } })
    );
    for (const target of [115, 113, 157, 114, 223, 127, 222, 142, 112]) {
        const index = s.options.findIndex((a) => a.target === target);
        if (s.snapshot.turn === 1) {
            s.record.steps.push({ by: 'bot', index });
            s.seek(s.cursor + 1);
        } else s.play('human', index);
    }
    const after = s.snapshot;
    assert.deepEqual(after.tally.scores, [2, 0]);
    assert.equal(after.board.filter(Boolean).length, 5);
    assert.deepEqual(
        after.captured.sort((a, b) => a - b),
        [113, 114, 127, 142]
    );
    assert.equal(after.event.effect, '连夹');
    s.undo();
    assert.deepEqual(s.snapshot.tally.scores, [0, 0]);
    assert.equal(s.snapshot.board.filter(Boolean).length, 8);
    s.redo();
    assert.deepEqual(s.snapshot.tally, after.tally);
    const reloaded = new ArcadeSession('gomoku', JSON.parse(JSON.stringify(s.record)));
    assert.deepEqual(reloaded.snapshot, s.snapshot);
});

test('五子棋 · 边界不串行，三子不夹，AI 防夹也抢最后一对', () => {
    const board = Array(225).fill(null);
    board[14] = 1;
    board[15] = 1;
    board[16] = 0;
    assert.deepEqual(capturedPairs(board, 13, 0), []);
    board[18] = 1;
    board[19] = 1;
    board[20] = 1;
    board[21] = 0;
    assert.deepEqual(capturedPairs(board, 17, 0), []);
    board.fill(null);
    board[1] = board[2] = 1;
    board[3] = 0;
    const before = [...board];
    for (const side of [0, 1]) {
        const action = choosePairMove(
            board,
            [{ target: 60 }, { target: 0 }],
            side,
            [4, 0],
            'hard',
            () => 0
        );
        assert.equal(action.target, 0);
        assert.deepEqual(board, before);
    }
});

test('五子棋 · 五对先达标，夹吃后可以原位重下', () => {
    const game = gomoku({ variant: 'pairsCapture' });
    for (let i = 0; i < 5; i++) {
        const left = i * 30;
        play(game, left, left + 1, 200 + i * 2, left + 2);
        if (i === 4) assert.match(game.explain({ target: left + 3 }), /获胜/);
        play(game, left + 3);
        if (i < 4) play(game, left + 1);
    }
    assert.equal(game.view().outcome, 'win');
    assert.deepEqual(game.view().tally.scores, [5, 0]);
    assert.equal(game.view().event.effect, '夺五');
});

test('围棋 · 一子赛优先提胜，抢提后直接结算，双停不进入数子', () => {
    for (const size of [9, 13, 19]) {
        const game = go({ variant: 'race', size, goal: 1 });
        play(game, 1, 0);
        const picked = game.choose(game.actions(), 'hard');
        assert.equal(picked.target, size);
        assert.match(game.explain(picked), /获胜/);
        game.play(picked);
        assert.equal(game.view().outcome, 'win');
        assert.deepEqual(game.view().captured, [0]);
        assert.equal(game.view().event.effect, '抢提');
    }
    const race = go({ variant: 'race', goal: 3, side: 1 });
    play(race, 1, 0, 9, 'pass');
    assert.equal(race.choose(race.actions(), 'hard').kind, 'pass');
    play(race, 'pass');
    assert.equal(race.view().outcome, 'loss');
    const odds = go({ variant: 'race', goal: 5, handicap: 3 });
    assert.equal(odds.view().activeSide, 1);
    play(odds, 'pass', 'pass');
    assert.equal(odds.view().outcome, 'draw');
    assert.equal(
        validRecord(newRecord('go', { setup: { variant: 'race', goal: -1 } }), 'go'),
        false
    );
});

test('夹珠夺五 · 对手可从侧面夹掉活四时，优先选择另一处无法全防的双端四', () => {
    const board = Array(225).fill(null);
    for (const at of [110, 111, 112, 96, 155, 156, 157]) board[at] = 0;
    board[81] = 1;
    const before = board.slice();
    const pairs = [0, 0];
    const apparent = pairProfile(board, 113, 0, pairs);
    assert.equal(apparent.shape.finishes.size, 2);
    const reply = pairReplies(board, 113, 0, pairs, apparent);
    assert.equal(reply.forced, false);
    assert.equal(reply.defense, 126);
    const choice = choosePairMove(
        board,
        [{ target: 113 }, { target: 158 }],
        0,
        pairs,
        'hard',
        () => 0
    );
    assert.equal(choice.target, 158);
    assert.deepEqual(board, before);
});

test('夹珠夺五 · 冲四和第五对可以形成异向双杀，试算完整还原原盘', () => {
    const board = Array(225).fill(null);
    for (const at of [110, 111, 112]) board[at] = 0;
    for (const at of [109, 98, 83]) board[at] = 1;
    const before = board.slice();
    const pairs = [4, 0];
    const attack = pairProfile(board, 113, 0, pairs);
    assert.equal(attack.shape.finishes.size, 1);
    const { forced, finishes } = pairReplies(board, 113, 0, pairs, attack);
    assert.equal(forced, true);
    assert.deepEqual(new Set([68, 114]), finishes);
    assert.deepEqual(board, before);
});
