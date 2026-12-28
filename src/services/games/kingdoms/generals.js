import { damage, judgment, loseLife } from './combat.js';
import { duel } from './tricks.js';
import { red, cardLabel } from './KingdomTable.js';

export function activeSkills(table, i) {
    const s = table.seats[i],
        options = [];
    for (const name of s.skills) {
        if (table.used.has(name)) continue;
        const add = (j, score) =>
            options.push({
                name,
                target: j,
                label: '发动' + name + (j === undefined ? '' : ' → ' + table.title(j)),
                score
            });
        switch (name) {
            case '筹边':
                if (s.hand.length) add(undefined, s.hand.length <= s.hp ? 4 : 1);
                break;
            case '断辎':
            case '归雁':
            case '易粟':
                for (const j of table.order()) {
                    const other = table.seats[j];
                    const trust = table.attitude(i, j);
                    if (
                        name === '断辎' &&
                        j !== i &&
                        other.hand.length &&
                        s.hand.some((c) => !red(c))
                    ) {
                        add(j, Math.min(2, other.hand.length) * 1.5 - trust * 5);
                    }
                    if (name === '归雁' && other.hp < other.max && s.hand.some(red)) {
                        add(j, trust * 5 + Number(other.linked));
                    }
                    if (name === '易粟' && j !== i) {
                        const advantage = Math.sign(other.hand.length - s.hand.length);
                        add(j, trust * 3 + advantage * 2 + 1.5);
                    }
                }
                break;
            case '苦肉':
                add(undefined, s.hp >= 3 && s.hand.length <= 2 ? 3 : -2);
                break;
            case '制衡':
                if (table.items(i).length) add(undefined, 2);
                break;
            case '离间':
                if (
                    table.items(i).length &&
                    table.order().filter((j) => !table.seats[j].female).length >= 2
                )
                    add(undefined, 3);
                break;
            case '青囊':
            case '结姻':
            case '反间':
            case '仁德':
                for (const j of table.order()) {
                    const t = table.seats[j];
                    if (name === '青囊' && s.hand.length && t.hp < t.max)
                        add(j, table.attitude(i, j) * 3);
                    if (
                        name === '结姻' &&
                        s.hand.length >= 2 &&
                        j !== i &&
                        !t.female &&
                        t.hp < t.max
                    )
                        add(j, 2 + table.attitude(i, j));
                    if (name === '反间' && j !== i && s.hand.length)
                        add(j, 1 - table.attitude(i, j));
                    if (name === '仁德' && j !== i && s.hand.length)
                        add(j, table.attitude(i, j) > 0 && table.given < 2 ? 2 : -1);
                }
                break;
        }
    }
    return options;
}

export function* useSkill(table, i, a) {
    const s = table.seats[i],
        j = a.target,
        t = table.seats[j];
    table.skill(i, a.name, undefined, j ?? i);
    if (!['苦肉', '仁德'].includes(a.name)) table.used.add(a.name);
    switch (a.name) {
        case '筹边': {
            const payment = yield* table.selectCards(i, s.hand, 1, 1, '筹边弃牌');
            yield* table.move(i, payment);
            const top = [table.take(), table.take()].filter(Boolean);
            if (top.length === 2 && s.hand.length >= s.hp) {
                const options = top.map((card) => ({
                    name: '收下',
                    card,
                    label: '收下 ' + cardLabel(card),
                    score: ['桃', '无中生有', '闪'].includes(card.name) ? 4 : 1
                }));
                const picked = yield* table.ask(i, '筹边 · 选一张，另一张置底', options);
                s.hand.push(picked.card);
                table.deck.unshift(top.find((card) => card !== picked.card));
            } else s.hand.push(...top);
            break;
        }
        case '断辎': {
            const black = s.hand.filter((c) => !red(c));
            yield* table.move(i, yield* table.selectCards(i, black, 1, 1, '断辎弃黑牌'));
            const pool = [...t.hand];
            const removed = [];
            while (pool.length && removed.length < 2)
                removed.push(...pool.splice(Math.floor(table.random() * pool.length), 1));
            yield* table.move(j, removed);
            break;
        }
        case '归雁': {
            yield* table.move(
                i,
                yield* table.selectCards(i, s.hand.filter(red), 1, 1, '归雁弃红牌')
            );
            table.recover(j);
            t.linked = false;
            break;
        }
        case '易粟': {
            const diff = s.hand.length - t.hand.length;
            table.draw(i, diff < 0 ? 2 : 1);
            table.draw(j, diff > 0 ? 2 : 1);
            break;
        }
        case '苦肉':
            yield* loseLife(table, i, 1);
            if (s.alive && !table.result) table.draw(i, 2);
            break;
        case '青囊':
        case '结姻': {
            const n = a.name === '结姻' ? 2 : 1;
            yield* table.move(i, yield* table.selectCards(i, s.hand, n, n, a.name));
            table.recover(j);
            if (n === 2) table.recover(i);
            break;
        }
        case '制衡': {
            const all = table.items(i),
                cards = yield* table.selectCards(i, all, 1, all.length, '制衡弃牌');
            yield* table.move(i, cards);
            table.draw(i, cards.length);
            break;
        }
        case '仁德': {
            const cards = yield* table.selectCards(i, s.hand, 1, s.hand.length, '仁德赠牌');
            yield* table.move(i, cards, t.hand);
            if (table.given < 2 && table.given + cards.length >= 2) table.recover(i);
            table.given += cards.length;
            break;
        }
        case '反间': {
            const suit = yield* table.ask(
                j,
                '反间 · 猜花色',
                [...'♠♥♣♦'].map((name) => ({ name, label: name, score: 1 }))
            );
            const c = s.hand[Math.floor(table.random() * s.hand.length)];
            yield* table.move(i, [c], t.hand);
            table.log.record(table.title(j) + ' 获得' + cardLabel(c), j, '反间');
            if (c.suit !== suit.name) yield* damage(table, j, i, 1);
            break;
        }
        case '离间': {
            yield* table.move(i, yield* table.selectCards(i, table.items(i), 1, 1, '离间弃牌'));
            const men = table.order().filter((k) => !table.seats[k].female);
            const first = yield* table.ask(
                i,
                '离间 · 决斗目标',
                men
                    .filter((k) => !table.has(k, '空城') || table.seats[k].hand.length)
                    .map((k) => ({
                        name: '目标',
                        target: k,
                        label: table.title(k),
                        score: 1 - table.attitude(i, k)
                    }))
            );
            if (!first) break;
            const second = yield* table.ask(
                i,
                '离间 · 决斗发起者',
                men
                    .filter((k) => k !== first.target)
                    .map((k) => ({ name: '发起', target: k, label: table.title(k), score: 1 }))
            );
            yield* duel(table, second.target, first.target, []);
            break;
        }
    }
}

