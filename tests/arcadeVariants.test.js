import { Plane, Vector3, Raycaster, PerspectiveCamera } from 'three';
import test from 'node:test';
import assert from 'node:assert/strict';

import { villageSeats } from '../src/config/gamePieces.js';
import { challenges } from '../src/config/arcadeModes.js';
import { oddsPieces } from '../src/config/chessPuzzles.js';
import { describeSeat } from '../src/utils/games/fieldMarks.js';
import { labelAt, frameTable, villageLabels } from '../src/utils/games/seatCamera.js';
import { createChessMatch } from '../src/services/games/chessMatch.js';
import {
    newRecord,
    readLibrary,
    saveLibrary,
    validRecord,
    rememberFrame
} from '../src/utils/games/arcadeRecords.js';
import { ArcadeSession } from '../src/services/games/ArcadeSession.js';
import { boardHit, squareName, describeSquare } from '../src/utils/games/boardCoordinates.js';

function start(id, setup) {
    return new ArcadeSession(id, newRecord(id, { setup }));
}

function fromRecord(session) {
    return new ArcadeSession(session.record.id, structuredClone(session.record));
}

for (const [id, puzzles] of Object.entries(challenges)) {
    test(id + ' · 所有关卡可解、回放一致且通关列表独立于最近战绩', () => {
        const shelf = readLibrary(id, { getItem: () => null });
        assert.equal(puzzles.length, 8);
        for (const [challenge, puzzle] of puzzles.entries()) {
            const game = start(id, { variant: 'challenge', challenge });
            assert.equal(game.snapshot.turn, 0);
            assert.ok(game.snapshot.edition.includes(puzzle.name));
            assert.match(game.snapshot.objective, /步/);
            let count = 0;
            while (!game.snapshot.result) {
                if (!game.snapshot.turn) {
                    count++;
                    assert.ok(game.suggest()?.reason);
                }
                game.play(game.snapshot.turn ? 'bot' : 'assist', null, 'easy');
                assert.ok(count <= puzzle.moves);
            }
            assert.equal(game.snapshot.outcome, 'win', puzzle.name);
            const replay = new ArcadeSession(id, structuredClone(game.record), true);
            replay.seek(game.cursor);
            assert.deepEqual(replay.snapshot, game.snapshot);
            rememberFrame(shelf, game.record, game.snapshot);
            rememberFrame(shelf, game.record, game.snapshot);
        }
        shelf.recent = [];
        const store = new Map();
        const storage = { setItem: (k, v) => store.set(k, v), getItem: (k) => store.get(k) };
        saveLibrary(id, shelf, storage);
        const saved = readLibrary(id, storage);
        assert.equal(saved.stats.win, 8);
        assert.deepEqual(
            saved.cleared,
            puzzles.map((_, index) => index)
        );
    });
}

for (const id of ['chess', 'xiangqi']) {
    test(id + ' · 执黑翻转棋盘与坐标，电脑首着不能撤销，反复续玩不改行棋权', () => {
        const a = start(id, { variant: 'standard', side: 0 });
        const b = start(id, { variant: 'standard', side: 1 });
        assert.deepEqual(b.snapshot.board, [...a.snapshot.board].reverse());
        assert.equal(b.snapshot.turn, 1);
        assert.equal(b.frame().options.length, 0);
        assert.equal(b.options[0].target, b.snapshot.board.length - 1 - a.options[0].target);
        b.play('bot', null, 'easy');
        assert.equal(b.canUndo, false);
        const first = b.snapshot;
        b.play('human', 0);
        b.play('bot', null, 'easy');
        assert.deepEqual(fromRecord(b).snapshot, b.snapshot);
        b.undo();
        assert.deepEqual(b.snapshot, first);
        assert.equal(b.canUndo, false);
        b.redo();
        assert.equal(b.cursor, 3);
    });

    test(id + ' · 每道二步杀的首着可应对所有防守，允许自行找出其他杀法', () => {
        for (const [challenge, puzzle] of challenges[id].entries()) {
            const game = start(id, { variant: 'challenge', challenge });
            const key = game.suggest();
            game.play('human', key.index);
            if (puzzle.moves === 1) assert.equal(game.snapshot.outcome, 'win');
            else {
                assert.ok(game.options.length);
                for (const [index] of game.options.entries()) {
                    const copy = fromRecord(game);
                    copy.record.steps.push({ by: 'bot', index });
                    copy.seek(2);
                    assert.ok(
                        copy.options.some((a) => a.mate),
                        puzzle.name
                    );
                    copy.play('assist');
                    assert.equal(copy.snapshot.outcome, 'win');
                }
            }
        }
        const game = start(id, { variant: 'challenge', challenge: 0 });
        game.play(
            'human',
            game.options.findIndex((a) => !a.mate)
        );
        assert.equal(game.snapshot.outcome, 'loss');
    });
}

