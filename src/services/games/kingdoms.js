import { runTurns } from './kingdoms/turns.js';
import { handKey, cardLabel, KingdomTable } from './kingdoms/KingdomTable.js';
import { generals } from '../../config/kingdomsArmy.js';
import { skillRules } from '../../config/kingdomsDeck.js';
import { bestAction } from '../../utils/games/session.js';

export function createGame(hero, mode = 'army') {
    const table = new KingdomTable(hero, mode);
    const turns = runTurns(table);
    let step = turns.next();

    function actions() {
        return step.value?.actions ?? [];
    }

    function play(action) {
        if (!actions().includes(action)) return;
        table.cues = [];
        step = turns.next(action);
    }

    function choose(options, level = 'medium') {
        return bestAction(options, (a) => {
            let score = a.score ?? 1;
            if (level === 'easy') return score * 0.3 + Math.random() * 3;
            if (level === 'hard' && a.target != null && a.cost && a.target !== step.value.actor) {
                const target = table.seats[a.target];
                if (['杀', '火杀', '雷杀', '决斗', '火攻'].includes(a.name)) {
                    if (target.hp <= 2) score += 1;
                    if (target.linked && ['火攻', '火杀', '雷杀'].includes(a.name))
                        score += table
                            .order()
                            .filter((j) => table.seats[j].linked)
                            .reduce((sum, j) => sum - table.attitude(step.value.actor, j), 0);
                    if (target.equip.防具?.name === '藤甲' && a.name === '杀') score -= 4;
                }
            }
            return score + Math.random() * (level === 'hard' ? 0.2 : 1);
        });
    }

    function view() {
        const actor = step.value?.actor ?? table.turn;
        const own = table.seats[0];
        return {
            ...table.log.display(),
            mode,
            phase: step.value?.phase,
            edition: mode === 'classic' ? '经典 · 五人身份局' : '军争 · 五人身份局',
            turn: actor,
            round: table.round,
            result: table.result,
            cols: 5,
            rows: 1,
            cues: [...table.cues],
            rescue:
                table.dying === null
                    ? null
                    : {
                          victim: table.dying,
                          responder: actor,
                          needed: 1 - table.seats[table.dying].hp
                      },
            status:
                table.result ||
                (table.dying !== null
                    ? table.title(table.dying) + ' 濒死，求桃'
                    : table.title(actor) + ' · ' + step.value.phase),
            info: '你的身份：' + own.role + '　武将：' + own.name + ' · ' + own.skills.join('／'),
            skillText: own.skills.map((s) => s + ' · ' + skillRules[s]).join('　'),
            hand: own.hand.map((c) => ({ ...c, source: handKey(c) })),
            detail: '手牌 ' + own.hand.map(cardLabel).join('　'),
            revealed: table.revealed.map(cardLabel),
            board: table.seats.map((s, i) => {
                const index = generals.findIndex((row) => row[0] === s.name);
                const visible = table.result || i === 0 || s.role === '主公' || !s.alive;
                return {
                    label: s.name,
                    portrait: index,
                    faction: s.faction,
                    side: i === 0 ? 0 : 1,
                    sub:
                        (visible ? s.role : '身份未明') +
                        ' · ' +
                        (s.alive ? s.hp + '/' + s.max + ' 体力' : '阵亡'),
                    note: [
                        '手牌 ' + s.hand.length,
                        s.skills.join('／'),
                        s.linked ? '横置' : '',
                        ...s.delay.map((d) => d.name),
                        ...Object.values(s.equip).map((c) => c.name)
                    ]
                        .filter(Boolean)
                        .join(' · '),
                    // 两项禁止指定目标的锁定技没有发动事件；只展示当前实际生效的守护。
                    ward:
                        s.alive &&
                        s.skills.find(
                            (skill) => skill === '谦逊' || (skill === '空城' && s.hand.length === 0)
                        ),
                    active: i === actor,
                    dead: !s.alive
                };
            })
        };
    }
    return { view, actions, play, choose };
}
