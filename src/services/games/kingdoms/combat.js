import { red, handKey, cardLabel } from './KingdomTable.js';
import { attackNames } from '../../../config/kingdomsArmy.js';

export function forms(table, i, want) {
    const s = table.seats[i],
        hand = s.hand,
        choices = [];
    for (const c of table.items(i)) {
        const add = (name, skill = '') =>
            choices.push({
                name,
                skill,
                cost: [c],
                source: handKey(c),
                label: (skill ? skill + ' · ' : '') + name + '（' + cardLabel(c) + '）',
                score: 3
            });
        const inHand = hand.includes(c);
        const native =
            inHand && (c.name === want || (want === '杀' && attackNames.includes(c.name)));
        if (native) add(c.name);
        if (native && c.name === want) continue;
        if (want === '杀' && red(c) && table.has(i, '武圣')) add(want, '武圣');
        else if (
            inHand &&
            table.has(i, '龙胆') &&
            ((want === '杀' && c.name === '闪') || (want === '闪' && attackNames.includes(c.name)))
        )
            add(want, '龙胆');
        else if (inHand && want === '闪' && !red(c) && table.has(i, '倾国')) add(want, '倾国');
        else if (want === '桃' && red(c) && table.has(i, '急救') && i !== table.turn)
            add(want, '急救');
    }
    if (want === '杀' && s.equip.武器?.name === '丈八蛇矛') {
        for (let j = 0; j < hand.length; j++)
            for (let k = j + 1; k < hand.length; k++) {
                choices.push({
                    name: '杀',
                    cost: [hand[j], hand[k]],
                    source: '丈八蛇矛 · ' + (j + 1),
                    label: '丈八蛇矛 · ' + cardLabel(hand[j]) + '＋' + cardLabel(hand[k]),
                    score: 1
                });
            }
    }
    return choices;
}

export function* useForm(table, i, a, target, processing = [], response = false) {
    if (a.skill) table.skill(i, a.skill, a.name, response ? i : target);
    if (i === table.turn && table.inPlay && attackNames.includes(a.name)) table.usedSlash = true;
    yield* table.move(i, a.cost, processing);
    const cue = table.cue('card', a.name, i, target);
    if (!response && attackNames.includes(a.name) && target !== i) cue.attack = true;
    if (a.cost.length === 1) {
        cue.suit = a.cost[0].suit;
        cue.rank = a.cost[0].rank;
    }
    table.log.record(table.title(i) + ' 使用' + a.label, target, a.name, i);
    return processing;
}

export function* judgment(table, i, name) {
    let card = table.take();
    if (!card) return null;
    const favorable = (c) => {
        switch (name) {
            case '乐不思蜀':
                return c.suit === '♥';
            case '兵粮寸断':
                return c.suit === '♣';
            case '闪电':
                return !(c.suit === '♠' && c.rank >= 2 && c.rank <= 9);
            case '洛神':
                return !red(c);
            case '刚烈':
                return c.suit !== '♥';
            default:
                return red(c);
        }
    };
    for (const j of table.order())
        if (table.has(j, '鬼才')) {
            const a = yield* table.ask(
                j,
                '鬼才 · ' + table.title(i) + '的' + name + '判定为' + cardLabel(card),
                table.seats[j].hand.map((c) => ({
                    name: '鬼才',
                    card: c,
                    source: handKey(c),
                    label: '改判 ' + cardLabel(c),
                    score:
                        (Number(favorable(c)) - Number(favorable(card))) *
                            table.attitude(j, i) *
                            3 -
                        0.5
                })),
                true
            );
            if (a) {
                table.skill(j, '鬼才');
                table.discard.push(card);
                const pending = [];
                yield* table.move(j, [a.card], pending);
                card = a.card;
            }
        }
    table.log.record(table.title(i) + ' · ' + name + '判定 ' + cardLabel(card), i, '判定');
    if (yield* table.invoke(i, '天妒')) table.seats[i].hand.push(card);
    else table.discard.push(card);
    return card;
}

