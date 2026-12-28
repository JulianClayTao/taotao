import {
    gridSize as size,
    directions,
    forbiddenAt,
    stoneThreats
} from '../../utils/games/renju.js';
import { pairOpenings, dailyOpenings } from '../../config/arcadeTrials.js';
import { journal, bestAction } from '../../utils/games/session.js';
import { sixPlan, sixReply, explainSix } from '../../utils/games/sixPlan.js';
import { legendBoards } from '../../config/arcadeLegends.js';
import { gomokuPuzzles } from '../../config/gomokuPuzzles.js';
import {
    pairGoal,
    pairProfile,
    pairReplies,
    choosePairMove
} from '../../utils/games/pairCapture.js';
import { chooseStone } from '../../utils/games/gomokuTactics.js';
import { squareName, placeDiagram } from '../../utils/games/boardCoordinates.js';

const center = 112;
const color = (side) => (side ? '白' : '黑');
const distance = (t) => Math.hypot((t % size) - 7, Math.floor(t / size) - 7);

function coordinate(t) {
    return squareName('gomoku', t, size);
}

function winningLine(board, target, side, goal = 5) {
    let longest = [];
    for (const [dx, dy] of directions) {
        const line = [target];
        for (const sign of [-1, 1]) {
            let x = target % size,
                y = Math.floor(target / size);
            while (true) {
                x += sign * dx;
                y += sign * dy;
                if (x < 0 || x >= size || y < 0 || y >= size || board[y * size + x] !== side) break;
                if (sign === -1) line.unshift(y * size + x);
                else line.push(y * size + x);
            }
        }
        if (line.length === goal) return line;
        if (line.length > longest.length) longest = line;
    }
    return longest;
}

