import assert from 'node:assert/strict';

import { RULES } from '../src/config/mahjongRules.js';
import { seededRandom } from '../src/utils/games/session.js';
import { newRound } from '../src/services/mahjong/round.js';
import { discardHint, chooseDiscard, visibleCounts } from '../src/utils/mahjong/opponent.js';

const WARMUP = 30;
const SAMPLES = 600;
const SEED = 23244;

function distribution(values) {
    const sorted = values.sort((a, b) => a - b);
    const percentile = (q) => sorted[Math.floor((sorted.length - 1) * q)].toFixed(3);
    return {
        中位数: percentile(0.5),
        P95: percentile(0.95),
        P99: percentile(0.99),
        最大: percentile(1)
    };
}

function measure(mode, random) {
    const hints = [];
    const bots = [];
    for (let i = -WARMUP; i < SAMPLES; i++) {
        const { players, wonTiles } = newRound({ mode, dealer: 0, random });
        const seat = players[0];
        // 交替覆盖普通手牌、定缺受限和多种候选听口。发牌不计入提示耗时。
        if ((mode === 'zunyi' || mode === 'sichuan') && i % 2 === 0) seat.missing = 2;
        if (i % 4 === 1) seat.hand = Array.from({ length: 14 }, (_, tile) => tile);

        const start = performance.now();
        const hint = discardHint(seat, visibleCounts(players, 0, wonTiles));
        const middle = performance.now();
        const tile = chooseDiscard(seat, 'hard', visibleCounts(players, 0, wonTiles));
        const end = performance.now();

        assert.equal(hint.tile, tile);
        assert.ok(hint.previews.has(tile));
        if (i < 0) continue;
        hints.push(middle - start);
        bots.push(end - middle);
    }
    return { hints: distribution(hints), bots: distribution(bots) };
}

const random = seededRandom(SEED);
const rows = {};
for (const [mode, rule] of Object.entries(RULES)) {
    const { hints, bots } = measure(mode, random);
    rows[rule.name + ' · 提示'] = hints;
    rows[rule.name + ' · 困难选牌'] = bots;
}
console.log(`每种玩法预热 ${WARMUP} 次，采样 ${SAMPLES} 次，单位为毫秒。随机种子 ${SEED}。`);
console.table(rows);