export function* respond(
    table,
    i,
    want,
    source,
    armor = true,
    assist = true,
    pile = table.discard
) {
    const s = table.seats[i];
    if (want === '闪' && armor && s.equip.防具?.name === '八卦阵') {
        if (
            yield* table.ask(i, '八卦阵', [{ name: '八卦阵', label: '发动八卦阵', score: 3 }], true)
        ) {
            const c = yield* judgment(table, i, '八卦阵');
            if (c && red(c)) return { name: '闪', cost: [] };
        }
    }
    const opts = forms(table, i, want);
    const lord = want === '杀' ? '激将' : '护驾';
    if (assist && table.has(i, lord))
        opts.push({ name: lord, label: '发动' + lord, score: opts.length ? 0.5 : 3 });
    const a = yield* table.ask(i, '响应' + want, opts, true);
    if (!a) return null;
    if (a.name === lord) {
        table.skill(i, lord);
        for (const j of table.order((i + 1) % table.seats.length))
            if (j !== i && table.seats[j].faction === s.faction) {
                const supplied = yield* respond(table, j, want, source, true, false, pile);
                if (supplied) return supplied;
            }
        const retry = yield* table.ask(i, '响应' + want, forms(table, i, want), true);
        if (!retry) return null;
        yield* useForm(table, i, retry, source, pile, true);
        return retry;
    }
    // 响应时只在本席亮技，要求打出杀的角色并非这张杀的攻击目标。
    yield* useForm(table, i, a, source, pile, true);
    return a;
}

function checkFury(table, i) {
    if (!table.siege || i !== 1 || table.siege.fury) return;
    const boss = table.seats[i];
    if (boss.hp <= 0 || boss.hp > boss.max / 2) return;
    table.siege.fury = true;
    table.signal('破釜', i, '守将进入破釜阶段 · 摸牌加强，每回合可出两张杀');
}

export function* loseLife(table, i, amount, killer = null) {
    const s = table.seats[i];
    s.hp -= amount;
    table.log.record(table.title(i) + ' 失去 ' + amount + ' 点体力，剩余 ' + s.hp, i, '受伤');
    if (s.hp > 0) return checkFury(table, i);
    const outer = table.dying;
    table.dying = i;
    table.cue('dying', '求桃', i);
    for (const j of table.order()) {
        while (s.hp <= 0) {
            const saves = forms(table, j, '桃');
            if (i === j) saves.push(...forms(table, j, '酒'));
            const score = i === j || table.attitude(j, i) > 0 ? 5 : -1;
            for (const a of saves) a.score = score;
            const a = yield* table.ask(j, '求桃', [
                ...saves,
                { name: '放弃', label: '放弃求桃', score: 0 }
            ]);
            if (!a) break;
            yield* useForm(table, j, a, i, table.discard);
            table.observe(j, i, a.name);
            const extra =
                table.has(i, '救援') &&
                j !== i &&
                table.seats[j].faction === '吴' &&
                a.name === '桃';
            if (extra) table.skill(i, '救援');
            table.recover(i, extra ? 2 : 1);
        }
        if (s.hp > 0) break;
    }
    table.dying = outer;
    if (s.hp > 0) {
        table.cue('saved', '脱险', i);
        checkFury(table, i);
        return;
    }
    s.alive = false;
    yield* table.move(i, [...table.items(i), ...s.delay.map((d) => d.card)]);
    table.log.record(table.title(i) + ' 阵亡 · ' + s.role, i, '阵亡');
    const living = table.order();
    if (table.teamed) {
        const allies = living.filter((j) => table.seats[j].role === s.role);
        if (!allies.length) table.result = table.seats[living[0]].role + '胜利';
        else {
            for (const j of allies) table.draw(j, 2);
            table.log.record('同袍阵亡 · ' + s.role + '队友补两张牌', allies[0], '会师');
        }
        return;
    }
    if (s.role === '主公')
        table.result =
            living.length === 1 && table.seats[living[0]].role === '内奸' ? '内奸胜利' : '反贼胜利';
    else if (living.every((j) => ['主公', '忠臣'].includes(table.seats[j].role)))
        table.result = '主忠胜利';
    if (table.result || !table.seats[killer]?.alive) return;
    if (s.role === '反贼') table.draw(killer, 3);
    if (s.role === '忠臣' && table.seats[killer].role === '主公')
        yield* table.move(killer, table.items(killer));
}

