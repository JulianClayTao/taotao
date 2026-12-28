import { chooseCovered } from './coveredStrategy.js';
import { journal, shuffled } from '../../utils/games/session.js';
import { eastern, concealedTypes } from '../../config/xiangqiPieces.js';
import {
    checkedAt,
    coveredBoard,
    coveredMoves,
    xiangqiPiece
} from '../../utils/games/coveredMoves.js';
import { squareName } from '../../utils/games/boardCoordinates.js';

const names = ['红方', '黑方'];
const coord = (index) => squareName('xiangqi', index, 9, 10);

export function createCoveredChess(random, setup = {}) {
    const playerSide = Number(setup.side === 1);
    const board = coveredBoard();
    const hidden = Array(90).fill(null);
    const log = journal();
    const unveiled = [[], []];
    const spoils = [[], []];
    const positions = new Map();
    const orient = (i) => (playerSide ? 89 - i : i);
    for (const side of [0, 1]) {
        const secrets = shuffled(concealedTypes, random);
        for (const [i, piece] of board.entries()) {
            if (piece?.side === side && piece.hidden) hidden[i] = secrets.pop();
        }
    }
    let activeSide = 0,
        ply = 0,
        quiet = 0,
        result = '',
        outcome = '',
        moves,
        checked = -1,
        reveal = null;

    function sync() {
        const side = activeSide;
        const key =
            side +
            ':' +
            board
                .map((p) => {
                    if (!p) return '.';
                    const token = p.hidden ? 'x' : p.type;
                    return p.side ? token.toUpperCase() : token;
                })
                .join('');
        const times = (positions.get(key) || 0) + 1;
        positions.set(key, times);
        checked = checkedAt(board, side);
        moves = coveredMoves(board, side).map(({ source: from, target: to }) => {
            const p = board[from];
            const verb = board[to] ? ' 吃 ' : ' 到 ';
            const label = (p.hidden ? '借' : '') + p.label + ' ' + coord(from) + verb + coord(to);
            return { from, to, source: orient(from), target: orient(to), label };
        });
        if (!moves.length) {
            result = names[1 - side] + '胜 · ' + (checked < 0 ? '困毙' : '将死');
            outcome = side === playerSide ? 'loss' : 'win';
        } else if (times >= 3 || quiet >= 120) {
            outcome = 'draw';
            result = '和棋 · ' + (times >= 3 ? '三次重复' : '连续 120 手无吃子和揭子');
            moves = [];
        }
    }

    function play(action) {
        const move = moves.find((m) => m.source === action.source && m.target === action.target);
        if (!move || result) return;
        const { from, to } = move;
        const side = activeSide;
        const piece = board[from];
        const victim = board[to];
        let text = names[side] + ' · ' + move.label;
        let effect = victim ? '吃子' : '移动';
        reveal = null;
        if (victim?.hidden) {
            // 暗子被吃后只有吃子方可以查看；回放沿用玩家视角。
            spoils[side].push(hidden[to]);
            text +=
                side === playerSide
                    ? ' · 暗获' + eastern[victim.side ? 'b' : 'w'][hidden[to]]
                    : ' · 收走暗子';
            effect = '暗获';
        } else if (victim) text += ' · ' + victim.label;
        if (piece.hidden) {
            const type = hidden[from];
            board[to] = xiangqiPiece(side, type);
            unveiled[side].push(type);
            text += ' · 揭出' + board[to].label;
            reveal = { at: move.target, from: piece.label, label: board[to].label, side };
            effect = '揭棋';
        } else board[to] = piece;
        hidden[from] = null;
        hidden[to] = null;
        board[from] = null;
        ply++;
        quiet = victim || piece.hidden ? 0 : quiet + 1;
        activeSide = 1 - side;
        sync();
        if (checked >= 0) {
            effect = result && outcome !== 'draw' ? '将死' : '将军';
            text += ' · ' + effect;
        }
        log.record(text, move.target, effect, move.source);
    }

    // 只排除已揭开的棋子和自己吃到的暗子。对手吃走的暗子仍留在可能集合中。
    function unseen(viewer) {
        return unveiled.map((shown, side) => {
            const pool = [...concealedTypes];
            const known = side === viewer ? shown : shown.concat(spoils[viewer]);
            for (const type of known) pool.splice(pool.indexOf(type), 1);
            return pool;
        });
    }

    function choose(options, level = 'medium') {
        return chooseCovered(board, options, activeSide, unseen(activeSide), level);
    }

    function explain({ from, to }) {
        const p = board[from],
            victim = board[to];
        const action = p.hidden ? '借' + p.label + '的走法，落定后才揭明。' : '';
        if (victim?.hidden) return action + '吃掉对方暗子，只有你能看到收获。';
        if (victim) return action + '吃掉对方的' + victim.label + '，留意回吃。';
        if (checked >= 0) return action + '这一步能解除将军，避免将帅照面。';
        if (p.hidden) {
            const pool = unseen(activeSide)[activeSide];
            const heavy = pool.filter((type) => type === 'r' || type === 'c').length;
            return action + '己方未见 ' + pool.length + ' 枚，其中车炮共 ' + heavy + ' 枚。';
        }
        const next = [...board];
        next[to] = p;
        next[from] = null;
        if (checkedAt(next, 1 - activeSide) >= 0) return '将军，逼对方优先应将。';
        return '用明子控线，给后续揭子留出空间。';
    }

    function view() {
        const pieces = board.map((p) => (p ? { ...p } : null));
        if (playerSide) pieces.reverse();
        const counts = names.map(
            (_, side) => board.filter((p) => p?.hidden && p.side === side).length
        );
        const remaining = unseen(playerSide).map((pool, side) => {
            const quantities = {};
            for (const type of pool) {
                const label = eastern[side ? 'b' : 'w'][type];
                quantities[label] = (quantities[label] ?? 0) + 1;
            }
            return quantities;
        });
        const prizes = spoils[playerSide].map((type) => eastern[playerSide ? 'w' : 'b'][type]);
        return {
            ...log.display(),
            board: pieces,
            cols: 9,
            rows: 10,
            turn: Number(activeSide !== playerSide),
            activeSide,
            playerSide,
            flipped: !!playerSide,
            checked: checked < 0 ? -1 : orient(checked),
            reveal,
            prizes,
            remaining,
            result,
            outcome,
            round: Math.floor(ply / 2) + 1,
            edition: '暗子揭棋',
            tally: { title: '暗子', names, scores: counts, goal: 15, side: playerSide, unit: '枚' },
            status: result || names[activeSide] + '行棋' + (checked < 0 ? '' : ' · 将军'),
            info: '你执' + names[playerSide] + ' · 深色子借位',
            detail:
                '你暗获 ' +
                (prizes.join('、') || '暂无') +
                ' · 对方暗获 ' +
                spoils[1 - playerSide].length +
                ' 枚'
        };
    }
    sync();
    return { view, actions: () => moves, play, choose, explain };
}