test('中国象棋 · 五种让子按让方准确移除指定子力，不影响红先', () => {
    for (const [odds, item] of Object.entries(oddsPieces)) {
        for (const side of [0, 1])
            for (const give of [true, false]) {
                const game = createChessMatch('xiangqi', undefined, {
                    variant: 'odds',
                    side,
                    give,
                    odds
                });
                const { board, activeSide, flipped } = game.view();
                assert.equal(activeSide, 0);
                if (flipped) board.reverse();
                const giver = give ? side : 1 - side;
                assert.equal(board.filter((p) => p?.side === giver).length, 16 - item.files.length);
                assert.equal(board.filter((p) => p?.side !== giver && p).length, 16);
                for (const file of item.files) {
                    const rank = item.rank ?? 0;
                    const index = (giver ? rank : 9 - rank) * 9 + file.charCodeAt(0) - 97;
                    assert.equal(board[index], null);
                }
            }
    }
});

test('国际象棋 · 双钟加秒、临时用时、悔棋重做和超时回放', () => {
    const game = start('chess', { variant: 'timed', clock: 'quick' });
    game.play('human', 0, 'easy', null, 2700);
    assert.deepEqual(game.clocks, [179300, 180000]);
    game.play('bot', null, 'easy', null, 1500);
    const saved = [...game.clocks];
    assert.ok(saved[1] <= 180500);
    game.undo();
    assert.deepEqual(game.clocks, [180000, 180000]);
    game.redo();
    assert.deepEqual(game.clocks, saved);
    game.record.elapsed = 179300;
    const resume = fromRecord(game);
    const before = resume.snapshot;
    resume.play('human', 1);
    assert.equal(resume.snapshot.outcome, 'loss');
    assert.match(resume.snapshot.result, /超时/);
    assert.equal(resume.clocks[0], 0);
    assert.equal(resume.record.steps.at(-1).timeout, true);
    assert.deepEqual(resume.snapshot.board, before.board);
    const replay = new ArcadeSession('chess', structuredClone(resume.record), true);
    replay.seek(resume.cursor);
    assert.deepEqual(replay.snapshot, resume.snapshot);
    assert.deepEqual(replay.clocks, resume.clocks);
    replay.seek(1);
    assert.deepEqual(replay.clocks, [179300, 180000]);
    const black = start('chess', { variant: 'timed', side: 1, clock: 'blitz' });
    black.play('bot', null, 'hard', null, 60001);
    assert.equal(black.snapshot.outcome, 'win');
    assert.match(black.snapshot.result, /黑方胜/);
});

test('旧版记录仍然可还原，新版记录拒绝非法赛制和棋盘尺寸', () => {
    for (const id of ['go', 'chess', 'xiangqi', 'kingdoms', 'werewolf', 'junqi', 'gomoku']) {
        const record = newRecord(id);
        record.version = 1;
        delete record.setup;
        assert.ok(validRecord(record, id));
        const game = new ArcadeSession(id, record);
        for (let n = 0; n < 5 && !game.snapshot.result; n++) {
            if (game.snapshot.turn) game.play('bot', null, 'easy');
            else game.play('human', 0);
        }
        assert.deepEqual(fromRecord(game).snapshot, game.snapshot);
        assert.equal(validRecord(newRecord(id, { setup: { variant: 'fake' } }), id), false);
    }
    for (const setup of [{ size: 10 }, { handicap: -1 }, { challenge: 8 }, { side: 2 }]) {
        assert.equal(validRecord(newRecord('go', { setup }), 'go'), false);
    }
});

