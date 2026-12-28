import test from 'node:test';
import assert from 'node:assert/strict';

import { createGame as go } from '../src/services/games/go.js';
import { seededRandom } from '../src/utils/games/session.js';
import { sixPlan } from '../src/utils/games/sixPlan.js';
import { createGame as gomoku } from '../src/services/games/gomoku.js';
import { placement } from '../src/utils/games/liberties.js';
import { fieldMarks } from '../src/utils/games/fieldMarks.js';
import { libertyMap, planLiberties } from '../src/utils/games/libertyPlay.js';
import { createChessMatch } from '../src/services/games/chessMatch.js';
import { newRecord } from '../src/utils/games/arcadeRecords.js';
import { ArcadeSession } from '../src/services/games/ArcadeSession.js';
import { describeSquare } from '../src/utils/games/boardCoordinates.js';

function move(game, label) {
    const a = game.actions().find((m) => m.from + m.to === label);
    assert.ok(a, label);
    game.play(a);
}

function stone(game, at) {
    const a = game.actions().find((m) => m.target === at);
    assert.ok(a);
    game.play(a);
}

test('双兵破阵 · 越线计分，横移不重复，搜索和讲解均不能改变累计进度', () => {
    const g = createChessMatch('xiangqi', undefined, { variant: 'crossing', opening: 0 });
    assert.equal(g.view().landmarks.length, 18);
    move(g, 'a5a6');
    move(g, 'd9e8');
    move(g, 'a6b6');
    move(g, 'e8d9');
    const before = structuredClone(g.view());
    assert.deepEqual(before.tally.scores, [1, 0]);
    const best = g.choose(g.actions(), 'hard');
    assert.equal(best.from + best.to, 'c5c6');
    assert.match(g.explain(best), /获胜/);
    assert.deepEqual(g.view(), before);
    g.play(best);
    assert.equal(g.view().outcome, 'win');
    assert.equal(g.view().event.effect, '破阵');
    assert.deepEqual(g.view().tally.scores, [2, 0]);
});

test('双兵破阵 · 黑方翻面与金色建议走法均沿用真实坐标，吃掉已过线的兵也不扣分', () => {
    const g = createChessMatch('xiangqi', '3aka3/9/r8/9/P1P6/4P4/9/9/9/3AKA3 w - - 0 1', {
        variant: 'crossing',
        side: 1
    });
    move(g, 'a5a6');
    const s = g.view();
    const at = s.event.at;
    assert.equal(fieldMarks(s).get(at), 'defend');
    assert.match(describeSquare('xiangqi', s, at), /a6.*对方突破线/);
    move(g, 'a7a6');
    assert.deepEqual(g.view().tally.scores, [1, 0]);
    const old = structuredClone(g.view());
    g.choose(g.actions(), 'hard', 1000);
    assert.deepEqual(g.view(), old);
});

test('王丘争夺 · 双王仍可胜，受攻格不能进，可吃子登顶', () => {
    const bare = createChessMatch('chess', '7k/8/8/8/8/4K3/8/8 w - - 0 1', { variant: 'summit' });
    const before = bare.view();
    assert.equal(before.result, '');
    assert.deepEqual(before.landmarks.slice().sort(), [27, 28, 35, 36]);
    assert.equal(fieldMarks(before).get(36), 'hill');
    const best = bare.choose(bare.actions(), 'medium');
    assert.ok(before.landmarks.includes(best.target));
    bare.play(best);
    assert.equal(bare.view().outcome, 'win');
    const g = createChessMatch('chess', '4r2k/8/8/8/3p4/4K3/8/8 w - - 0 1', { variant: 'summit' });
    assert.ok(!g.actions().some((a) => a.to === 'e4'));
    move(g, 'e3d4');
    assert.equal(g.view().event.effect, '登顶');
    assert.equal(g.view().outcome, 'win');
});

test('王丘争夺 · 重复局面按实战记录计次，预览可预告和棋，试算不能增加次数', () => {
    const g = createChessMatch('chess', undefined, { variant: 'summit' });
    for (const m of ['g1f3', 'g8f6', 'f3g1', 'f6g8', 'g1f3', 'g8f6', 'f3g1']) move(g, m);
    const last = g.actions().find((a) => a.from === 'f6' && a.to === 'g8');
    for (let n = 0; n < 3; n++) {
        assert.match(g.preview(last).reason, /第三次相同局面/);
        assert.equal(g.view().result, '');
    }
    g.play(last);
    assert.equal(g.view().outcome, 'draw');
});

