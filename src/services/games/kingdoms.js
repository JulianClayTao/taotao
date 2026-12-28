import { siegeView } from './kingdoms/siege.js';
import { runTurns } from './kingdoms/turns.js';
import { blocksSlash } from './kingdoms/combat.js';
import { strategyView } from './kingdoms/stratagem.js';
import { handKey, cardLabel, KingdomTable } from './kingdoms/KingdomTable.js';
import { matchModes } from '../../config/arcadeModes.js';
import { generals, attackNames } from '../../config/kingdomsArmy.js';
import { aidActions, skillRules, hostileActions } from '../../config/kingdomsDeck.js';
import { bestAction } from '../../utils/games/session.js';

export function createGame(hero, mode = 'army', random = Math.random, setup = {}) {
    const table = new KingdomTable(hero, mode, random, setup);
    const label = matchModes.kingdoms.find((entry) => entry.id === table.variant).name;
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

    function slashAnalysis(actor, { name, target, cost }) {
        const distance = table.distance(actor, target, false, cost);
        const weapon = table.seats[actor].equip.武器;
        const armed = cost.includes(weapon) ? null : weapon?.name;
        const armor = table.seats[target].equip.防具?.name;
        const effective = armed === '朱雀羽扇' && name === '杀' ? '火杀' : name;
        const blocked = blocksSlash(armed, armor, effective, cost);
        const bow = table.bowAttack(actor, target, distance, table.attacks + 1);
        return { distance, armed, armor, effective, blocked, bow };
    }

    function choose(options, level = 'medium') {
        return bestAction(options, (a) => {
            let score = a.score ?? 1;
            const actor = step.value.actor;
            if (a.prediction !== undefined) {
                if (level === 'easy') return Math.random() * 5;
                const inference = level === 'hard' ? 1.1 : 0.45;
                return score + inference * a.prediction + Math.random() * 2.4;
            }
            if (table.strategy && level !== 'easy' && attackNames.includes(a.name)) {
                if (table.strategy.active[actor] === '破军') score += 2;
                if (table.strategy.active[a.target] === '固守') score -= 1;
            }
            if (table.teamed && a.target != null && actor !== a.target) {
                const ally = table.attitude(actor, a.target) > 0;
                if (ally && hostileActions.includes(a.name)) score -= 18;
                if (!ally && aidActions.includes(a.name)) score -= 18;
            }
            if (table.siege && actor === 1 && a.target != null && hostileActions.includes(a.name)) {
                const enemy = table.seats[a.target];
                if (enemy.hp <= 2) score += 3;
                if (table.siege.shields.includes(a.target)) score -= 2;
                if (!enemy.hand.length) score += 1;
            }
            if (level === 'easy') return score * 0.3 + Math.random() * 3;
            if (level === 'hard' && ['南蛮入侵', '万箭齐发', '桃园结义'].includes(a.name)) {
                let impact = 0;
                for (const j of table.order()) {
                    const seat = table.seats[j];
                    const affinity = table.attitude(actor, j);
                    if (a.name === '桃园结义') {
                        if (seat.hp < seat.max) impact += affinity;
                    } else if (j !== actor && seat.equip.防具?.name !== '藤甲') {
                        impact -= affinity * (seat.hp === 1 ? 3 : 1);
                    }
                }
                score += impact * 3;
            }
            if (level === 'hard' && a.target != null && a.cost && a.target !== step.value.actor) {
                const target = table.seats[a.target];
                if (['杀', '火杀', '雷杀', '决斗', '火攻'].includes(a.name)) {
                    if (target.hp <= 2) score += 1;
                    if (target.linked && ['火攻', '火杀', '雷杀'].includes(a.name))
                        score += table
                            .order()
                            .filter((j) => table.seats[j].linked)
                            .reduce((sum, j) => sum - table.attitude(step.value.actor, j), 0);
                    if (attackNames.includes(a.name)) {
                        const { armed, armor, effective, blocked, bow } = slashAnalysis(actor, a);
                        if (blocked) score -= 24;
                        if (armor === '藤甲' && effective === '火杀' && armed !== '青釭剑')
                            score += 3;
                        if (!target.hand.length) score += 1.4;
                        if (bow) score += 2;
                        if (a.cost.some((c) => c.name === '桃')) score -= 4;
                    }
                    if (a.name === '火攻') {
                        const suits = new Set(
                            table.seats[actor].hand
                                .filter((c) => !a.cost.includes(c))
                                .map((c) => c.suit)
                        );
                        if (!suits.size) score -= 20;
                        else score += suits.size - 2;
                    }
                }
            }
            return score + Math.random() * (level === 'hard' ? 0.2 : 1);
        });
    }

    function view() {
        const actor = step.value?.actor ?? table.turn;
        const own = table.seats[0];
        const team = ['主公', '忠臣'].includes(own.role) ? '主忠' : own.role;
        let outcome = table.result === team + '胜利' ? 'win' : 'loss';
        if (table.result.startsWith('和局')) outcome = 'draw';
        const partner = table.seats.find((seat, i) => i !== 0 && seat.role === team);
        let objective = '';
        if (table.siege) {
            const ally = partner.alive ? '同伴 ' + partner.name : '同伴已阵亡';
            objective = ally + ' · 第 ' + table.siege.round + ' 轮';
        }
        if (table.variant === 'pairs')
            objective = '同盟 · ' + partner.name + (partner.alive ? ' · 对席互援' : ' · 已阵亡');
        if (table.strategy) objective = '破军克调粮 · 调粮克固守 · 固守克破军';
        if (table.variant === 'duel') objective = '一将决胜 · 先手首轮少摸一张';
        return {
            ...table.log.display(),
            strategy: strategyView(table),
            siege: table.siege ? siegeView(table) : null,
            objective,
            mode,
            phase: step.value?.phase,
            edition:
                (mode === 'classic' ? '经典 · ' : '军争 · ') + label + (table.teamed ? '' : '局'),
            turn: actor,
            playerRole: own.role,
            round: table.round,
            result: table.result,
            outcome: table.result && outcome,
            cols: table.seats.length,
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
                const visible =
                    table.teamed || table.result || i === 0 || s.role === '主公' || !s.alive;
                return {
                    label: s.name,
                    portrait: index,
                    faction: s.faction,
                    skills: [...s.skills],
                    range: s.alive ? table.range(i) : null,
                    distance: own.alive && s.alive && i !== 0 ? table.distance(0, i) : null,
                    side: i === 0 || (table.teamed && s.role === own.role) ? 0 : 1,
                    ally: table.teamed && i !== 0 && s.role === own.role,
                    sub:
                        (visible ? s.role : '身份未明') +
                        ' · ' +
                        (s.alive ? s.hp + '/' + s.max + ' 体力' : '阵亡'),
                    note: [
                        table.siege?.shields.includes(i) ? '列盾' : '',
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

    function explain(action) {
        if (action.tip) return action.tip;
        const { name, skill, target } = action;
        const phase = step.value.phase;
        if (table.dying !== null && name === '桃') return '救援濒死角色，避免其立即阵亡。';
        if (name === '结束') return '保留手牌应对下一轮，结束本次出牌。';
        if (name === '弃牌') return '优先保留闪和桃，减少防御损失。';
        if (phase === '出牌' && target != null && target !== 0) {
            const foe = table.seats[target];
            const self = table.seats[0];
            if (table.teamed && foe.role === self.role && hostileActions.includes(name)) {
                return '这是你的同盟，出牌前请确认目标。';
            }
            if (name === '易粟') {
                if (foe.hand.length === self.hand.length) return '双方手牌数相同，各摸一张。';
                const extra = foe.hand.length < self.hand.length ? foe.name : '你';
                return '双方各摸一张，' + extra + '手牌较少，再摸一张。';
            }
            if (name === '断辎')
                return (
                    '弃一张黑色手牌，让' +
                    foe.name +
                    '随机失去 ' +
                    Math.min(2, foe.hand.length) +
                    ' 张手牌。'
                );
            if (name === '归雁')
                return (
                    '为' +
                    foe.name +
                    '回复一点体力。' +
                    (foe.linked ? '同时解除横置，阻断连环伤害。' : '')
                );
            if (attackNames.includes(name)) {
                const { distance, armed, armor, blocked, bow } = slashAnalysis(0, action);
                if (armed === '朱雀羽扇' && name === '杀' && armor === '藤甲')
                    return '可用朱雀羽扇将杀转成火杀，突破藤甲。';
                if (blocked) return armor + '会挡下这张杀，考虑更换目标或先拆防具。';
                if (table.strategy?.active[0] === '破军') {
                    if (armor === '白银狮子' && armed !== '青釭剑')
                        return '破军会被消耗，但白银狮子会把伤害限制在 1 点。';
                    return '若这张杀命中，破军会追加 1 点伤害。';
                }
                if (table.strategy?.active[target] === '固守')
                    return '对方仍有固守，可抵消下一次伤害中的 1 点。';
                if (armed === '青釭剑' && armor)
                    return '青釭剑可无视' + foe.name + '的' + armor + '。';
                if (bow) {
                    return (
                        '首杀触发弦鸣，目标距离 ' +
                        distance +
                        '，有 ' +
                        foe.hand.length +
                        ' 张手牌。'
                    );
                }
                if (!foe.hand.length) return foe.name + '没有手牌，留意防具和其他角色的响应。';
                if (!skill)
                    return (
                        '目标距离 ' +
                        distance +
                        '，体力 ' +
                        foe.hp +
                        '，手牌 ' +
                        foe.hand.length +
                        ' 张。'
                    );
            }
        }
        if (skill) return '发动' + skill + '，' + skillRules[skill];
        if (skillRules[name]) return name + ' · ' + skillRules[name];
        if (name === '桃') return '回复体力，提高存活机会。';
        if (name === '闪') return '抵消这次攻击，避免受到伤害。';
        if (name === '无中生有') return '补充两张手牌，增加本回合选择。';
        if (name === '无懈可击') return '抵消正在结算的锦囊效果。';
        if (target != null && target !== 0) {
            const seat = table.seats[target];
            return seat.name + '剩余 ' + seat.hp + ' 点体力，结合身份立场与装备选择目标。';
        }
        return '当前为' + phase + '阶段，优先考虑体力与手牌消耗。';
    }

    return { view, actions, play, choose, explain };
}
