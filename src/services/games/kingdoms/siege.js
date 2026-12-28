import { damage } from './combat.js';

export function* command(table, i) {
    const battle = table.siege;
    const leader = table.seats[0].alive ? 0 : 2;
    if (i !== leader) return;
    battle.round++;
    battle.orders = Math.min(3, battle.orders + 1);
    const allies = table.order().filter((j) => j !== 1);
    const boss = table.seats[1];
    const options = [];
    let supply = 0;
    for (const target of allies) {
        const seat = table.seats[target];
        if (seat.hand.length <= 2) supply += 2;
        if (battle.shields.includes(target)) continue;
        let urgency = seat.hp === 1 ? 12 : 1;
        if (seat.hp === 2) urgency = 5;
        if (seat.hand.length <= 1 || battle.fury) urgency += 1.3;
        options.push({
            name: '列盾',
            label: '列盾 · 1 令 → ' + table.title(target),
            target,
            orders: 1,
            score: urgency,
            tip: '抵消下一次伤害中的 1 点。护盾保留到触发为止，不能叠加。'
        });
    }
    if (battle.orders >= 2) {
        options.push({
            name: '运粮',
            label: '运粮 · 2 令 · 同盟各摸一张',
            orders: 2,
            score: 1 + supply,
            tip: '两名同伴各补一张手牌，优先在缺少防御牌时使用。'
        });
    }
    if (battle.orders >= 3) {
        const chained = boss.linked && allies.some((j) => table.seats[j].linked);
        let priority = boss.hp <= 1 ? 24 : 8;
        if (chained && boss.hp > 1) priority -= 7;
        if (boss.equip.防具?.name === '藤甲') priority += 5;
        options.push({
            name: '借风',
            label: '借风 · 3 令 · 火攻守将',
            orders: 3,
            target: 1,
            score: priority,
            tip: chained
                ? '守将与同伴横置，火焰有传导风险。'
                : '直接对守将造成 1 点火焰伤害。藤甲会加重伤害。'
        });
    }
    options.push({
        name: '蓄令',
        label: '保留军令',
        orders: 0,
        score: battle.orders === 3 ? 0 : 3.4,
        tip: '下次发令前再获得 1 枚，最多 3 枚，攒满可以发动借风。'
    });
    const effects = {
        列盾: '抵伤 1 点',
        运粮: '各摸 1 张',
        借风: '火攻守将',
        蓄令: '保留军令'
    };
    for (const option of options) {
        const { name, orders } = option;
        const cost = orders ? orders + ' 令 · ' : '';
        option.order = { name, description: cost + effects[name] };
    }
    const order = yield* table.ask(i, '赤壁军令', options);
    if (!order) return;
    battle.orders -= order.orders;
    const target = order.target ?? i;
    table.signal(order.name, target, table.title(i) + ' · ' + order.label);
    if (order.name === '列盾') battle.shields.push(target);
    if (order.name === '运粮') for (const j of allies) table.draw(j, 1);
    if (order.name === '借风') {
        battle.wind++;
        yield* damage(table, 1, i, 1, '火');
    }
}

export function siegeView(table) {
    const { orders, round, shields, fury, signal } = table.siege;
    const boss = table.seats[1];
    return {
        orders,
        round,
        wind: table.siege.wind,
        shields: [...shields],
        fury,
        signal,
        hp: Math.max(0, boss.hp),
        max: boss.max
    };
}