test('王丘争夺 · 立即受威胁时 AI 优先封住中心，试探过程不移动棋子', () => {
    const g = createChessMatch('chess', '8/8/5k2/8/8/7R/7K/8 w - - 0 1', { variant: 'summit' });
    const before = structuredClone(g.view());
    const action = g.choose(g.actions(), 'medium');
    assert.deepEqual(g.view(), before);
    g.play(action);
    assert.ok(g.actions().every((m) => m.piece !== 'k' || !g.view().landmarks.includes(m.target)));
});

test('深入敌后 · 预览标出敌军可入营点，不为暗子假设交锋结果', () => {
    const live = new ArcadeSession(
        'junqi',
        newRecord('junqi', { trial: { index: 0, legend: true } })
    );
    for (const index of [0, 1, 29])
        live.apply(live.options[index], { by: live.snapshot.turn ? 'bot' : 'human' });
    const before = structuredClone(live.engine.view());
    const exposed = live.preview(0);
    assert.deepEqual(exposed.danger, [36, 38]);
    assert.equal(live.preview(6).danger, undefined);
    assert.deepEqual(live.engine.view(), before);
    live.apply(live.options[0], { by: 'human' });
    for (const at of exposed.danger) assert.ok(live.options.some((a) => a.target === at));
});

test('深入敌后 · 送信部队再入新营不重复得分，暗棋的军衔保持隐藏', () => {
    const session = new ArcadeSession(
        'junqi',
        newRecord('junqi', { trial: { index: 1, legend: true } })
    );
    const start = session.snapshot;
    assert.equal(start.landmarks.length, 5);
    assert.ok(start.board.filter((p) => p?.side === 1).every((p) => p.hidden));
    for (const index of [0, 8, 24, 1, 30, 0, 21]) {
        session.apply(session.options[index], { by: session.snapshot.turn ? 'bot' : 'human' });
    }
    const s = session.snapshot;
    assert.deepEqual(s.tally.scores, [1, 0]);
    assert.deepEqual(s.couriers, [21]);
    assert.ok(s.landmarks.includes(17));
    const a = session.options.find((a) => a.source === 21 && a.target === 17);
    assert.match(session.engine.explain(a), /不能再次得分/);
    session.apply(a, { by: 'human' });
    const after = session.snapshot;
    assert.deepEqual(after.tally.scores, [1, 0]);
    assert.ok(after.landmarks.includes(17));
    assert.deepEqual(after.couriers, [17]);
    assert.match(describeSquare('junqi', after, 17), /已送信/);
    assert.equal(fieldMarks(after).get(21), 'outpost-red');
});

test('双落连六 · 黑首手一子，后续双方两子，第一子成线立即结束', () => {
    const g = gomoku({ variant: 'six' });
    assert.equal(g.view().left, 1);
    stone(g, 0);
    assert.equal(g.view().left, 2);
    stone(g, 15);
    assert.equal(g.view().turn, 1);
    assert.equal(g.view().left, 1);
    stone(g, 16);
    assert.equal(g.view().turn, 0);
    assert.deepEqual(g.view().duo, [15, 16]);
    assert.equal(fieldMarks(g.view()).get(16), 'second-stone');
    for (const t of [1, 2, 30, 31, 3, 4, 45, 46]) stone(g, t);
    assert.equal(g.view().result, '');
    const choice = g.choose(g.actions(), 'hard');
    assert.equal(choice.target, 5);
    g.play(choice);
    assert.deepEqual(g.view().duo, [5]);
    assert.equal(g.view().event.effect, '六连');
    assert.equal(g.view().outcome, 'win');
    assert.deepEqual(g.view().line, [0, 1, 2, 3, 4, 5]);
});

test('双落连六 · 预览指出漏防后需要同时填上的两点，封住后解除警示', () => {
    const g = gomoku({ variant: 'six' });
    for (const at of [0, 15, 16, 1, 2, 30, 31, 3, 92]) stone(g, at);
    assert.equal(g.view().event.effect, '冲六');
    stone(g, 102);
    const inspect = (target) => g.preview(g.actions().find((a) => a.target === target));
    assert.deepEqual(inspect(100).danger, [4, 5]);
    assert.equal(inspect(4).danger, undefined);
    assert.equal(inspect(5).danger, undefined);
    stone(g, 100);
    stone(g, 4);
    stone(g, 5);
    assert.equal(g.view().outcome, 'win');
});