test('执黑与执白 · 王车易位两枚棋子坐标一致，应将后移除被将标记', () => {
    for (const side of [0, 1]) {
        for (const [label, from, at] of [
            ['O-O', 63, 61],
            ['O-O-O', 56, 59]
        ]) {
            const game = createChessMatch('chess', 'r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1', {
                side
            });
            const move = game.actions().find((a) => a.label === label);
            game.play(move);
            const snapshot = game.view();
            const flip = (i) => (side ? 63 - i : i);
            assert.deepEqual(snapshot.rookMove, { from: flip(from), at: flip(at) });
            assert.equal(snapshot.board[flip(at)].type, 'r');
            assert.equal(snapshot.board[move.target].type, 'k');
            assert.equal(snapshot.event.effect, '易位');
            game.play(game.actions()[0]);
            assert.equal(game.view().rookMove, null);
        }
        const check = createChessMatch('chess', '4k3/8/8/8/8/8/4R3/6K1 b - - 0 1', { side });
        assert.equal(check.view().checked, side ? 59 : 4);
        check.play(check.actions()[0]);
        assert.equal(check.view().checked, -1);
    }
});

test('首版围棋 · 回放按整块棋的遍历顺序还原死子和数子进度', () => {
    const record = newRecord('go');
    record.version = 1;
    delete record.setup;
    record.steps = [0, 1, 7, 7, 77, 77, 1].map((index, i) => ({
        index,
        by: i % 2 ? 'bot' : 'human'
    }));
    record.cursor = record.steps.length;
    const game = new ArcadeSession('go', record);
    assert.equal(game.snapshot.event.at, 9);
    assert.equal(game.snapshot.board[0].dead, true);
    assert.equal(game.snapshot.board[9].dead, true);
    assert.equal(game.snapshot.board[2].dead, false);
    game.undo();
    assert.equal(game.snapshot.board[0].dead, false);
    game.redo();
    assert.equal(game.snapshot.board[0].dead, true);
});

test('恢复前拒绝不存在的身份、旧牌池开关和类型错误的模式设置', () => {
    for (const [id, setup] of [
        ['werewolf', { variant: 'dusk', role: '白痴' }],
        ['werewolf', { variant: 'moon', pair: 'hunter', role: '白痴' }],
        ['werewolf', { variant: 'moon', pair: 'unknown' }],
        ['kingdoms', { variant: 'pairs', role: '主公' }],
        ['kingdoms', { legacy: true }],
        ['junqi', { variant: 'four', open: 'false' }],
        ['gomoku', { variant: 'swap', restricted: 1 }]
    ]) {
        assert.equal(validRecord(newRecord(id, { setup }), id), false);
    }
});

test('三维棋盘 · 放大、平移、旋转和复位后，屏幕点按与推荐位置一致', () => {
    const camera = new PerspectiveCamera(36, 1, 0.1, 200);
    const station = new Vector3(1.2, 0.15, -1.6);
    for (const aspect of [0.55, 1, 1.8]) {
        const frame = (crop) => frameTable(camera, 12, 12, aspect, 58, 0.48, 2, crop);
        frame();
        const origin = station.clone().project(camera);
        const crop = { scale: 2.5, x: -2, y: 2 };
        frame(crop);
        assert.equal(crop.x, -0.6);
        assert.equal(crop.y, 0.6);
        const zoomed = station.clone().project(camera);
        assert.ok(Math.abs(zoomed.x - (origin.x - crop.x) * crop.scale) < 1e-10);
        assert.ok(Math.abs(zoomed.y - (origin.y - crop.y) * crop.scale) < 1e-10);
        assert.ok(zoomed.unproject(camera).distanceTo(station) < 1e-8);
        frame();
        assert.ok(station.clone().project(camera).distanceTo(origin) < 1e-10);
    }
});

test('报点 · 跳过围棋的 I 列，执黑两端坐标和翻转前的棋谱一致', () => {
    assert.equal(squareName('go', 180, 19), 'K10');
    assert.equal(squareName('go', 18, 19), 'T19');
    assert.equal(squareName('gomoku', 8, 15), 'I15');
    assert.equal(squareName('junqi', 4, 5, 12), 'E12');
    for (const id of ['xiangqi', 'chess']) {
        for (const side of [0, 1]) {
            const game = start(id, { variant: 'standard', side });
            const { cols, rows, flipped } = game.snapshot;
            for (const { from, to, source, target } of game.options) {
                assert.equal(squareName(id, source, cols, rows, flipped), from);
                assert.equal(squareName(id, target, cols, rows, flipped), to);
            }
        }
    }
});

