import { journal, bestAction } from '../../utils/games/session.js';
import {
    fits,
    ranks,
    battle,
    deploy,
    armyMoves,
    armyNames,
    formations
} from '../../utils/games/armyRules.js';
import { armyLayout } from '../../utils/games/armyLayout.js';
import { scoreRails, railMoveScore, railOccupation } from '../../utils/games/railControl.js';
import { squareName } from '../../utils/games/boardCoordinates.js';

export function arrangedGame(random, setup) {
    const raid = setup.variant === 'raid';
    const front = setup.variant === 'front';
    const four = front || setup.variant === 'four';
    const open = setup.variant === 'open' || ((four || raid) && setup.open);
    const layout = armyLayout(four);
    const { cols, rows, homes, bases, camps } = layout;
    const board = Array(cols * rows).fill(null);
    const alive = homes.map(() => true);
    const recent = homes.map(() => []);
    const log = journal();
    let mode = four ? '四国 · ' : '双人';
    if (raid) mode = '深入敌后 · ';
    const edition = (front ? '枢纽 · ' : mode) + (open ? '明棋' : '暗棋');
    const sites = front ? layout.hubs.filter((_, i) => i % 2 === 0) : [];
    // 记录到访过的敌营，离营后仍然计分，同一行营不会重复计入。
    const incursions = [new Set(), new Set()];
    const lanes = raid
        ? [...homes].reverse().map((home) => home.filter((at) => camps.has(at)))
        : [];
    const goal = raid ? 3 : (setup.points ?? 12);
    function objectives(side) {
        return lanes[side].filter((at) => !incursions[side].has(at));
    }
    let scores = [0, 0],
        cycles = 0;
    const limit = four ? 160 : 80;
    let turn = 0,
        ply = 0,
        quiet = 0,
        preparing = true,
        style = 0;
    let result = '',
        outcome = '',
        available = null;

    for (const side of homes.keys()) {
        deploy(board, layout, side, side === 0 ? style : Math.floor(random() * 3), random);
    }

    function visible(piece, seat) {
        if (!piece) return false;
        if (preparing && piece.side !== 0) return false;
        return open || piece.shown || seat % 2 === piece.side % 2;
    }

    function coordinate(at) {
        return squareName('junqi', at, cols, rows);
    }

    function arrangements() {
        const options = [{ kind: 'ready', label: '完成布阵 · 出战' }];
        for (const [i, name] of formations.entries()) {
            options.push({ kind: 'preset', style: i, label: '重排 · ' + name });
        }
        for (const [i, source] of homes[0].entries()) {
            const unit = board[source];
            if (!unit) continue;
            for (const [j, target] of homes[0].entries()) {
                const other = board[target];
                if (!other || unit.rank === other.rank) continue;
                if (!fits(unit.rank, j) || !fits(other.rank, i)) continue;
                options.push({
                    kind: 'place',
                    source,
                    target,
                    label: '互换 ' + ranks[unit.rank] + ' / ' + ranks[other.rank]
                });
            }
        }
        return options;
    }

    function movements() {
        const moves = [];
        for (const [source, piece] of board.entries()) {
            if (piece?.side !== turn) continue;
            const unit = visible(piece, 0) ? ranks[piece.rank] : '暗子';
            const paths = new Map();
            for (const target of armyMoves(layout, board, source, paths)) {
                const route = paths.get(target);
                moves.push({
                    kind: 'move',
                    route: route?.length > 2 ? route : undefined,
                    source,
                    target,
                    label: unit + ' ' + coordinate(source) + ' → ' + coordinate(target)
                });
            }
        }
        return moves;
    }

    function actions() {
        if (result) return [];
        available ??= preparing ? arrangements() : movements();
        return available;
    }

    function arrange(action) {
        if (action.kind === 'ready') {
            preparing = false;
            log.record('布阵完成 · 红军先行', null, '布阵');
        } else if (action.kind === 'preset') {
            style = action.style;
            deploy(board, layout, 0, style, random);
            log.record('已采用' + formations[style] + '阵型', null, '布阵');
        } else {
            const { source, target } = action;
            [board[source], board[target]] = [board[target], board[source]];
            style = -1;
            log.record(action.label, target, '布阵', source);
        }
    }

    function eliminate(side, reason, at, source = null) {
        alive[side] = false;
        for (const [i, p] of board.entries()) if (p?.side === side) board[i] = null;
        log.record(
            armyNames[side] + reason + '，退出战场',
            at,
            at == null ? '退场' : '夺旗',
            source
        );
        if (alive.some((active, i) => active && i % 2 === side % 2)) return;
        outcome = side % 2 === 0 ? 'loss' : 'win';
        let winner = armyNames[1 - (side % 2)];
        if (four) winner = side % 2 === 0 ? '蓝绿联盟' : '红金联盟';
        result = winner + '胜 · ' + reason;
    }

    function exposeFlag(side) {
        const at = board.findIndex((p) => p?.side === side && p.rank === 0);
        if (at < 0) return;
        board[at].shown = true;
        log.record(armyNames[side] + '司令阵亡，亮出军旗', at, '司令阵亡');
    }

    function settleRound() {
        cycles++;
        const gains = railOccupation(board, sites);
        if (!gains[0] && !gains[1]) return;
        const settled = scoreRails(scores, gains, goal);
        scores = settled.scores;
        if (settled.winner !== null) {
            outcome = settled.winner === 0 ? 'win' : 'loss';
            result = (settled.winner ? '蓝绿' : '红金') + '联盟胜 · 控站达标';
        }
        const event = log.display().event;
        log.record(
            '第 ' +
                cycles +
                ' 轮 · 红金 +' +
                gains[0] +
                ' / 蓝绿 +' +
                gains[1] +
                ' · 累计 ' +
                scores.join(' ∶ '),
            event.at,
            result ? '制霸' : '控站',
            event.from
        );
    }

    function advance() {
        while (!result) {
            turn = (turn + 1) % alive.length;
            // 即使红军已退场，也只在绿军一侧越过轮次边界时结算一次。
            if (front && turn === 0) {
                settleRound();
                if (result) break;
            }
            if (!alive[turn]) continue;
            available = movements();
            if (available.length) break;
            eliminate(turn, '无子可动', null);
        }
        if (!result && quiet >= limit) {
            outcome = 'draw';
            result = '和局 · 连续 ' + limit + ' 手无交锋' + (raid ? '或送信' : '');
        }
    }

    function play(action) {
        if (!actions().includes(action)) return;
        available = null;
        if (preparing) return arrange(action);
        const { source, target } = action;
        const unit = board[source],
            defender = board[target];
        recent[turn].push(target);
        if (recent[turn].length > 12) recent[turn].shift();
        ply++;
        quiet++;
        board[source] = null;
        unit.moved = true;
        if (!defender) {
            board[target] = unit;
            if (
                raid &&
                !unit.delivered &&
                lanes[turn].includes(target) &&
                !incursions[turn].has(target)
            ) {
                unit.delivered = true;
                incursions[turn].add(target);
                scores[turn]++;
                quiet = 0;
                const won = scores[turn] >= goal;
                log.record(
                    armyNames[turn] +
                        ' 进入 ' +
                        coordinate(target) +
                        ' · 第 ' +
                        scores[turn] +
                        ' 营',
                    target,
                    won ? '破围' : '潜入',
                    source
                );
                if (won) {
                    result = armyNames[turn] + '胜 · 突破三营';
                    outcome = turn === 0 ? 'win' : 'loss';
                    return;
                }
                return advance();
            }
            const movement = camps.has(target) ? '驻营' : '调动';
            log.record(
                armyNames[turn] + ' · ' + action.label,
                target,
                sites.includes(target) ? '占站' : movement,
                source
            );
        } else {
            quiet = 0;
            const fight = battle(unit.rank, defender.rank);
            unit.shown = defender.shown = true;
            if (fight > 0) board[target] = unit;
            else if (fight === 0) board[target] = null;
            const text =
                armyNames[turn] +
                ranks[unit.rank] +
                ' 对 ' +
                armyNames[defender.side] +
                ranks[defender.rank];
            log.record(
                text + ' · ' + ['失利', '同归于尽', '攻克'][fight + 1],
                target,
                '交锋',
                fight > 0 ? source : null
            );
            if (fight <= 0 && unit.rank === 10) exposeFlag(turn);
            if (fight >= 0 && defender.rank === 10) exposeFlag(defender.side);
            if (defender.rank === 0) eliminate(defender.side, '军旗失守', target, source);
        }
        advance();
    }

    function distance(a, b) {
        return (
            Math.abs((a % cols) - (b % cols)) +
            Math.abs(Math.floor(a / cols) - Math.floor(b / cols))
        );
    }

    function counterplay(known, enemies, flags, source, target) {
        const next = [...known];
        const unit = next[source];
        const defender = next[target];
        next[source] = null;
        const trades = defender && !defender.unknown && battle(unit.rank, defender.rank) === 0;
        next[target] = trades ? null : unit;
        let risk = 0;
        for (const { i, rank } of enemies) {
            if (i === target) continue;
            const replies = armyMoves(layout, next, i);
            // 腾开铁路也可能把自己的旗或盟军旗直接让给敌军。
            if (flags.some((at) => replies.includes(at))) return raid ? -160 : -65;
            if (
                raid &&
                scores[1 - turn] === goal - 1 &&
                !next[i].delivered &&
                objectives(1 - turn).some((at) => replies.includes(at))
            )
                return -160;
            if (!replies.includes(target) || trades) continue;
            if (rank === null) risk = Math.max(risk, unit.rank * 0.27);
            else if (battle(rank, unit.rank) >= 0) risk = Math.max(risk, unit.rank * 0.86);
        }
        if (trades) return 0;
        let pressure = 0;
        for (const at of armyMoves(layout, next, target)) {
            const foe = next[at];
            if (!foe || foe.unknown) continue;
            if (foe.rank === 0) return 32 - risk;
            if (battle(unit.rank, foe.rank) > 0) pressure = Math.max(pressure, 1 + foe.rank * 0.29);
        }
        return pressure - risk;
    }

    // 行营只接公路。按已知军衔和位置推断邻接威胁，不为暗子假设胜负或暴露军衔。
    function pressuredCamps(action) {
        const enemy = 1 - turn;
        return objectives(enemy).filter((at) => {
            if (action) {
                if (action.target === at) return false;
                if (board[at] && action.source !== at) return false;
            }
            for (const i of layout.roads.get(at)) {
                const rival = board[i];
                if (rival?.side !== enemy || rival.delivered || bases.has(i)) continue;
                if (!visible(rival, turn)) return true;
                if (rival.rank < 2) continue;
                if (action?.target === i && battle(board[action.source].rank, rival.rank) >= 0)
                    continue;
                return true;
            }
            return false;
        });
    }

    function choose(options, level = 'medium') {
        if (preparing) return options.find((a) => a.kind === 'ready') ?? options[0];
        // 暗棋只依据已公开的军衔、阵地和移动痕迹估计风险。未知敌子不读取真实军衔。
        const enemies = [],
            goals = [],
            flags = [];
        for (const [i, p] of board.entries()) {
            if (!p) continue;
            if (p.side % 2 === turn % 2) {
                if (p.rank === 0) flags.push(i);
                continue;
            }
            const rank = visible(p, turn) ? p.rank : null;
            enemies.push({ i, rank });
            if (rank === 0 || (rank === null && bases.has(i))) goals.push(i);
        }
        // 未明军衔只按普通可移动棋子估算线路，不使用真实等级、工兵转弯权或地雷信息。
        const known =
            level === 'hard'
                ? board.map((p) => {
                      if (!p || visible(p, turn)) return p;
                      return { side: p.side, rank: 3, unknown: true, delivered: p.delivered };
                  })
                : null;
        const raids = raid ? objectives(turn) : [];
        const fortify = new Set(raid ? pressuredCamps() : []);
        return bestAction(options, ({ source, target }) => {
            const unit = board[source],
                defender = board[target];
            const rank = unit.rank;
            let value = 0;
            if (defender) {
                if (visible(defender, turn)) {
                    const power = defender.rank;
                    if (!power) return 200;
                    const win = battle(rank, power);
                    if (win < 0) return -22;
                    if (!win) value = 5 + power - rank;
                    if (win > 0) value = 10 + power;
                    if (power === 1 && rank === 2) value += 9;
                } else {
                    const mine =
                        !defender.moved && homes[defender.side].slice(0, 10).includes(target);
                    value = 3 + Math.abs(6 - rank) * 0.5;
                    if (mine) {
                        // 工兵可排雷，炸弹可兑子，其余棋子优先绕开疑似雷区。
                        value = -2;
                        if (rank === 2) value = 14;
                        if (rank === 11) value = 7;
                    }
                    if (bases.has(target)) value += 30;
                }
                if (flags.some((flag) => distance(target, flag) <= 2)) value += 12;
            } else if (bases.has(target)) return -40;
            if (raid) {
                if (!unit.delivered && raids.includes(target)) {
                    if (scores[turn] === goal - 1) return 250;
                    value += 30;
                }
                if (fortify.has(target)) value += scores[1 - turn] === goal - 1 ? 45 : 8;
                if (fortify.has(source)) value -= scores[1 - turn] === goal - 1 ? 30 : 2;
                const free = raids.filter((t) => !board[t]);
                if (free.length && !unit.delivered) {
                    const reach = (at) => Math.min(...free.map((t) => distance(at, t)));
                    value += Math.sign(reach(source) - reach(target)) * 5;
                    if (free.some((t) => layout.roads.get(t).has(target))) value += 6;
                }
            }
            if (front) value += railMoveScore(board, sites, source, target, scores, goal, distance);
            if (level === 'easy') return value + Math.random() * 8;
            const approach = goals.map((i) => distance(target, i));
            const nearest = Math.min(...approach);
            const from = Math.min(...goals.map((i) => distance(source, i)));
            if (goals.length) value += Math.sign(from - nearest) * 2.3 + 6 / (1 + nearest);
            if (camps.has(target)) value += 1.3;
            if (layout.hubs.includes(target)) value += 0.8;
            if (known) {
                value += counterplay(known, enemies, flags, source, target);
                if (rank === 2 && nearest <= 4) value += 1.6;
            }
            const repeats = recent[turn].filter((at) => at === target).length;
            return value - repeats * 4 + Math.random() * 1.6;
        });
    }

    function preview(action) {
        if (!raid || preparing) return null;
        const reason = explain(action);
        const { source, target } = action;
        const delivers = objectives(turn).includes(target) && !board[source].delivered;
        if (delivers && scores[turn] === goal - 1) return { reason };
        if (visible(board[target], turn) && board[target].rank === 0) return { reason };
        const danger = pressuredCamps(action);
        if (!danger.length) return { reason };
        const warning = scores[1 - turn] === goal - 1 ? '再失一营即败，' : '';
        return {
            reason: reason + warning + '敌军可能进入 ' + danger.map(coordinate).join('、') + '。',
            danger
        };
    }

    function explain(action) {
        if (action.kind === 'ready')
            return '军旗、地雷与炸弹位置合法。可直接出战，也可先交换己方棋子。';
        if (action.kind === 'place') return '这两枚棋子可以合法互换，交换不会开始对局。';
        if (action.kind === 'preset') return '按所选阵型重新布置己方棋子。';
        const defender = board[action.target],
            unit = board[action.source];
        if (raid && objectives(turn).includes(action.target)) {
            if (unit.delivered) return '这支部队已送过信，仍可驻营，但不能再次得分。';
            if (scores[turn] === 2) return '第三座敌营，入营即胜。';
            return '从这里潜入敌营，还差 ' + (2 - scores[turn]) + ' 营。离开后仍保留进度。';
        }
        if (raid && objectives(1 - turn).includes(action.target)) {
            return '守住自家行营，对方不能直接攻击驻营部队，也无法进入这里得分。';
        }
        if (sites.includes(action.target)) {
            if (defender)
                return '进攻敌军把守的枢纽，夺下可同时阻止对方得分。暗子军衔需交锋后确认。';
            return '抢占中央铁路据点。每轮结束时仍由红金联盟控制，即得 1 分。';
        }
        if (defender) {
            if (!visible(defender, 0)) {
                if (bases.has(action.target)) return '大本营可能藏有军旗。攻入后不能再离开。';
                return '试探这枚暗子，交锋后双方军衔公开。';
            }
            if (defender.rank === 0) return '占领军旗，消灭这一方的全部兵力。';
            if (unit.rank === 2 && defender.rank === 1) return '工兵可以安全排雷，打开进攻路线。';
            return [
                '此处会失去己方棋子。',
                '双方同归于尽，注意换子价值。',
                '可以击败对方的' + ranks[defender.rank] + '。'
            ][battle(unit.rank, defender.rank) + 1];
        }
        if (camps.has(action.target)) return '进驻行营可免受直接攻击，下一步再出击。';
        if (bases.has(action.target)) return '进入大本营后不能再移动。';
        if (action.route) {
            const via = action.route.slice(1, -1).map(coordinate);
            if (via.length > 3) via.splice(1, via.length - 2, '…');
            return (
                (unit.rank === 2 ? '工兵' : '部队') +
                '沿铁路经 ' +
                via.join('、') +
                ' 到达 ' +
                coordinate(action.target) +
                '。'
            );
        }
        if (unit.rank === 2) return '工兵可以沿连续铁路转弯，向敌方后排渗透。';
        return '沿开放路线调兵，争取攻入敌军大本营。';
    }

    function view() {
        const allies = four ? '红金同盟 · 蓝绿同盟' : '你执红军';
        const status = preparing
            ? '布阵 · ' + (formations[style] ?? '自定义')
            : armyNames[turn] + '行动';
        const survivors = alive.map((on, i) => (on ? armyNames[i][0] : null)).filter(Boolean);
        const tally =
            front || raid
                ? {
                      title: raid ? '入营' : '控站',
                      scores: [...scores],
                      names: raid ? ['红军', '蓝军'] : ['红金', '蓝绿'],
                      goal,
                      unit: raid ? '营' : '分',
                      side: 0
                  }
                : null;
        let objective = preparing ? '点两枚己方棋子互换，完成后出战' : '';
        if (raid && !preparing)
            objective = '未到敌营 · ' + objectives(0).map(coordinate).join('、');
        if (front && !preparing) {
            const occupied = railOccupation(board, sites);
            objective =
                '第 ' +
                (cycles + Number(!result)) +
                ' 轮 · 红金占 ' +
                occupied[0] +
                ' 站 / 蓝绿占 ' +
                occupied[1] +
                ' 站';
        }
        return {
            ...log.display(),
            tally,
            sites,
            landmarks: raid ? objectives(0) : undefined,
            couriers: raid ? board.flatMap((p, i) => (p?.delivered ? [i] : [])) : undefined,
            incursions: raid ? incursions.map((points) => [...points]) : undefined,
            edition,
            cols,
            rows,
            turn,
            result,
            outcome,
            preparing,
            four,
            rotated: !four,
            activeSide: turn,
            round: ply + 1,
            status: result || status,
            objective,
            info: allies,
            detail: preparing
                ? '军旗入营 · 后两排埋雷 · 前线禁炸弹'
                : '在场 ' +
                  survivors.join(' / ') +
                  (raid ? ' · 未交锋或送信 ' : ' · 未交锋 ') +
                  quiet +
                  '/' +
                  limit,
            board: board.map((p) => {
                if (!p) return null;
                if (!visible(p, 0))
                    return { label: '?', side: p.side, army: true, hidden: true, moved: p.moved };
                return { side: p.side, label: ranks[p.rank], shown: p.shown && !open };
            })
        };
    }

    return { view, actions, play, choose, explain, preview };
}