export function* prepare(table, i) {
    if (yield* table.invoke(i, '观星')) {
        const pile = Array.from({ length: Math.min(5, table.order().length) }, () =>
                table.take()
            ).filter(Boolean),
            top = [],
            bottom = [];
        while (pile.length) {
            const opts = pile.flatMap((card) =>
                ['顶', '底'].map((side) => ({
                    name: side,
                    card,
                    label: '置' + side + ' ' + cardLabel(card),
                    score: side === '顶' && card.name === '桃' ? 2 : 1
                }))
            );
            const a = yield* table.ask(i, '观星 · 依次从上至下排列', opts);
            (a.name === '顶' ? top : bottom).push(...pile.splice(pile.indexOf(a.card), 1));
        }
        table.deck.unshift(...bottom.reverse());
        table.deck.push(...top.reverse());
    }
    while (table.has(i, '洛神') && (yield* table.invoke(i, '洛神'))) {
        const c = yield* judgment(table, i, '洛神');
        if (!c || ['♥', '♦'].includes(c.suit)) break;
        const at = table.discard.indexOf(c);
        if (at >= 0) table.seats[i].hand.push(...table.discard.splice(at, 1));
    }
}

export function* drawPhase(table, i) {
    const targets = table.order().filter((j) => j !== i && table.seats[j].hand.length);
    if (targets.length && (yield* table.invoke(i, '突袭'))) {
        for (let n = 0; n < 2 && targets.length; n++) {
            const who = yield* table.ask(
                i,
                '突袭',
                targets.map((j) => ({
                    name: '取牌',
                    target: j,
                    label: '取' + table.title(j) + '一张手牌',
                    score: 2 - table.attitude(i, j)
                })),
                n > 0
            );
            if (!who) break;
            targets.splice(targets.indexOf(who.target), 1);
            const hand = table.seats[who.target].hand;
            yield* table.move(
                who.target,
                [hand[Math.floor(table.random() * hand.length)]],
                table.seats[i].hand
            );
        }
        return;
    }
    let count = table.teamed && table.round === 1 ? 1 : 2;
    if (table.has(i, '聚众')) {
        const n = table.seats[i].hand.length;
        const richer = table.order().filter((k) => table.seats[k].hand.length > n);
        if ((n <= 2 || richer.length >= 3) && (yield* table.invoke(i, '聚众'))) count++;
    }
    if (yield* table.invoke(i, '英姿')) count++;
    if (
        yield* table.invoke(
            i,
            '裸衣',
            table.seats[i].hand.some((c) => ['杀', '决斗', '雷杀', '火杀'].includes(c.name))
                ? 2
                : -1
        )
    ) {
        count--;
        table.bare = true;
    }
    table.draw(i, count);
}
