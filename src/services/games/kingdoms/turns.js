import { command } from './siege.js';
import { forms, strike, respond, useForm } from './combat.js';
import { trick, delays, canStrike, groupTricks, trickTargets } from './tricks.js';
import { prepare, useSkill, drawPhase, activeSkills } from './generals.js';
import { stratagem } from './stratagem.js';
import { red, handKey, cardLabel } from './KingdomTable.js';
import { delayNames, attackNames, equipmentSlot } from '../../../config/kingdomsArmy.js';

const discardScores = { 桃: -3, 闪: 0 };

function actions(table, i) {
    const s = table.seats[i],
        out = activeSkills(table, i);
    const add = (a, j, score) =>
        out.push({
            ...a,
            target: j,
            label: a.label + (j == null ? '' : ' → ' + table.title(j)),
            score
        });
    const attacks = forms(table, i, '杀');
    const allies = table.order().some((j) => j !== i && table.seats[j].faction === '蜀');
    if (!table.failedLord && table.has(i, '激将') && allies)
        attacks.push({ name: '杀', lord: true, cost: [], label: '发动激将', skill: '激将' });
    for (const a of attacks) {
        if (
            table.attacks >= table.attackLimit(i) &&
            !table.has(i, '咆哮') &&
            (s.equip.武器?.name !== '诸葛连弩' || a.cost.includes(s.equip.武器))
        )
            continue;
        for (const j of table.order())
            if (canStrike(table, i, j, a.cost))
                add(a, j, 3 - table.attitude(i, j) * 5 - (a.cost.length - 1));
    }
    for (const c of table.items(i)) {
        const hand = s.hand.includes(c),
            slot = equipmentSlot(c.name),
            names = [];
        if (hand && !attackNames.includes(c.name) && !['闪', '无懈可击'].includes(c.name))
            names.push([c.name, '']);
        if (table.has(i, '奇袭') && !red(c)) names.push(['过河拆桥', '奇袭']);
        if (table.has(i, '国色') && c.suit === '♦') names.push(['乐不思蜀', '国色']);
        for (const [name, skill] of names) {
            const a = {
                name,
                skill,
                cost: [c],
                source: handKey(c),
                label: skill ? skill + ' · ' + name : name
            };
            if (slot && !skill) {
                add(a, undefined, s.equip[slot]?.name === name ? -1 : 3);
                continue;
            }
            if (name === '桃') {
                if (s.hp < s.max) add(a, undefined, 6);
                continue;
            }
            if (name === '酒') {
                if (!table.drank) add(a, undefined, attacks.length ? 3.8 : -1);
                continue;
            }
            if (name === '铁索连环')
                add({ ...a, name: '重铸', label: '重铸铁索连环' }, undefined, 1.5);
            for (const j of trickTargets(table, i, name, [c])) {
                const friendly = j === undefined ? 0 : table.attitude(i, j);
                let score = j === undefined ? 3 : 2 - friendly * 4;
                if (name === '铁索连环')
                    score = table.seats[j].linked ? friendly * 2 : -friendly * 2;
                if (name === '闪电') score = 0.3;
                if (
                    name === '桃园结义' &&
                    !table.order().some((k) => table.seats[k].hp < table.seats[k].max)
                )
                    score = -1;
                add(a, j, score);
            }
        }
    }
    out.push({ name: '结束', label: '结束出牌', score: 0 });
    return out;
}

