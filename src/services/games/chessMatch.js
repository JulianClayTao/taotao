import { Chess } from 'chess.js';
import { Chess as Xiangqi } from '@weshell/xiangqi.js';

import { searchChess } from './chessSearch.js';
import { journal } from '../../utils/games/session.js';

const western = { p: '兵', r: '车', n: '马', b: '象', q: '后', k: '王' };
const eastern = {
    w: { p: '兵', r: '俥', n: '傌', b: '相', a: '仕', k: '帥', c: '炮' },
    b: { p: '卒', r: '車', n: '馬', b: '象', a: '士', k: '將', c: '砲' }
};
const values = { p: 1, r: 5, n: 3, b: 3, a: 2, q: 9, k: 100, c: 4 };

export function createChessMatch(id, fen) {
    const east = id === 'xiangqi',
        engine = east ? new Xiangqi(fen) : new Chess(fen);
    const cols = east ? 9 : 8,
        rows = east ? 10 : 8,
        sides = east ? ['红方', '黑方'] : ['白方', '黑方'];
    const log = journal();
    let ply = 0;

    function index(square) {
        return (
            (rows - 1 - (Number(square.slice(1)) - (east ? 0 : 1))) * cols +
            square.charCodeAt(0) -
            97
        );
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
            capture: m.captured
        }));
    }

    function play(a) {
        const m = engine.move(a);
        ply++;
        let effect = m.captured ? '吃子' : '移动';
        if (engine.isCheck()) effect = '将军';
        log.record(
            sides[Number(m.color === 'b')] + ' · ' + (east ? m.zh : m.san),
            a.target,
            effect,
            a.source
        );
    }

    function priority(a) {
        const x = a.target % cols,
            y = Math.floor(a.target / cols);
        return (
            (values[a.capture] || 0) * 6 +
            (values[a.promotion] || 0) * 5 +
            (cols / 2 - Math.abs(x - (cols - 1) / 2)) * 0.18 +
            (rows / 2 - Math.abs(y - (rows - 1) / 2)) * 0.13 +
            (a.piece === 'k' ? -1 : 0) +
            Math.random() * 0.7
        );
    }

    function choose(options, level = 'medium') {
        if (level === 'hard') return searchChess(engine, options, values, east);
        if (level === 'easy')
            return options.reduce(
                (best, a) => {
                    const score = priority(a) + Math.random() * 4;
                    return score > best.score ? { score, action: a } : best;
                },
                { score: -Infinity }
            ).action;
        const ranked = options
            .map((a) => ({ a, v: priority(a) }))
            .sort((a, b) => b.v - a.v)
            .slice(0, 8);
        for (const entry of ranked) {
            engine.move(entry.a);
            try {
                if (engine.isCheckmate()) {
                    entry.v += 10000;
                    continue;
                }
                const replies = engine.moves({ verbose: true });
                let danger = 0;
                for (const m of replies)
                    danger = Math.max(
                        danger,
                        (values[m.captured] || 0) * 5 + (values[m.promotion] || 0) * 4
                    );
                entry.v -= danger;
                if (engine.isCheck()) entry.v += 1;
            } finally {
                engine.undo();
            }
        }
        return ranked.sort((a, b) => b.v - a.v)[0]?.a;
    }

    function view() {
        const turn = Number(engine.turn() === 'b');
        let result = '';
        if (engine.isCheckmate() || (east && engine.isStalemate()))
            result = sides[1 - turn] + '胜 · ' + (engine.isCheckmate() ? '将死' : '困毙');
        else if (engine.isDraw()) {
            let reason = '自然限着';
            if (engine.isStalemate()) reason = '无子可动';
            else if (engine.isThreefoldRepetition()) reason = '三次重复';
            else if (engine.isInsufficientMaterial()) reason = '子力不足';
            result = '和棋 · ' + reason;
        }
        return {
            ...log.display(),
            turn,
            result,
            round: 1 + Math.floor(ply / 2),
            cols,
            rows,
            board: engine
                .board()
                .flat()
                .map((p) => {
                    if (!p) return null;
                    return {
                        label: east ? eastern[p.color][p.type] : western[p.type],
                        type: p.type,
                        side: Number(p.color === 'b')
                    };
                }),
            status: result || sides[turn] + '行棋' + (engine.isCheck() ? ' · 将军' : ''),
            info: '你执' + sides[0],
            detail: '已走 ' + ply + ' 手'
        };
    }
    return { actions, view, play, choose };
}