test('报点 · 解释禁点且不会提前暴露暗棋军衔', () => {
    const blocked = [{ at: 112, reason: '三三' }];
    const state = { cols: 15, rows: 15, board: [], blocked };
    assert.equal(describeSquare('gomoku', state, 112), 'H8 · 三三');
    const army = {
        cols: 5,
        rows: 12,
        preparing: false,
        board: [{ label: '司令', hidden: true, moved: true }]
    };
    assert.equal(describeSquare('junqi', army, 0), 'A12 · 暗子已移动');
    assert.equal(describeSquare('junqi', { ...army, preparing: undefined }, 0), '1 · 暗子已移动');
});

test('国际象棋 · 格心与已点亮目标优先，不会被前一排的立体高子截走', () => {
    const camera = new PerspectiveCamera(36, 1, 0.08, 220);
    const plane = new Plane(new Vector3(0, 1, 0), -0.005);
    const raycaster = new Raycaster();
    const snapshot = { cols: 8, rows: 8 };
    for (const [aspect, yaw, elevation] of [
        [1.32, 0, 55],
        [0.6, 0.37, 50],
        [1.9, -0.37, 66]
    ]) {
        frameTable(camera, 9.05, 8.95, aspect, elevation, yaw, 1);
        for (let i = 0; i < 64; i++) {
            for (const height of [0.07, 0.16]) {
                const target = new Vector3((i % 8) - 3.5, height, Math.floor(i / 8) - 3.5);
                raycaster.setFromCamera(target.project(camera), camera);
                const hit = raycaster.ray.intersectPlane(plane, new Vector3());
                const uv = { x: hit.x / 8 + 0.5, y: 0.5 - hit.z / 8 };
                assert.deepEqual(boardHit(uv, snapshot, []), { index: i, direct: true });
            }
        }
    }
    const edge = { x: 1, y: 0 };
    assert.deepEqual(boardHit(edge, snapshot, []), { index: 63, direct: false });
    assert.deepEqual(boardHit(edge, snapshot, [63]), { index: 63, direct: true });
});

test('圆桌席名 · 6、9、12 席在窄屏和旋转后仍各自可点，不挡相邻席位', () => {
    const camera = new PerspectiveCamera(36, 1, 0.08, 220);
    for (const seats of Object.values(villageSeats)) {
        const full = seats.length === 12;
        const w = full ? 14.05 : 12.05;
        const h = full ? 9.95 : 7.95;
        // 结算时全员可见，按有第二行身份的最大高度验算。
        const board = seats.map(() => ({ sub: '平民' }));
        for (const [width, height, pitch] of [
            [296, 280, 38],
            [366, 390, 38],
            [900, 630, 29]
        ]) {
            for (const yaw of [-0.37, -0.15, 0, 0.15, 0.37]) {
                for (const offset of [-5, 0, 11]) {
                    frameTable(camera, w, h, width / height, pitch + offset, yaw, 2.6, null, true);
                    const labels = villageLabels(camera, seats, width, height);
                    for (const [index, label] of labels.entries()) {
                        const { x, y, space, detailed } = label;
                        const half = detailed ? 16 : 9;
                        assert.ok(x >= space / 2 && x + space / 2 <= width);
                        assert.ok(y >= half && y + half <= height);
                        assert.equal(labelAt(labels, board, x, y), index);
                        for (const other of labels.slice(index + 1)) {
                            const separate = Math.abs(x - other.x) >= (space + other.space) / 2;
                            if (separate) continue;
                            assert.ok(Math.abs(y - other.y) >= half + (other.detailed ? 16 : 9));
                        }
                    }
                    assert.equal(labelAt(labels, board, 0, 0), -1);
                }
            }
        }
    }
});

test('三维读牌和读屏复用席位文案，未公开身份和私人查验都不出现在席名里', () => {
    const piece = {
        label: '青栀',
        sub: '在场',
        note: '2 号席 · 警长',
        badge: true,
        inspection: true,
        role: '狼王',
        claims: [{ target: 1, wolf: true }]
    };
    assert.equal(describeSeat(1, piece), '2 号席 · 青栀 · 警长 · 在场');
    assert.equal(describeSeat(1, { ...piece, sub: '狼王' }), '2 号席 · 青栀 · 警长 · 狼王');
});
