import { Vector3, PerspectiveCamera } from 'three';
import test from 'node:test';
import assert from 'node:assert/strict';

import { createGame as go } from '../src/services/games/go.js';
import { createGame as junqi } from '../src/services/games/junqi.js';
import { createGame as gomoku } from '../src/services/games/gomoku.js';
import { frameTable } from '../src/utils/games/seatCamera.js';
import { chooseDiscard, visibleCounts } from '../src/utils/mahjong/opponent.js';
import { createGame as kingdoms } from '../src/services/games/kingdoms.js';
import { createGame as werewolf } from '../src/services/games/werewolf.js';
import { createChessMatch } from '../src/services/games/chessMatch.js';

test('试走与切换三档难度只产生合法选择，不提前落子', () => {
    for (const make of [
        go,
        junqi,
        gomoku,
        kingdoms,
        werewolf,
        () => createChessMatch('chess'),
        () => createChessMatch('xiangqi')
    ]) {
        const game = make();
        for (const level of ['easy', 'medium', 'hard']) {
            const before = game.view(),
                options = game.actions();
            const move = game.choose(options, level);
            assert.ok(options.includes(move));
            assert.deepEqual(game.view(), before);
            game.play(move);
        }
    }
});

test('困难象棋与国际象棋优先执行一步将杀', () => {
    for (const [id, fen] of [
        ['xiangqi', '4k4/9/3R1R3/9/9/9/9/9/4P4/4K4 w - - 0 1'],
        ['chess', '7k/5Q2/6K1/8/8/8/8/8 w - - 0 1']
    ]) {
        const game = createChessMatch(id, fen);
        game.play(game.choose(game.actions(), 'hard'));
        assert.match(game.view().result, /将死/);
    }
});

test('麻将按可见余张选择听口，不读取其他席位的手牌或暗杠', () => {
    const hand = [0, 1, 2, 3, 4, 5, 9, 10, 11, 12, 13, 14, 16, 23];
    const player = { hand, melds: [], river: [] };
    const opponent = {
        river: [{ tile: 16 }, { tile: 6, claimed: true }],
        melds: [
            { kind: 'pong', tile: 6 },
            {
                kind: 'closed',
                get tile() {
                    throw Error('暗杠不可见');
                }
            }
        ],
        get hand() {
            throw Error('对手手牌不可见');
        }
    };
    const seen = visibleCounts([player, opponent], 0);
    assert.equal(seen[6], 3);
    assert.equal(seen[16], 2);
    assert.equal(chooseDiscard(player, 'hard', seen), 23);
});

test('玩家席透视在横屏和竖屏都能容纳桌沿，近端有明显透视放大', () => {
    for (const aspect of [0.8, 1.7, 2.1]) {
        const camera = new PerspectiveCamera(36, aspect, 0.08, 220);
        frameTable(camera, 12, 8, aspect, 23, 0, 2);
        for (const x of [-6, 6])
            for (const z of [-4, 4])
                for (const y of [-0.7, 2]) {
                    const point = new Vector3(x, y, z).project(camera);
                    assert.ok(Math.abs(point.x) < 1 && Math.abs(point.y) < 1);
                }
        const near = new Vector3(1, 0, 3).project(camera).x;
        const far = new Vector3(1, 0, -3).project(camera).x;
        assert.ok(near > far * 1.12);
    }
});
