import { forms, damage, strike, respond, useForm, judgment } from './combat.js';
import { handKey, cardLabel } from './KingdomTable.js';

export const groupTricks = ['万箭齐发', '南蛮入侵', '桃园结义', '五谷丰登'];
export function canStrike(table, i, j, cost = []) {
    return (
        i !== j &&
        table.distance(i, j, false, cost) <= table.range(i, cost) &&
        !(table.has(j, '空城') && !table.seats[j].hand.length)
    );
}

export function trickTargets(table, i, name, cost) {
    const order = table.order(i);
    if (name === '闪电') return table.seats[i].delay.some((d) => d.name === name) ? [] : [i];
    if (groupTricks.includes(name) || name === '无中生有') return [undefined];
    return order.filter((j) => {
        const b = table.seats[j];
        if (name === '铁索连环') return true;
        if (name === '火攻') return b.hand.some((c) => !cost.includes(c));
        if (i === j) return false;
        const near = table.has(i, '奇才') || table.distance(i, j, false, cost) <= 1;
        switch (name) {
            case '过河拆桥':
                return table.items(j).length + b.delay.length > 0;
            case '顺手牵羊':
                return near && !table.has(j, '谦逊') && table.items(j).length + b.delay.length > 0;
            case '决斗':
                return !table.has(j, '空城') || b.hand.length > 0;
            case '乐不思蜀':
                return !table.has(j, '谦逊') && !b.delay.some((d) => d.name === name);
            case '兵粮寸断':
                return near && !b.delay.some((d) => d.name === name);
            case '借刀杀人':
                return !!b.equip.武器 && order.some((k) => canStrike(table, j, k));
            default:
                return false;
        }
    });
}

// 每次有人反制，重新开放下一轮响应。群体锦囊对每个目标单独询问。
function* canceled(table, i, target, name) {
    let parity = false,
        start = table.turn;
    while (!table.result) {
        let played = false;
        for (const j of table.order(start)) {
            const benefit = ['五谷丰登', '桃园结义', '无中生有'].includes(name);
            const protect = table.attitude(j, target) * (benefit ? -1 : 1) * (parity ? -1 : 1);
            const opts = forms(table, j, '无懈可击').map((a) => ({
                ...a,
                score: protect > 0.3 ? 2 : -1
            }));
            const action = yield* table.ask(
                j,
                (parity ? '反制无懈' : '无懈可击') + ' · ' + name + ' → ' + table.title(target),
                opts,
                true
            );
            if (!action) continue;
            yield* useForm(table, j, action, target, table.discard);
            parity = !parity;
            start = (j + 1) % table.seats.length;
            played = true;
            break;
        }
        if (!played) break;
    }
    if (parity)
        table.log.record(
            name + ' 对' + table.title(target) + '的效果被抵消',
            target,
            '无懈可击',
            i
        );
    return parity;
}

export function* duel(table, i, j, physical) {
    let attacker = i,
        defender = j;
    while (table.seats[defender].alive && !table.result) {
        const required = table.has(attacker, '无双') ? 2 : 1;
        if (required === 2) table.skill(attacker, '无双');
        for (let n = 0; n < required; n++)
            if (!(yield* respond(table, defender, '杀', attacker))) {
                yield* damage(
                    table,
                    defender,
                    attacker,
                    1 + Number(table.turn === attacker && table.bare),
                    '',
                    physical
                );
                return;
            }
        [attacker, defender] = [defender, attacker];
    }
}