function* playCard(table, i, a) {
    if (!a.lord) table.failedLord = false;
    const s = table.seats[i],
        name = a.name,
        j = a.target;
    if (!a.cost) {
        yield* useSkill(table, i, a);
        return;
    }
    if (name === '重铸') {
        yield* table.move(i, a.cost);
        table.draw(i, 1);
        table.log.record(table.title(i) + ' 重铸铁索连环', i, '重铸');
        return;
    }
    let second = null,
        targets = j === undefined ? [i] : [j];
    if (groupTricks.includes(name))
        targets = table.order(i).filter((k) => k !== i || ['五谷丰登', '桃园结义'].includes(name));
    if (
        name === '铁索连环' ||
        (attackNames.includes(name) &&
            s.equip.武器?.name === '方天画戟' &&
            a.cost.length &&
            s.hand.every((c) => a.cost.includes(c)) &&
            !a.cost.includes(s.equip.武器))
    ) {
        const cap = name === '铁索连环' ? 2 : 3;
        while (targets.length < cap) {
            const options = table
                .order()
                .filter(
                    (k) =>
                        !targets.includes(k) &&
                        (name === '铁索连环' || canStrike(table, i, k, a.cost))
                )
                .map((k) => ({
                    name: '追加',
                    target: k,
                    label: '追加 ' + table.title(k),
                    score: -table.attitude(i, k)
                }));
            const more = yield* table.ask(i, '追加目标', options, true);
            if (!more) break;
            targets.push(more.target);
        }
        targets = table.order(i).filter((k) => targets.includes(k));
    }
    if (name === '借刀杀人') {
        const a2 = yield* table.ask(
            i,
            '借刀 · 指定杀的目标',
            table
                .order()
                .filter((k) => canStrike(table, j, k))
                .map((k) => ({
                    name: '指定',
                    target: k,
                    label: table.title(k),
                    score: 1 - table.attitude(i, k)
                }))
        );
        second = a2.target;
    }
    const physical = [];
    let attackName = name;
    if (a.lord) {
        table.skill(i, '激将');
        let supplied = null;
        for (const k of table.order((i + 1) % table.seats.length)) {
            if (k !== i && table.seats[k].faction === '蜀')
                supplied = yield* respond(table, k, '杀', i, true, false, physical);
            if (supplied) break;
        }
        if (!supplied) {
            table.failedLord = true;
            return;
        }
        attackName = supplied.name;
    }
    yield* useForm(
        table,
        i,
        { ...a, name: attackName, skill: a.lord ? '' : a.skill },
        j ?? i,
        physical
    );
    if (attackNames.includes(name)) {
        if (table.attacks && table.has(i, '咆哮')) table.skill(i, '咆哮');
        if (table.attacks === 1 && table.has(i, '并锋')) table.skill(i, '并锋', undefined, j);
        table.attacks++;
        table.usedSlash = true;
        const bonus = Number(table.bare) + Number(table.boost);
        table.boost = false;
        for (const target of targets) {
            if (table.has(i, '马术') && table.distance(i, target, true) > table.range(i))
                table.skill(i, '马术');
            const bow = table.bowAttack(i, target, table.distance(i, target), table.attacks);
            if (bow) table.skill(i, '弦鸣', undefined, target);
            yield* strike(table, i, target, attackName, physical, bonus + Number(bow));
        }
    } else if (name === '酒') {
        table.boost = true;
        table.drank = true;
    } else if (name === '桃') table.recover(i);
    else if (equipmentSlot(name)) {
        const slot = equipmentSlot(name);
        if (s.equip[slot]) yield* table.move(i, [s.equip[slot]]);
        s.equip[slot] = physical.pop();
    } else if (delayNames.includes(name)) {
        if (table.has(i, '奇才') && name === '兵粮寸断' && table.distance(i, j) > 1)
            table.skill(i, '奇才');
        table.seats[j].delay.push({ name, card: physical.pop() });
    } else {
        if (name === '顺手牵羊') {
            if (table.has(i, '奇才') && table.distance(i, j) > 1) table.skill(i, '奇才');
            else if (table.has(i, '马术') && table.distance(i, j, true) > 1) table.skill(i, '马术');
        }
        yield* trick(table, i, name, targets, physical, second);
    }
    if (
        table.legacy &&
        j != null &&
        table.seats[j].role === '主公' &&
        !['桃', '铁索连环'].includes(name)
    )
        s.reputation -= 1;
    table.discard.push(...physical);
}

export function* runTurns(table) {
    while (!table.result) {
        const i = table.turn,
            s = table.seats[i];
        table.round++;
        table.attacks = 0;
        table.usedSlash = false;
        table.drank = false;
        table.boost = false;
        table.bare = false;
        table.given = 0;
        table.used = new Set();
        table.failedLord = false;
        if (table.strategy && table.round % 2 === 1) yield* stratagem(table);
        if (table.siege) yield* command(table, i);
        if (table.result) break;
        if (!s.alive) {
            table.turn = table.order((i + 1) % table.seats.length)[0];
            continue;
        }
        yield* prepare(table, i);
        const skip = yield* delays(table, i);
        if (!skip.draw && s.alive && !table.result) {
            if (table.siege && i === 1) table.draw(i, table.siege.fury ? 2 : 1);
            yield* drawPhase(table, i);
        }
        table.inPlay = !skip.play;
        while (!skip.play && s.alive && !table.result) {
            const a = yield* table.ask(i, '出牌', actions(table, i));
            if (a.name === '结束') break;
            yield* playCard(table, i, a);
            table.observe(i, a.target, a.name);
        }
        table.inPlay = false;
        if (s.alive && !table.result && s.hand.length > s.hp) {
            const keep = !table.usedSlash && (yield* table.invoke(i, '克己'));
            while (!keep && s.hand.length > s.hp) {
                const a = yield* table.ask(
                    i,
                    '弃牌',
                    s.hand.map((c) => ({
                        card: c,
                        source: handKey(c),
                        name: '弃牌',
                        label: '弃 ' + cardLabel(c),
                        score: discardScores[c.name] ?? 1
                    }))
                );
                yield* table.move(i, [a.card]);
            }
        }
        if (s.alive && !table.result && (yield* table.invoke(i, '闭月'))) table.draw(i, 1);
        if (!table.legacy && !table.result && table.round >= 360)
            table.result = '和局 · 360 回合未分胜负';
        if (!table.result) table.turn = table.order((i + 1) % table.seats.length)[0];
    }
}
