import { Chess } from 'chess.js';
import { Chess as Xiangqi } from '@weshell/xiangqi.js';

import { searchChess } from './chessSearch.js';
import { ThreeChecks } from './ThreeChecks.js';
import { Breakthrough } from './Breakthrough.js';
import { checkOpenings, dailyOpenings } from '../../config/arcadeTrials.js';
import { oddsPieces, chessPuzzles, timeControls } from '../../config/chessPuzzles.js';
import { journal } from '../../utils/games/session.js';
import { legendBoards } from '../../config/arcadeLegends.js';
import { eastern, eastValues } from '../../config/xiangqiPieces.js';

const western = { p: '兵', r: '车', n: '马', b: '象', q: '后', k: '王' };
const westValues = { p: 1, r: 5, n: 3, b: 3.2, q: 9, k: 100 };

export function createChessMatch(id, fen, setup = {}) {
    const east = id === 'xiangqi';
    const values = east ? eastValues : westValues;
    const { variant, challenge = 0 } = setup;
    const puzzle = variant === 'challenge' ? chessPuzzles[id][challenge] : null;
    const side = puzzle ? Number(puzzle.fen.endsWith(' b')) : Number(setup.side === 1);
    const racing = east ? variant === 'crossing' : variant === 'summit';
    const diagram = racing ? legendBoards[id][setup.opening] : null;
    const position = puzzle ? puzzle.fen + ' - - 0 1' : (fen ?? diagram ?? undefined);
    const engine = east ? new Xiangqi(position) : new Chess(position);
    const cols = east ? 9 : 8,
        rows = east ? 10 : 8,
        sides = east ? ['红方', '黑方'] : ['白方', '黑方'];
    const log = journal();
    if (!east && variant === 'checks') {
        const opening = dailyOpenings.chess[setup.dailyOpening] ?? checkOpenings[setup.opening];
        if (opening) for (const san of opening) engine.move(san);
    }
    const checks = !east && variant === 'checks' ? new ThreeChecks(engine) : null;
    const race = racing ? new Breakthrough(engine, east) : null;
    let edition = '标准对局';
    let ply = 0;
    let rookMove = null;

    if (puzzle) {
        edition = '残局 ' + (challenge + 1) + ' · ' + puzzle.name;
    } else if (east && variant === 'odds') {
        const odds = oddsPieces[setup.odds] ?? oddsPieces.knight;
        const giver = setup.give ? side : 1 - side;
        const rank = odds.rank ?? 0;
        for (const file of odds.files) {
            engine.remove(file + (giver ? 9 - rank : rank));
        }
        edition = sides[giver] + '让' + odds.label;
    } else if (race) {
        edition = east ? '双兵破阵' : '王丘争夺';
    } else if (checks) {
        edition = '三次将军';
    } else if (!east && variant === 'timed') {
        const control = timeControls[setup.clock] ?? timeControls.quick;
        edition = '限时 · ' + control.label;
    }

    function index(square) {
        const i =
            (rows - 1 - (Number(square.slice(1)) - (east ? 0 : 1))) * cols +
            square.charCodeAt(0) -
            97;
        return side ? rows * cols - 1 - i : i;
    }

    function actions() {
        return engine.moves({ verbose: true }).map((m) => ({
            from: m.from,
            to: m.to,
            promotion: m.promotion,
            source: index(m.from),
            target: index(m.to),
            label: east ? m.zh : m.san,
            piece: m.piece,
            capture: m.captured,
            mate: east ? m.isCheckmate : m.san.includes('#'),
            check: east ? m.isCheck : m.san.includes('+')
        }));
    }

    function play(a) {
        const m = engine.move(a);
        checks?.push();
        const scored = race?.push(m);
        race?.remember();
        ply++;
        let effect = m.captured ? '吃子' : '移动';
        if (engine.isCheck()) effect = '将军';
        rookMove = null;
        if (!east && m.san.startsWith('O-O')) {
            effect = '易位';
            const long = m.san.startsWith('O-O-O');
            const rank = m.from.slice(1);
            rookMove = {
                from: index((long ? 'a' : 'h') + rank),
                at: index((long ? 'd' : 'f') + rank)
            };
        }
        if (m.promotion) effect = '升变';
        if (engine.isCheckmate()) effect = '将死';
        let text = sides[Number(m.color === 'b')] + ' · ' + (east ? m.zh : m.san);
        if (checks && engine.isCheck()) {
            const total = checks.scores[Number(m.color === 'b')];
            text += ' · 第 ' + total + ' 次将军';
            if (!engine.isCheckmate()) effect = ['', '将军', '二将', '三将'][total];
        }
        if (scored) {
            const signal = east ? '破阵' : '登顶';
            text += ' · ' + signal;
            if (!engine.isCheckmate()) effect = signal;
        }
        log.record(text, a.target, effect, a.source);
    }

    function priority(a) {
        const x = a.target % cols,
            y = Math.floor(a.target / cols);
        return (
            (race?.priority(a, Number(engine.turn() === 'b')) ?? 0) +
            (a.check ? 2 : 0) +
            (a.check && checks ? 15 : 0) +
            (values[a.capture] || 0) * 6 +
            (values[a.promotion] || 0) * 5 +
            (cols / 2 - Math.abs(x - (cols - 1) / 2)) * 0.18 +
            (rows / 2 - Math.abs(y - (rows - 1) / 2)) * 0.13 +
            (a.piece === 'k' ? -1 : 0) +
            Math.random() * 0.7
        );
    }

    function choose(options, level = 'medium', remaining = Infinity) {
        const mate = options.find((a) => a.mate);
        if (mate) return mate;
        const active = Number(engine.turn() === 'b');
        if (race) {
            const win = options.find((a) => race.finishes(a, active));
            if (win) return win;
        }
        if (checks?.scores[active] === 2) {
            const winning = options.find((a) => a.check);
            if (winning) return winning;
        }
        if (puzzle && ply === 0) {
            const best = options.find((a) => a.from + a.to + (a.promotion || '') === puzzle.first);
            if (best) return best;
        }
        if (puzzle && ply % 2 === 1) {
            // 防守者优先避开一步杀，避免靠电脑送子过关。
            const safe = options.filter((a) => {
                engine.move(a);
                try {
                    return !engine
                        .moves({ verbose: true })
                        .some((m) => (east ? m.isCheckmate : m.san.includes('#')));
                } finally {
                    engine.undo();
                }
            });
            if (safe.length) options = safe;
            else return options[Math.floor(Math.random() * options.length)];
        }
        if (level === 'hard') {
            const budget = Math.max(12, Math.min(850, remaining / 42));
            return searchChess(engine, options, values, east, budget, checks, race);
        }
        if (level === 'easy')
            return options.reduce(
                (best, a) => {
                    const score = priority(a) + Math.random() * 4;
                    return score > best.score ? { score, action: a } : best;
                },
                { score: -Infinity }
            ).action;
        // 对手只差一将时逐个检查防线，避免漏掉低子力价值的唯一防守。
        const dangerCheck = checks?.scores[1 - active] === 2;
        let limit = remaining < 1000 ? 3 : 8;
        if (dangerCheck || race?.imminent(1 - active)) limit = options.length;
        const ranked = options
            .map((a) => ({ a, v: priority(a) }))
            .sort((a, b) => b.v - a.v)
            .slice(0, limit);
        for (const entry of ranked) {
            engine.move(entry.a);
            try {
                if (engine.isCheckmate() || (east && engine.isStalemate())) {
                    entry.v += 10000;
                    continue;
                }
                const replies = engine.moves({ verbose: true });
                let danger = 0;
                for (const m of replies) {
                    if (east ? m.isCheckmate : m.san.includes('#')) {
                        danger = 10000;
                        break;
                    }
                    if (race?.finishes(m, 1 - active)) {
                        danger = 10000;
                        break;
                    }
                    if (dangerCheck && m.san.includes('+')) {
                        danger = 10000;
                        break;
                    }
                    danger = Math.max(
                        danger,
                        (values[m.captured] || 0) * 5 + (values[m.promotion] || 0) * 4
                    );
                }
                // 面对同样安全的路线优先换线，不能为避免重复而放弃唯一防守。
                if (race?.repeats()) entry.v -= 8;
                entry.v -= danger;
                if (engine.isCheck()) entry.v += 1;
            } finally {
                engine.undo();
            }
        }
        return ranked.sort((a, b) => b.v - a.v)[0]?.a;
    }

    function view() {
        const activeSide = Number(engine.turn() === 'b');
        const turn = Number(activeSide !== side);
        let result = '';
        let outcome = '';
        const drawn = (checks ?? race)?.draw();
        if (race?.won && !engine.isCheckmate()) {
            result = sides[1 - activeSide] + '胜 · ' + (east ? '双兵破阵' : '王登中心');
            outcome = turn === 1 ? 'win' : 'loss';
        } else if (checks?.won && !engine.isCheckmate()) {
            result = sides[1 - activeSide] + '胜 · 三次将军';
            outcome = turn === 1 ? 'win' : 'loss';
        } else if (engine.isCheckmate() || (east && engine.isStalemate())) {
            result = sides[1 - activeSide] + '胜 · ' + (engine.isCheckmate() ? '将死' : '困毙');
            outcome = turn === 1 ? 'win' : 'loss';
        } else if (drawn ?? engine.isDraw()) {
            outcome = 'draw';
            let reason = '自然限着';
            if (engine.isStalemate()) reason = '无子可动';
            else if (engine.isThreefoldRepetition()) reason = '三次重复';
            else if (engine.isInsufficientMaterial()) reason = '子力不足';
            result = '和棋 · ' + (drawn || reason);
        }
        const used = Math.ceil(ply / 2);
        if (puzzle) {
            if (outcome === 'win') result = '闯关成功 · ' + result;
            else if (result || used >= puzzle.moves) {
                outcome = 'loss';
                result = '闯关未成 · ' + (result || '限定步数已用完');
            }
        }
        const pieces = engine.board().flat();
        if (side) pieces.reverse();
        const checked = engine.isCheck()
            ? pieces.findIndex((p) => p?.type === 'k' && p.color === engine.turn())
            : -1;
        const score = checks ?? race;
        let title = '将军';
        if (race) title = east ? '突破' : '登顶';
        return {
            ...log.display(),
            landmarks: race?.targets(index),
            edition,
            activeSide,
            playerSide: side,
            flipped: !!side,
            rookMove,
            tally: score
                ? {
                      title,
                      names: sides,
                      scores: [...score.scores],
                      goal: race?.goal ?? 3,
                      side,
                      unit: east ? '兵' : '次'
                  }
                : null,
            checked,
            objective: puzzle
                ? puzzle.moves +
                  ' 步内' +
                  (east ? '制胜' : '将死对手') +
                  ' · 剩余 ' +
                  (puzzle.moves - used) +
                  ' 步'
                : '',
            turn,
            result,
            outcome,
            round: 1 + Math.floor(ply / 2),
            cols,
            rows,
            board: pieces.map((p) => {
                if (!p) return null;
                return {
                    label: east ? eastern[p.color][p.type] : western[p.type],
                    type: p.type,
                    side: Number(p.color === 'b')
                };
            }),
            status: result || sides[activeSide] + '行棋' + (engine.isCheck() ? ' · 将军' : ''),
            info: '你执' + sides[side],
            detail: '已走 ' + ply + ' 手'
        };
    }

    function preview(action) {
        const info = {};
        info.reason = explain(action, info);
        return info;
    }

    function explain(action, info) {
        if (puzzle && !ply && action.from + action.to + (action.promotion || '') === puzzle.first)
            return puzzle.tip;
        const inCheck = engine.isCheck();
        const move = engine.move(action);
        try {
            if (engine.isCheckmate()) return '这一步可以直接将死对方。';
            if (east && engine.isStalemate()) return '走完后对方无子可动，困毙取胜。';
            if (checks && engine.isCheck()) {
                const count = checks.scores[side] + 1;
                if (count === 3) return '这是第三次将军，直接获胜。';
                return '第 ' + count + ' 次将军，还差 ' + (3 - count) + ' 次，对方必须先应将。';
            }
            if (checks?.scores[1 - side] === 2) {
                const lost = engine.moves().some((san) => /[+#]$/.test(san));
                if (lost) return '对方下一手可以完成第三将，留意其他防守选择。';
                return '封住对方下一手将军的路线，守住最后一道防线。';
            }
            if (race) {
                if (engine.isThreefoldRepetition()) return '这一步会形成第三次相同局面，双方和棋。';
                if (race.finishes(action, side))
                    return east
                        ? '第二枚兵卒突破敌阵，直接获胜。'
                        : '王踏上中心格，合法落点不会受攻，直接获胜。';
                if (race.imminent(1 - side)) {
                    const wins = engine
                        .moves({ verbose: true })
                        .filter((m) => race.finishes(m, 1 - side));
                    if (wins.length) {
                        const targets = [...new Set(wins.map((m) => m.to))];
                        if (info) info.danger = targets.map(index);
                        return '对手能在 ' + targets.join('、') + ' 直接取胜，试试封锁标记格。';
                    }
                }
                if (race.scoresMove(action, side))
                    return '这枚兵卒越过目标线，得分永久保留。再送一枚就能取胜。';
                if (race.priority(action, side) > 0)
                    return east
                        ? '推进兵卒，争取穿过第二道防线。'
                        : '让王靠近中心，先确认下一格是否受对方控制。';
                if (race.imminent(1 - side)) return '不给对方直接冲线的机会，同时争取主动。';
            }
            if (engine.isCheck()) return '形成将军，迫使对手先应将。';
            if (inCheck) return '解除对方的将军，保住己方主帅。';
            if (action.promotion) return '兵到达底线，升变为' + western[action.promotion] + '。';
            if (action.capture) {
                const piece = east
                    ? eastern[side ? 'w' : 'b'][action.capture]
                    : western[action.capture];
                return '吃掉对方的' + piece + '，留意对方回吃。';
            }
            if (!east && move.san.startsWith('O-O')) return '王车易位，让王离开中央并激活车。';
            const file = Math.abs((action.target % cols) - (cols - 1) / 2);
            if (file <= 1) return '向中路调子，争取中心控制。';
            return '调整这枚棋子的位置，留意对手能否反攻中路。';
        } finally {
            engine.undo();
        }
    }

    return { actions, view, play, choose, explain, preview };
}