export function* trick(table, i, name, targets, physical, second = null) {
    if (table.has(i, '集智') && (yield* table.invoke(i, '集智'))) table.draw(i, 1);
    const s = table.seats[i];
    if (name === '五谷丰登') table.revealed = targets.map(() => table.take()).filter(Boolean);
    for (const j of targets) {
        const t = table.seats[j];
        if (!t.alive || table.result) continue;
        if (t.equip.防具?.name === '藤甲' && ['万箭齐发', '南蛮入侵'].includes(name)) continue;
        if (yield* canceled(table, i, j, name)) continue;
        switch (name) {
            case '决斗':
                yield* duel(table, i, j, physical);
                break;
            case '铁索连环':
                t.linked = !t.linked;
                table.log.record(table.title(j) + (t.linked ? ' 被横置' : ' 解除横置'), j, name);
                break;
            case '无中生有':
                table.draw(j, 2);
                break;
            case '南蛮入侵':
            case '万箭齐发':
                if (!(yield* respond(table, j, name === '南蛮入侵' ? '杀' : '闪', i)))
                    yield* damage(table, j, s.alive ? i : null, 1, '', physical);
                break;
            case '过河拆桥':
            case '顺手牵羊':
                yield* table.strip(i, j, name === '顺手牵羊' ? s.hand : table.discard);
                break;
            case '桃园结义':
                table.recover(j);
                break;
            case '五谷丰登': {
                const a = yield* table.ask(
                    j,
                    '分牌',
                    table.revealed.map((card) => ({
                        name: '选牌',
                        card,
                        label: '收取 ' + cardLabel(card),
                        score: card.name === '桃' ? 4 : 1
                    }))
                );
                if (a) t.hand.push(...table.revealed.splice(table.revealed.indexOf(a.card), 1));
                break;
            }
            case '借刀杀人': {
                const opts = forms(table, j, '杀').filter((a) =>
                    canStrike(table, j, second, a.cost)
                );
                const a = yield* table.ask(j, '借刀杀人 → ' + table.title(second), opts, true);
                if (a) {
                    const use = yield* useForm(table, j, a, second);
                    yield* strike(table, j, second, a.name, use);
                    table.discard.push(...use);
                } else if (t.equip.武器) yield* table.move(j, [t.equip.武器], s.hand);
                break;
            }
            case '火攻': {
                const show = yield* table.ask(
                    j,
                    '火攻亮牌',
                    t.hand.map((card) => ({
                        name: '亮牌',
                        card,
                        source: handKey(card),
                        label: '亮出 ' + cardLabel(card),
                        score: 1
                    }))
                );
                if (!show) break;
                table.log.record(table.title(j) + ' 亮出' + cardLabel(show.card), j, '火攻');
                const pay = yield* table.ask(
                    i,
                    '火攻 · 弃' + show.card.suit,
                    s.hand
                        .filter((c) => c.suit === show.card.suit)
                        .map((card) => ({
                            name: '弃牌',
                            card,
                            source: handKey(card),
                            label: cardLabel(card),
                            score: table.attitude(i, j) < 1 ? 2 : -1
                        })),
                    true
                );
                if (pay) {
                    yield* table.move(i, [pay.card]);
                    yield* damage(table, j, i, 1, '火', physical);
                }
                break;
            }
        }
    }
    if (name === '五谷丰登') table.discard.push(...table.revealed.splice(0));
}

export function* delays(table, i) {
    const s = table.seats[i];
    const skip = { draw: false, play: false };
    for (const d of [...s.delay].reverse()) {
        if (!s.alive || table.result) break;
        s.delay.splice(s.delay.indexOf(d), 1);
        const off = yield* canceled(table, i, i, d.name);
        const c = off ? null : yield* judgment(table, i, d.name);
        if (d.name === '闪电') {
            if (c?.suit === '♠' && c.rank >= 2 && c.rank <= 9) {
                const pile = [d.card];
                yield* damage(table, i, null, 3, '雷', pile);
                table.discard.push(...pile);
                continue;
            }
            const next = table
                .order((i + 1) % table.seats.length)
                .find(
                    (j) => j !== i && !table.seats[j].delay.some((other) => other.name === '闪电')
                );
            if (next !== undefined) {
                table.seats[next].delay.push(d);
                continue;
            }
        } else if (c) {
            if (d.name === '乐不思蜀' && c.suit !== '♥') skip.play = true;
            if (d.name === '兵粮寸断' && c.suit !== '♣') skip.draw = true;
        }
        table.discard.push(d.card);
    }
    return skip;
}