export function* damage(
    table,
    i,
    source,
    amount,
    nature = '',
    physical = [],
    propagated = false,
    ignoreArmor = false
) {
    const s = table.seats[i];
    if (!s.alive || table.result) return;
    const armor = ignoreArmor ? '' : s.equip.防具?.name;
    if (armor === '藤甲' && nature === '火') amount++;
    if (armor === '白银狮子') amount = 1;
    if (table.strategy?.active[i] === '固守') {
        table.strategy.active[i] = null;
        table.log.record(table.title(i) + ' · 固守抵挡 1 点伤害', i, '固守');
        amount--;
        if (!amount) return;
    }
    if (table.siege?.shields.includes(i)) {
        table.siege.shields = table.siege.shields.filter((seat) => seat !== i);
        table.signal('盾守', i, table.title(i) + ' · 军阵抵消 1 点伤害');
        amount--;
        if (!amount) return;
    }
    if (table.has(i, '铁壁') && s.wallRound !== table.round && s.hand.length) {
        if (yield* table.invoke(i, '铁壁')) {
            s.wallRound = table.round;
            const cards = yield* table.selectCards(i, s.hand, 1, 1, '铁壁弃牌');
            yield* table.move(i, cards);
            amount--;
            if (amount === 0) return;
        }
    }
    const chain = s.linked && !!nature;
    if (chain) s.linked = false;
    const targets = chain && !propagated ? table.order().filter((j) => table.seats[j].linked) : [];
    yield* loseLife(table, i, amount, source);
    if (s.alive && !table.result) {
        if (physical.length && (yield* table.invoke(i, '奸雄'))) s.hand.push(...physical.splice(0));
        if (
            table.seats[source]?.alive &&
            table.items(source).length &&
            (yield* table.invoke(i, '反馈'))
        )
            yield* table.strip(i, source, s.hand, false);
        if (table.seats[source]?.alive && (yield* table.invoke(i, '刚烈'))) {
            const c = yield* judgment(table, i, '刚烈');
            if (c && c.suit !== '♥') {
                const cards = table.seats[source].hand;
                const pay =
                    cards.length >= 2 &&
                    (yield* table.ask(
                        source,
                        '刚烈弃两张手牌',
                        [{ name: '弃牌', label: '弃两张手牌', score: 2 }],
                        true
                    ));
                if (pay)
                    yield* table.move(
                        source,
                        yield* table.selectCards(source, cards, 2, 2, '刚烈弃牌')
                    );
                else yield* damage(table, source, i, 1);
            }
        }
        for (let n = 0; n < amount; n++)
            if (yield* table.invoke(i, '遗计')) {
                const batch = [table.take(), table.take()].filter(Boolean);
                for (const c of batch) {
                    const a = yield* table.ask(
                        i,
                        '遗计 · ' + cardLabel(c),
                        table.order().map((j) => ({
                            name: '分配',
                            target: j,
                            label: '交给' + table.title(j),
                            score: table.attitude(i, j)
                        }))
                    );
                    table.seats[a.target].hand.push(c);
                }
            }
    }
    for (const j of targets)
        if (table.seats[j].alive && table.seats[j].linked)
            yield* damage(table, j, source, amount, nature, physical, true);
}

export function blocksSlash(weapon, armor, name, cost) {
    if (weapon === '青釭剑') return false;
    if (armor === '藤甲' && name === '杀') return true;
    return armor === '仁王盾' && cost.length > 0 && cost.every((c) => !red(c));
}

