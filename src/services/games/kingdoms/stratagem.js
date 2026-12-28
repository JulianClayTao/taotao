import { attackNames } from '../../../config/kingdomsArmy.js';

const plans = {
    破军: { beats: '调粮', bonus: '杀伤害 +1' },
    固守: { beats: '破军', bonus: '抵挡 1 伤' },
    调粮: { beats: '固守', bonus: '立即摸 2 张' }
};

// 暗选阶段只读取自己的手牌、双方公开状态和已揭晓记录。对方本轮所选不进入评分。
export function plansFor(table, i) {
    const self = table.seats[i];
    const other = table.seats[1 - i];
    const history = table.strategy.rounds;
    const last = history.at(-1);
    const attacks = self.hand.filter((c) => attackNames.includes(c.name)).length;
    const values = {
        破军:
            (attacks ? 4 : 1.8) +
            Number(other.hp <= 2) * 1.5 -
            Number(other.equip.防具?.name === '白银狮子') * 3,
        固守: (self.hp <= 2 ? 5 : 2.3) + Number(!self.hand.some((c) => c.name === '闪')),
        调粮: self.hand.length <= 2 ? 5.1 : 3.2
    };
    const possible = Object.keys(plans).filter((name) => last?.choices[1 - i] !== name);
    const pressure = {
        破军: 1 + Number(other.hand.length >= 3),
        固守: 1 + Number(other.hp <= 2),
        调粮: 1 + Number(other.hand.length <= 2)
    };
    // 估计对方在上次同样的禁选条件下更常用哪一策。
    for (let j = 1; j < history.length; j++) {
        if (history[j - 1].choices[1 - i] === last.choices[1 - i])
            pressure[history[j].choices[1 - i]] += 1.25;
    }
    const list = [];
    for (const [name, { beats, bonus }] of Object.entries(plans)) {
        if (last?.choices[i] === name) continue;
        let prediction = 0;
        for (const foe of possible) {
            if (foe === beats) prediction += pressure[foe];
            if (plans[foe].beats === name) prediction -= pressure[foe];
        }
        let reason = '克制' + beats;
        if (last) {
            const rival = possible.find((other) => plans[other].beats === name);
            const risk = rival ? '当心' + rival : '这两策都不能克制你';
            reason = '对手只能选' + possible.join('或') + '，' + risk;
        }
        list.push({
            name,
            label: name + ' · ' + bonus + ' · 克' + beats,
            order: { name, description: bonus + ' · 克' + beats },
            tip: reason + '。若生效，' + bonus + '。下一轮不能再选同一策。',
            score: values[name],
            prediction
        });
    }
    return list;
}

export function* stratagem(table) {
    const state = table.strategy;
    state.active = [null, null];
    const picks = [];
    for (const i of [0, 1]) {
        const action = yield* table.ask(i, '暗选军策', plansFor(table, i));
        picks.push(action.name);
    }
    let winner = null;
    if (picks[0] !== picks[1]) winner = plans[picks[0]].beats === picks[1] ? 0 : 1;
    const signal = winner === null ? '同策' : picks[winner];
    for (const i of [0, 1]) {
        if (winner !== null && i !== winner) continue;
        if (picks[i] === '调粮') table.draw(i, 2);
        else state.active[i] = picks[i];
    }
    const text = '你用' + picks[0] + ' · 对手用' + picks[1];
    const verdict = winner === null ? '双方生效' : table.title(winner) + '占优';
    table.log.record(text + ' · ' + verdict, winner, signal);
    state.rounds.push({ choices: picks, winner, signal });
}

export function strategyView(table) {
    const state = table.strategy;
    if (!state) return null;
    return {
        active: [...state.active],
        round: Math.ceil(table.round / 2),
        count: state.rounds.length,
        counters: state.rounds.filter((r) => r.winner === 0).length,
        activated: [
            ...new Set(state.rounds.filter((r) => r.winner !== 1).map((r) => r.choices[0]))
        ],
        history: state.rounds.slice(-5).reverse()
    };
}