test('双落连六 · AI 两子分别破坏两条必防线，不能只攻自己的同一条线', () => {
    const board = Array(225).fill(null);
    for (const t of [0, 1, 2, 3, 4, 30, 31, 32, 33, 34]) board[t] = 1;
    for (const t of [112, 113, 114]) board[t] = 0;
    const choices = () => board.flatMap((p, target) => (p === null ? [{ target }] : []));
    const plan = sixPlan(board, choices(), 0, 2, 'hard', () => 0);
    assert.equal(plan.reason, 'block');
    assert.deepEqual(new Set([plan.action.target, plan.next]), new Set([5, 35]));
    board[plan.action.target] = 0;
    assert.equal(sixPlan(board, choices(), 0, 1, 'hard', () => 0).action.target, plan.next);
});

test('双落连六 · 中途存档保留余子和手序，撤回第二子时仍由自己走', () => {
    const record = newRecord('gomoku', { setup: { variant: 'six', side: 1 } });
    const live = new ArcadeSession('gomoku', record);
    live.play('bot');
    live.play('human', 3);
    const second = new ArcadeSession('gomoku', structuredClone(record));
    assert.equal(second.snapshot.left, 1);
    assert.deepEqual(second.snapshot.duo, live.snapshot.duo);
    second.play('human', 4);
    second.undo();
    assert.deepEqual(second.snapshot, live.snapshot);
    second.redo();
    assert.equal(second.snapshot.turn, 1);
    assert.equal(second.snapshot.left, 2);
});

test('禁提争气 · 9、13、19 路抽样对照逐点模拟，拒绝自杀和提子且不给停着', () => {
    const rand = seededRandom(588);
    for (const size of [9, 13, 19]) {
        const g = go({ variant: 'liberty', size });
        let ply = 0;
        while (!g.view().result) {
            const s = g.view();
            const board = s.board.map((p) => p?.side ?? null);
            const actions = g.actions();
            assert.ok(actions.every((a) => a.kind === 'stone'));
            assert.equal(actions.length, s.mobility[s.activeSide]);
            if (ply % 19 === 0 || size === 9) {
                const map = libertyMap(board);
                for (const side of [0, 1]) {
                    const legal = [];
                    for (const [i, p] of board.entries()) {
                        if (p === null && placement(board, i, side)?.took === 0) legal.push(i);
                    }
                    assert.deepEqual(map.legal[side], legal);
                }
            }
            if (s.blocked.length) {
                const { at, reason } = s.blocked[0];
                assert.ok(reason.includes('禁提') || reason.includes('自杀'));
                const before = structuredClone(s);
                g.play({ kind: 'stone', target: at });
                assert.deepEqual(g.view(), before);
            }
            g.play(actions[Math.floor(rand() * actions.length)]);
            assert.ok(++ply <= size * size);
        }
        const last = g.view();
        assert.equal(last.mobility[last.activeSide], 0);
        assert.equal(last.event.effect, '绝路');
        assert.equal(g.actions().length, 0);
    }
});

test('禁提争气 · 唯一胜着与穷举吻合，封气标记只包含刚失去的空点', () => {
    const g = go({ variant: 'liberty', opening: 2 });
    const s = g.view();
    const raw = s.board.map((p) => p?.side ?? null);
    const map = libertyMap(raw);
    const wins = [];
    for (const action of g.actions()) {
        const p = planLiberties(raw, map, [action], 0, 'hard');
        if (p.wins || p.counts[1] === 0) wins.push(action.label);
    }
    assert.deepEqual(wins, ['G6']);
    assert.deepEqual(
        raw,
        s.board.map((p) => p?.side ?? null)
    );
    const choice = g.choose(g.actions(), 'hard');
    assert.equal(choice.label, 'G6');
    g.play(choice);
    const after = g.view();
    const lost = map.legal[1].filter((at) => after.blocked.some((p) => p.at === at));
    assert.deepEqual(after.sealed, lost);
});