export function* strike(table, i, j, name, cost, bonus = 0, redirect = true) {
    const a = table.seats[i],
        b = table.seats[j];
    if (!b.alive || table.result) return;
    const w = a.equip.武器?.name;
    if (redirect && table.has(j, '流离')) {
        const choices = [];
        for (const c of table.items(j))
            for (const k of table.order())
                if (
                    k !== i &&
                    k !== j &&
                    table.distance(j, k, false, [c]) <= table.range(j, [c]) &&
                    !(table.has(k, '空城') && !table.seats[k].hand.length)
                )
                    choices.push({
                        name: '流离',
                        source: handKey(c),
                        cost: [c],
                        target: k,
                        label: '流离 → ' + table.title(k),
                        score: 2 - table.attitude(j, k)
                    });
        const shift = yield* table.ask(j, '流离', choices, true);
        if (shift) {
            table.skill(j, '流离');
            yield* table.move(j, shift.cost);
            yield* strike(table, i, shift.target, name, cost, bonus, false);
            return;
        }
    }
    if (
        name === '杀' &&
        w === '朱雀羽扇' &&
        (yield* table.ask(i, '朱雀羽扇', [{ name: '火杀', label: '转为火杀', score: 2 }], true))
    )
        name = '火杀';
    if (blocksSlash(w, b.equip.防具?.name, name, cost)) return;
    if (
        w === '雌雄双股剑' &&
        a.female !== b.female &&
        (yield* table.ask(i, w, [{ name: w, label: '发动' + w, score: 2 }], true))
    ) {
        const drop = yield* table.ask(
            j,
            '弃牌或令对手摸牌',
            b.hand.map((c) => ({ name: '弃牌', card: c, label: cardLabel(c), score: 0.2 })),
            true
        );
        if (drop) yield* table.move(j, [drop.card]);
        else table.draw(i, 1);
    }
    let noDodge = false;
    if (yield* table.invoke(i, '铁骑')) {
        const c = yield* judgment(table, i, '铁骑');
        noDodge = !!c && red(c);
    }
    let hit = noDodge;
    const needed = table.has(i, '无双') ? 2 : 1;
    if (needed === 2) table.skill(i, '无双');
    if (!hit)
        for (let n = 0; n < needed; n++)
            if (!(yield* respond(table, j, '闪', i, w !== '青釭剑'))) {
                hit = true;
                break;
            }
    if (!hit && w === '贯石斧') {
        const usable = table.items(i).filter((c) => c !== a.equip.武器);
        if (
            usable.length >= 2 &&
            (yield* table.ask(i, w, [{ name: w, label: '弃两张牌命中', score: 1 }], true))
        ) {
            yield* table.move(i, yield* table.selectCards(i, usable, 2, 2, w));
            hit = true;
        }
    }
    if (!hit && w === '青龙偃月刀') {
        const next = yield* table.ask(i, w, forms(table, i, '杀'), true);
        if (next) {
            const p = yield* useForm(table, i, next, j);
            yield* strike(table, i, j, next.name, p, Number(table.bare));
            table.discard.push(...p);
        }
        return;
    }
    if (!hit) return;
    if (
        w === '寒冰剑' &&
        table.items(j).length &&
        (yield* table.ask(i, w, [{ name: w, label: '防止伤害并弃对方两张牌', score: -1 }], true))
    ) {
        for (let n = 0; n < 2; n++) yield* table.strip(i, j, table.discard, false);
        return;
    }
    if (w === '麒麟弓') {
        const slots = ['进攻马', '防御马'].filter((k) => b.equip[k]);
        const opt = yield* table.ask(
            i,
            w,
            slots.map((slot) => ({ name: slot, label: '弃置' + b.equip[slot].name, score: 2 })),
            true
        );
        if (opt) yield* table.move(j, [b.equip[opt.name]]);
    }
    let extra = Number(w === '古锭刀' && !b.hand.length);
    if (table.strategy?.active[i] === '破军') {
        table.strategy.active[i] = null;
        table.log.record(table.title(i) + ' · 破军追加 1 点伤害', j, '破军');
        extra++;
    }
    yield* damage(
        table,
        j,
        i,
        1 + bonus + extra,
        name === '杀' ? '' : name[0],
        cost,
        false,
        w === '青釭剑'
    );
}