export function createGame(setup = {}) {
    const board = Array(size * size).fill(null);
    const log = journal();
    const { variant = 'free', challenge = 0 } = setup;
    const puzzle = variant === 'challenge' ? gomokuPuzzles[challenge] : null;
    const restricted = variant === 'renju' || (variant === 'swap' && setup.restricted);
    const double = variant === 'six';
    const duo = [];
    let plan = null;
    const movesLeft = () => (ply === 0 ? 1 : 1 + (ply % 2));
    const captureMode = variant === 'pairsCapture';
    const pairs = [0, 0];
    let captured = [];
    const opening = variant === 'swap';
    const opener = Number(setup.side === 1);
    const blocked = new Map();
    let turn = puzzle?.side ?? 0;
    let playerSide = puzzle ? turn : opener;
    let ply = 0,
        result = '',
        outcome = '',
        line = [],
        decided = false;

    const diagram = dailyOpenings.gomoku[setup.dailyOpening] ?? pairOpenings[setup.opening];
    if (double && legendBoards.gomoku[setup.opening]) {
        placeDiagram(board, 'gomoku', legendBoards.gomoku[setup.opening]);
        ply = board.filter((item) => item != null).length;
        turn = opener;
    }
    if (captureMode && diagram) {
        placeDiagram(board, 'gomoku', diagram, setup.symmetry);
        ply = board.filter((item) => item != null).length;
        turn = ply % 2;
    }

    if (puzzle) {
        placeDiagram(board, 'gomoku', puzzle);
    }

    function placing() {
        return opening && ply < 3;
    }

    function deciding() {
        return opening && ply === 3 && !decided;
    }

    function actor() {
        if (placing()) return opener;
        if (deciding()) return 1 - opener;
        return Number(turn !== playerSide);
    }

    function available(i) {
        if (board[i] !== null || blocked.has(i)) return false;
        if (!placing()) return true;
        const radius = Math.max(Math.abs((i % size) - 7), Math.abs(Math.floor(i / size) - 7));
        return radius <= ply;
    }

    function actions() {
        if (result) return [];
        if (deciding())
            return [
                { kind: 'keep', label: '不交换 · 我执白' },
                { kind: 'swap', label: '交换 · 我执黑' }
            ];
        const moves = [];
        for (let i = 0; i < board.length; i++) {
            if (available(i)) moves.push({ target: i, label: coordinate(i) });
        }
        return moves;
    }

    function checkForbidden() {
        blocked.clear();
        if (!restricted || turn === 1 || ply < 8 || result) return;
        let legal = 0;
        for (let t = 0; t < board.length; t++) {
            if (board[t] !== null) continue;
            const reason = forbiddenAt(board, t);
            if (reason) blocked.set(t, reason + '禁手');
            else legal++;
        }
        if (!legal && blocked.size) {
            result = '黑方无合法落点 · 白胜';
            outcome = playerSide === 1 ? 'win' : 'loss';
        }
    }

    function play(a) {
        if (result) return;
        if (deciding()) {
            if (!['swap', 'keep'].includes(a.kind)) return;
            decided = true;
            if (a.kind === 'swap') playerSide = 1 - playerSide;
            const text = a.kind === 'swap' ? '交换黑白' : '保留原色';
            log.record(text + ' · 你执' + color(playerSide) + '，白方继续', center, '换色');
            return;
        }
        const t = a.target;
        if (!available(t)) return;
        if (double) {
            const left = movesLeft();
            if (left === 2 || !ply) duo.length = 0;
            duo.push(t);
            board[t] = turn;
            plan = null;
            ply++;
            const run = winningLine(board, t, turn, 6);
            let effect = left === 2 ? '落子' : '联星';
            if (run.length >= 6) {
                effect = '六连';
                result = color(turn) + '方胜 · 六子连星';
                outcome = turn === playerSide ? 'win' : 'loss';
                line = run;
            } else if (!board.includes(null)) {
                result = '满盘和棋';
                outcome = 'draw';
            } else if (ply === 1) effect = '落子';
            else if (left === 1 && sixReply(board, turn)) effect = '冲六';
            log.record(color(turn) + ' · ' + a.label + ' · 第 ' + duo.length + ' 子', t, effect);
            if (left === 1) turn = 1 - turn;
            return;
        }
        const capture = captureMode ? pairProfile(board, t, turn, pairs) : null;
        const threat = capture?.shape ?? stoneThreats(board, t, turn, restricted);
        if (!threat) return;
        captured = capture?.removed ?? [];
        for (const at of captured) board[at] = null;
        pairs[turn] += captured.length / 2;
        board[t] = turn;
        ply++;
        if (pairs[turn] >= pairGoal) {
            result = color(turn) + '方胜 · 夹满五对';
            outcome = turn === playerSide ? 'win' : 'loss';
            if (threat.win) line = winningLine(board, t, turn);
        } else if (threat.win) {
            line = winningLine(board, t, turn);
            result = color(turn) + '方连珠胜';
            outcome = turn === playerSide ? 'win' : 'loss';
            if (puzzle && outcome === 'win') result = '闯关成功 · ' + result;
        } else if (puzzle && ply >= puzzle.moves * 2 - 1) {
            result = '闯关未成 · 限定步数已用完';
            outcome = 'loss';
        } else if (!board.includes(null)) {
            result = '满盘和棋';
            outcome = 'draw';
        }
        let effect = '落子';
        if (threat.finishes.size === 1) effect = '冲四';
        if (threat.finishes.size >= 2) effect = threat.fours === 1 ? '活四' : '双杀';
        if (threat.win) effect = '五连';
        let text = color(turn) + ' · ' + a.label;
        if (captured.length) {
            effect = captured.length > 2 ? '连夹' : '夹珠';
            if (pairs[turn] >= pairGoal) effect = '夺五';
            text +=
                ' · 夹吃 ' +
                captured.length / 2 +
                ' 对（' +
                captured.map(coordinate).join('、') +
                '）';
        }
        log.record(text, t, effect);
        turn = 1 - turn;
        checkForbidden();
    }

    function choose(options, level = 'medium') {
        if (double) {
            plan = sixPlan(board, options, turn, movesLeft(), level, distance);
            return plan.action;
        }
        if (deciding()) {
            const third = board.findIndex((side, i) => side === 0 && i !== center);
            const white = board.indexOf(1);
            const span = Math.hypot(
                (third % size) - (white % size),
                Math.floor(third / size) - Math.floor(white / size)
            );
            const swap = level === 'easy' ? Math.random() < 0.5 : distance(third) < 2 || span > 2.5;
            return options.find((a) => a.kind === (swap ? 'swap' : 'keep')) ?? options[0];
        }
        if (placing())
            return bestAction(options, (a) => -Math.abs(distance(a.target) - ply) + Math.random());
        if (puzzle && ply === 0) {
            const key = options.find((a) => a.label === puzzle.first);
            if (key) return key;
        }
        if (captureMode) return choosePairMove(board, options, turn, pairs, level, distance);
        if (puzzle) level = 'hard';
        if (level === 'easy') {
            return bestAction(options, (action) => {
                const own = stoneThreats(board, action.target, turn, restricted);
                if (own.win) return 1000000;
                return (
                    own.finishes.size * 55 +
                    own.triples * 9 +
                    own.pairs * 2 +
                    Math.random() * 9 -
                    distance(action.target) * 0.5
                );
            });
        }
        return chooseStone(board, options, turn, restricted, level === 'hard', distance);
    }

    function view() {
        // 只检查上一手穿过的四条线，夹吃后按当前盘面重新计数。
        const journalState = log.display();
        const last = journalState.event;
        let connected = 0;
        if (last && last.effect !== '换色' && board[last.at] != null) {
            connected = winningLine(board, last.at, board[last.at], double ? 6 : 5).length;
        }
        let edition = restricted ? '黑方禁手' : '自由五子棋';
        if (double) edition = '双落连六';
        if (captureMode) edition = '夹珠夺五';
        if (opening) edition = '三手交换' + (restricted ? ' · 禁手' : '');
        if (puzzle) edition = '残局 ' + (challenge + 1) + ' · ' + puzzle.name;
        let objective = '';
        if (puzzle)
            objective =
                puzzle.moves + ' 步内连五 · 剩余 ' + (puzzle.moves - Math.ceil(ply / 2)) + ' 步';
        if (placing())
            objective = ['第一手 · 黑落天元', '第二手 · 白落中央 3×3', '第三手 · 黑落中央 5×5'][
                ply
            ];
        if (deciding()) objective = '决定是否交换颜色，随后白方落子';
        let info = '你执' + color(playerSide) + ' · ' + edition;
        if (opening && !decided) info = opener ? '你负责选色' : '你负责摆子';
        let status = color(turn) + '方落子';
        if (double) {
            status = color(turn) + '方 · ' + (ply ? '还可下 ' + movesLeft() + ' 子' : '首手落一子');
            objective = '横竖斜连成至少六子 · 成线立即获胜';
        }
        if (placing()) status = (opener ? '电脑' : '你') + '摆三手 · ' + color(turn);
        if (deciding()) status = (opener ? '你' : '电脑') + '选色';
        return {
            ...journalState,
            connected,
            turn: actor(),
            activeSide: turn,
            edition,
            objective,
            playerSide,
            captured,
            duo: double ? [...duo] : undefined,
            left: double && !result ? movesLeft() : undefined,
            tally: captureMode
                ? {
                      title: '夹吃',
                      names: ['黑方', '白方'],
                      scores: [...pairs],
                      goal: pairGoal,
                      side: playerSide,
                      unit: '对'
                  }
                : null,
            blocked: Array.from(blocked, ([at, reason]) => ({ at, reason })),
            zone: placing() ? { x: 7 - ply, y: 7 - ply, w: ply * 2 + 1, h: ply * 2 + 1 } : null,
            result,
            outcome,
            round: double ? Math.ceil(ply / 2) + 1 : ply + 1,
            cols: size,
            rows: size,
            line,
            status: result || status,
            info,
            detail: '已落 ' + ply + ' 子',
            board: board.map((side) => (side === null ? null : { side, label: side ? '白' : '黑' }))
        };
    }

    function sixWarning(after, follow) {
        const danger = sixReply(after, 1 - turn);
        if (!danger) return null;
        const risk = danger.map(coordinate).join(' 和 ');
        const start = follow == null ? '这样收手' : '即使再补 ' + coordinate(follow);
        const reason = start + '，对手仍可落 ' + risk + ' 连六。试试提前封堵红圈。';
        return { reason, danger, follow };
    }

    function preview(action) {
        const { target } = action;
        if (target == null) return null;
        if (captureMode) {
            const attack = pairProfile(board, target, turn, pairs);
            return { reason: explain(action, attack), danger: attack.removed };
        }
        if (!double) return null;
        const after = [...board];
        after[target] = turn;
        const line = winningLine(after, target, turn, 6);
        if (line.length >= 6) return { reason: '这一子即可连六，立即获胜。', chain: line };
        if (!ply) {
            const why =
                target === center
                    ? '占天元，向四个方向延伸。'
                    : '黑方首手只落一子，随后白方连下两子。';
            return { reason: why };
        }
        if (!after.includes(null)) return { reason: '填满最后一个空位，和棋。' };
        if (movesLeft() === 1) {
            const warning = sixWarning(after);
            if (warning) return warning;
            const run = line.length;
            let reason = '本手完成，经过此点最长连成 ' + run + ' 子。轮到对方连下两子。';
            if (plan?.action.target === target && plan.reason !== 'build')
                reason = explainSix(plan, coordinate) + '最长连成 ' + run + ' 子。';
            return { reason };
        }
        const replies = actions().filter((a) => a.target !== target);
        const next = sixPlan(after, replies, turn, 1, 'hard', distance);
        const follow = next.action.target;
        if (next.reason === 'danger') {
            after[follow] = turn;
            const warning = sixWarning(after, follow);
            if (warning) return warning;
        }
        let reason = next.reason;
        if (reason === 'build' && plan?.action.target === target && plan.reason === 'block')
            reason = 'block';
        return { reason: explainSix({ reason, next: follow }, coordinate), follow };
    }

    function explain({ target, kind, label }, afterCapture) {
        if (double) {
            if (!ply) return '首回合只落一子。抢占天元，准备同时向四个方向延伸。';
            if (plan?.action.target === target) return explainSix(plan, coordinate);
            return '本手还可落 ' + movesLeft() + ' 子，成六立即获胜。';
        }
        if (kind === 'swap') return '黑子联系紧密，交换后可以利用先手进攻。';
        if (kind === 'keep') return '黑子较分散，保留白方能立即落子抢占交点。';
        if (placing()) return '先按黑、白、黑摆出三手，双方都有可能接手这个局面。';
        if (puzzle && ply === 0 && label === puzzle.first) return puzzle.tip;
        if (captureMode) {
            const attack = afterCapture ?? pairProfile(board, target, turn, pairs);
            if (attack.shape.win) return '落在这里，直接连成五子。';
            if (!attack.win && (attack.shape.finishes.size || pairs[turn] + attack.count >= 3)) {
                const reply = pairReplies(board, target, turn, pairs, attack);
                if (reply.forced) {
                    const ends = [...reply.finishes].map(coordinate).join('、');
                    return '下一手可在 ' + ends + ' 取胜，对方堵点或夹吃都无法全防。';
                }
                if (attack.shape.finishes.size >= 2 && reply.defense != null) {
                    const block = coordinate(reply.defense);
                    return '两端都能成五，留意对手在 ' + block + ' 的反击。';
                }
            }
            if (attack.count) {
                const points = attack.removed.map(coordinate).join('、');
                const left = pairGoal - pairs[turn] - attack.count;
                const finish = left <= 0 ? '本手吃满五对获胜。' : '还差 ' + left + ' 对。';
                return '夹吃 ' + points + '，拿下 ' + attack.count + ' 对，' + finish;
            }
            const defense = pairProfile(board, target, 1 - turn, pairs);
            if (defense.count && !attack.win) {
                if (defense.win) return '抢占夹点，对手差这一手就能吃满五对。';
                return '堵住对方的夹点，保住 ' + defense.removed.map(coordinate).join('、') + '。';
            }
        }
        const mine = stoneThreats(board, target, turn, restricted);
        const rival = stoneThreats(board, target, 1 - turn, restricted);
        if (mine.win) return '落在这里，直接连成五子。';
        if (rival?.win) return '对方下一手可连五，先封住这个点。';
        const points = [...mine.finishes].map(coordinate).join('、');
        if (mine.finishes.size >= 2) return '同时威胁 ' + points + '，对方一手无法全部封住。';
        if (mine.finishes.size && mine.open)
            return '冲四逼对方守 ' + points + '，再从另一条活三进攻。';
        if (mine.finishes.size) return '冲四制造威胁，下一手可在 ' + points + ' 连五。';
        if (rival?.finishes.size >= 2) return '挡住对手的双杀点，避免下一手同时面对两处威胁。';
        if (mine.open >= 2) return '交叉处形成两条活三。';
        if (rival?.finishes.size) return '截断对方的三子，防止形成四。';
        if (mine.open) return '形成活三，保留扩展为活四的机会。';
        if (ply === 0 && target === center) return '先占天元，横、竖和两条斜线都能展开。';
        return '兼顾己方连线与封堵，争取更多延伸方向。';
    }

    return { view, actions, play, choose, explain, preview };
}
