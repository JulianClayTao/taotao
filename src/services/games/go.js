import { goPuzzles } from '../../config/goPuzzles.js';
import { dailyOpenings } from '../../config/arcadeTrials.js';
import { journal, bestAction } from '../../utils/games/session.js';
import { legendBoards } from '../../config/arcadeLegends.js';
import { readBoard, goPriority, captureRisk, racePriority } from '../../utils/games/goReading.js';
import {
    group,
    neighbors,
    placement,
    scoreArea,
    signature,
    starPoints
} from '../../utils/games/liberties.js';
import {
    libertyMap,
    closedPoints,
    planLiberties,
    libertyPreview
} from '../../utils/games/libertyPlay.js';
import { eyeProblem } from '../../utils/games/lifeAndDeath.js';
import { squareName, placeDiagram, transformPoint } from '../../utils/games/boardCoordinates.js';

const color = (side) => (side ? '白' : '黑');

export function createGame(setup = {}) {
    const { variant = 'standard', challenge = 0 } = setup;
    const puzzle = variant === 'challenge' ? goPuzzles[challenge] : null;
    const problem = puzzle ? eyeProblem(puzzle) : null;
    const width = problem ? 9 : (setup.size ?? 9);
    const stars = starPoints(width, width === 9 ? 5 : 9);
    const liberty = variant === 'liberty';
    let plan = null;
    let sealed = [];
    const race = variant === 'race';
    const goal = setup.goal ?? 3;
    let handicap = 0;
    if (variant === 'odds') handicap = setup.handicap ?? 2;
    if (race) handicap = setup.handicap ?? 0;
    const komi = handicap ? 0.5 : 7.5;
    const player = problem?.player ?? Number(setup.side === 1);
    const log = journal();
    const dead = new Set(),
        taken = [0, 0];
    let board = problem?.board ?? Array(width * width).fill(null);
    let turn = problem?.player ?? Number(!!handicap);
    let result = '',
        outcome = '',
        ply = 0,
        passes = 0,
        scoring = false,
        analysis,
        captured = [];
    const coordinate = (t) => squareName('go', t, width);
    let edition = width + ' 路 · 分先';
    if (handicap) {
        for (const point of starPoints(width, handicap)) {
            board[transformPoint(point, width, setup.symmetry)] = 0;
        }
        edition = width + ' 路 · 让 ' + handicap + ' 子';
        log.record('黑方置 ' + handicap + ' 子，白先行', null, '布阵');
    }
    if (race) {
        edition = width + ' 路 · 先提 ' + goal + ' 子';
        const diagram = dailyOpenings.go[setup.dailyOpening];
        if (diagram) placeDiagram(board, 'go', diagram, setup.symmetry);
    }
    if (liberty) {
        edition = width + ' 路 · 禁提争气';
        const diagram = legendBoards.go[setup.opening];
        if (diagram) {
            placeDiagram(board, 'go', diagram);
            turn = player;
        }
    }
    if (puzzle) edition = '死活 ' + (challenge + 1) + ' · ' + puzzle.name;
    let room = liberty ? libertyMap(board) : null;
    const seen = new Set([signature(board)]);

    function reading() {
        analysis ??= readBoard(board, turn, seen);
        return analysis;
    }

    function actions() {
        if (result) return [];
        if (liberty)
            return room.legal[turn].map((target) => ({
                target,
                kind: 'stone',
                label: coordinate(target)
            }));
        if (scoring) {
            const list = [];
            // 旧棋谱按棋块遍历顺序保存选项序号，数子时仍用同一顺序。
            const inspected = new Set();
            for (const [i, stone] of board.entries()) {
                if (stone === null || inspected.has(i)) continue;
                const verb = dead.has(i) ? '恢复 ' : '标死 ';
                for (const target of group(board, i).cells) {
                    inspected.add(target);
                    list.push({ kind: 'mark', target, label: verb + coordinate(target) });
                }
            }
            return [
                ...list,
                { kind: 'accept', label: '同意数子' },
                { kind: 'resume', label: '恢复行棋' }
            ];
        }
        const points = problem
            ? problem.choices(board, turn, seen).map((a) => a.target)
            : [...reading().moves.keys()];
        const moves = points.map((target) => ({
            target,
            kind: 'stone',
            label: coordinate(target)
        }));
        if (!problem || !moves.length) moves.push({ kind: 'pass', label: '停一手' });
        return moves;
    }

    function provisional() {
        return scoreArea(
            board.map((p, i) => (dead.has(i) ? null : p)),
            komi
        );
    }

    function checkPuzzle(at) {
        outcome = problem.verdict(board, ply);
        if (!outcome && turn === player && !problem.choices(board, turn, seen).length)
            outcome = 'loss';
        if (!outcome) return;
        if (outcome === 'win') {
            result = puzzle.save ? '闯关成功 · 两眼做活' : '闯关成功 · 提净围中棋';
        } else {
            result = '闯关未成 · ' + (puzzle.save ? '未能做出两眼' : '对方守住了棋块');
        }
        const effect = puzzle.save ? '做活' : '提子';
        log.record(result, at, outcome === 'win' ? effect : '收官');
    }

    function checkRace(at) {
        const reached = taken.some((n) => n >= goal);
        if (!reached && passes < 2) return;
        const winner = Number(taken[1] > taken[0]);
        if (taken[0] === taken[1]) {
            result = '双停 · 提子数相同，和棋';
            outcome = 'draw';
        } else {
            result = color(winner) + '方胜 · ' + (reached ? '抢先达标' : '双停领先');
            outcome = winner === player ? 'win' : 'loss';
        }
        log.record(result + ' · 黑 ' + taken[0] + ' 白 ' + taken[1], at, reached ? '抢提' : '收官');
    }

    function play(a) {
        if (result) return;
        captured = [];
        if (liberty) {
            if (a.kind !== 'stone' || !room.legal[turn].includes(a.target)) return;
            board[a.target] = turn;
            plan = null;
            const before = room.legal[1 - turn];
            room = libertyMap(board);
            const free = room.legal[1 - turn].length;
            sealed = closedPoints(before, room.legal[1 - turn], a.target);
            let effect = sealed.length ? '封气' : '落子';
            if (!free) {
                effect = '绝路';
                result = color(turn) + '方胜 · 对手无处落子';
                outcome = player === turn ? 'win' : 'loss';
            }
            log.record(
                color(turn) + ' · ' + a.label + ' · 对方余 ' + free + ' 点',
                a.target,
                effect
            );
            ply++;
            turn = 1 - turn;
            return;
        }
        if (a.kind === 'mark') {
            const clear = dead.has(a.target);
            for (const p of group(board, a.target).cells) {
                if (clear) dead.delete(p);
                else dead.add(p);
            }
            log.record(a.label + ' · 整块棋', a.target, '标记');
            return;
        }
        if (a.kind === 'accept') {
            const [b, w] = provisional().points;
            const winner = Number(w > b);
            result = color(winner) + '胜 ' + Math.abs(b - w) / 2 + ' 子';
            outcome = winner === player ? 'win' : 'loss';
            log.record(result, null, '收官');
            return;
        }
        if (a.kind === 'resume') {
            scoring = false;
            dead.clear();
            passes = 0;
            log.record('恢复行棋');
            return;
        }
        if (a.kind === 'pass') {
            passes++;
            log.record(color(turn) + '方停着');
        } else {
            if (problem && !problem.points.includes(a.target)) return;
            const move = placement(board, a.target, turn);
            if (!move || seen.has(signature(move.next))) return;
            board = move.next;
            captured = move.captured;
            seen.add(signature(board));
            taken[turn] += move.took;
            passes = 0;
            log.record(
                color(turn) + ' · ' + a.label + (move.took ? ' 提 ' + move.took + ' 子' : ''),
                a.target,
                move.took ? '提子' : '落子'
            );
        }
        ply++;
        analysis = null;
        turn = 1 - turn;
        if (problem) return checkPuzzle(a.target);
        if (race) return checkRace(a.target);
        // 双停后由本机玩家确认死活。恢复行棋时保留双停后的行棋权。
        if (passes === 2) {
            scoring = true;
            log.record('双方停着 · 点击整块死棋后数子', null, '数子');
        }
    }

    function choose(options, level = 'medium') {
        if (liberty) {
            plan = planLiberties(board, room, options, turn, level);
            return plan.action;
        }
        if (scoring) return options.find((a) => a.kind === 'accept') ?? options[0];
        if (problem) return problem.choose(board, turn, ply, seen, options);
        if (race) {
            const analysis = reading();
            return bestAction(options, (a) =>
                racePriority(board, turn, a, analysis, seen, taken, goal, level, passes)
            );
        }
        const progress = ply / board.length;
        const { moves, atari } = reading();
        const area = progress > 0.65 || passes ? scoreArea(board, komi).territory : null;
        return bestAction(options, (a) => {
            const risk = level === 'hard' ? captureRisk(board, turn, a, atari, seen) : 0;
            if (a.kind === 'pass') {
                if (progress > 1.45) return 24 - risk;
                if (progress > 1.15) return 6 - risk;
                if (passes || progress > 0.88) return (level === 'easy' ? 2.15 : 1.3) - risk;
                return -0.6 - risk;
            }
            const analysis = moves.get(a.target);
            const score = goPriority(board, a.target, analysis, stars, level, progress < 0.23);
            // 大片未分割的空地不能当作眼；收官只降低己方已围好且没有战斗的落点。
            if (
                area?.[a.target] === turn &&
                !analysis.attack.length &&
                analysis.air.length <= 2 &&
                !atari.has(a.target)
            ) {
                return score - risk - 3;
            }
            return score - risk;
        });
    }

    function standardBlocks() {
        return problem || scoring || result ? [] : reading().blocked;
    }

    function view() {
        const score = scoring ? provisional() : null;
        const points = score?.points;
        let objective = liberty ? '不可提子、停着或自杀 · 无处可下即负' : '';
        if (puzzle) {
            const goal = puzzle.save ? '做出两个真眼' : '提掉被围棋块';
            objective = goal + ' · 剩余 ' + (puzzle.moves - Math.ceil(ply / 2)) + ' 步';
        }
        let bonus = handicap ? '白贴 ¼ 子' : '白贴 3¾ 子';
        if (liberty) bonus = '禁提争气';
        if (race) bonus = handicap ? '黑置 ' + handicap + ' 子' : '吃子竞速';
        return {
            ...log.display(),
            turn: scoring ? 0 : Number(turn !== player),
            activeSide: turn,
            playerSide: player,
            round: ply + 1,
            cols: width,
            rows: width,
            edition,
            objective,
            result,
            outcome,
            captured,
            tally: race
                ? {
                      title: '提子',
                      names: ['黑方', '白方'],
                      scores: [...taken],
                      goal,
                      side: player,
                      unit: '子'
                  }
                : null,
            handicap,
            zone: problem?.zone,
            anchor: problem?.anchor,
            eyes: problem && board[problem.anchor] != null ? problem.eyes(board) : [],
            territory: score?.territory,
            sealed: liberty ? sealed : undefined,
            mobility: room?.legal.map((list) => list.length),
            blocked: liberty ? room.blocked[turn] : standardBlocks(),
            status: result || (scoring ? '终局确认' : color(turn) + '方行棋'),
            info: scoring
                ? '点击棋块标记或恢复死子'
                : '你执' + color(player) + ' · ' + (puzzle ? '局部攻防' : bonus),
            detail: points
                ? '黑 ' + points[0] + ' 点 · 白 ' + points[1] + ' 点（含贴点）'
                : battleDetail(),
            board: board.map((side, i) =>
                side === null ? null : { side, label: color(side), dead: dead.has(i) }
            )
        };
    }

    function battleDetail() {
        if (liberty) return '可落点　黑 ' + room.legal[0].length + '　白 ' + room.legal[1].length;
        return '提子　黑 ' + taken[0] + '　白 ' + taken[1];
    }

    function preview(action) {
        if (liberty) return libertyPreview(board, room, turn, action, plan);
        if (action.kind !== 'stone') return null;
        const move = placement(board, action.target, turn);
        if (!move) return null;
        return { reason: explain(action, move), danger: move.captured };
    }

    function explain(action, examined) {
        if (liberty) return preview(action).reason;
        if (action.kind === 'accept') return '按当前标记数子，确认前可以点击整块棋调整死活。';
        if (action.kind === 'resume') return '取消标记，按双停后的顺序继续行棋。';
        if (action.kind === 'mark') return '点击任意一子就能调整整块棋的死活。';
        if (race && action.kind === 'pass') {
            if (passes && taken[turn] > taken[1 - turn])
                return '提子数领先，停一手即可结束本局获胜。';
            return '双方连续停一手时，以累计提子数决定胜负。';
        }
        if (action.kind === 'pass') return '暂时停着，双方连续停着后进入数子。';
        const move = examined ?? placement(board, action.target, turn);
        if (problem) {
            // 题目只在限定眼区内搜索，给每个候选点独立判断，不把题解套在错误落点上。
            const score = problem.evaluate(move.next, turn, ply, seen);
            if (score < 0) return '对手正确应对时，这里无法在限步内完成目标。试试别的眼位。';
            if (!ply) return puzzle.tip;
            if (problem.verdict(move.next, ply + 1) === 'win')
                return puzzle.save ? '两眼已经分开，棋块做活。' : '收尽最后一口气，提净围中棋。';
        }
        if (race && taken[turn] + move.took >= goal)
            return '这一手可提 ' + move.took + ' 子，直接达到目标获胜。';
        if (race && reading().atari.has(action.target) && move.own.air.size >= 2)
            return (
                '救回被打吃的棋块，连上后有 ' +
                move.own.air.size +
                ' 口气。对方还差 ' +
                (goal - taken[1 - turn]) +
                ' 子。'
            );
        if (race && !move.took && !reading().moves.get(action.target).attack.length) {
            return '向中心展开，保留联络和追击空间。还差 ' + (goal - taken[turn]) + ' 子获胜。';
        }
        const snapback = problem ? 0 : reading().moves.get(action.target).snapback;
        if (snapback)
            return '可提 ' + move.took + ' 子，但对方能立即反提 ' + snapback + ' 子，留意倒扑。';
        if (move.took)
            return '此处可提掉对方 ' + move.took + ' 子，提后有 ' + move.own.air.size + ' 口气。';
        const nearby = neighbors(action.target, width);
        if (nearby.some((i) => board[i] === turn && group(board, i).air.size === 1))
            return '救出被打吃的棋块，落子后有 ' + move.own.air.size + ' 口气。';
        if (nearby.some((i) => move.next[i] === 1 - turn && group(move.next, i).air.size === 1))
            return '打吃对方的棋块，迫使对方应对。';
        if (stars.includes(action.target) && !puzzle)
            return '抢占星位，兼顾角地和向边上发展的空间。';
        return '落子后这块棋有 ' + move.own.air.size + ' 口气。';
    }

    return { view, actions, play, choose, explain, preview };
}
