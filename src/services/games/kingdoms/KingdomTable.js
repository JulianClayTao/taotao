import {
    women,
    armyDeck,
    generals,
    rankLabel,
    lordSkills,
    weaponRange
} from '../../../config/kingdomsArmy.js';
import { roles } from '../../../config/kingdomsDeck.js';
import { journal, shuffled } from '../../../utils/games/session.js';

export function cardLabel(c) {
    return c.suit + rankLabel(c.rank) + c.name;
}

export function handKey(c) {
    return cardLabel(c) + ' · ' + (c.id + 1);
}

export const red = (c) => c.suit === '♥' || c.suit === '♦';

export class KingdomTable {
    constructor(hero, mode) {
        const ids = shuffled(roles),
            pool = shuffled(generals);
        const pos = pool.findIndex((row) => row[0] === hero);
        if (pos > 0) [pool[0], pool[pos]] = [pool[pos], pool[0]];
        this.seats = ids.map((role, i) => {
            const [name, skills, hp, faction] = pool[i];
            const max = hp + Number(role === '主公');
            return {
                name,
                role,
                faction,
                max,
                hp: max,
                skills: skills.split(' ').filter((s) => !lordSkills.includes(s) || role === '主公'),
                female: women.includes(name),
                hand: [],
                equip: {},
                delay: [],
                alive: true,
                linked: false,
                reputation: 0
            };
        });
        this.turn = ids.indexOf('主公');
        this.deck = shuffled(armyDeck(mode));
        this.discard = [];
        this.log = journal();
        this.cues = [];
        this.serial = 0;
        this.result = '';
        this.round = 0;
        this.revealed = [];
        this.dying = null;
        this.seats.forEach((_, i) => this.draw(i, 4));
    }

    order(from = this.turn) {
        return Array.from({ length: 5 }, (_, n) => (from + n) % 5).filter(
            (i) => this.seats[i].alive
        );
    }

    has(i, skill) {
        return this.seats[i]?.skills.includes(skill);
    }

    title(i) {
        return (i === 0 ? '你 · ' : '') + this.seats[i].name;
    }

    cue(kind, name, seat, target = seat, convertedTo) {
        const cue = { kind, name, seat, target, serial: ++this.serial };
        if (convertedTo) cue.convertedTo = convertedTo;
        this.cues.push(cue);
        return cue;
    }

    skill(i, name, convertedTo, target = i) {
        this.cue('skill', name, i, target, convertedTo);
        this.log.record(this.title(i) + ' 发动' + name, i, '技能');
    }

    take() {
        if (!this.deck.length) {
            this.deck = shuffled(this.discard);
            this.discard = [];
        }
        return this.deck.pop();
    }

    draw(i, n) {
        for (let j = 0; j < n; j++) {
            const c = this.take();
            if (!c) break;
            this.seats[i].hand.push(c);
        }
    }

    recover(i, n = 1) {
        const s = this.seats[i];
        s.hp = Math.min(s.max, s.hp + n);
    }

    distance(i, j, ignoreHorseSkill = false, exclude = []) {
        const living = this.order(),
            n = Math.abs(living.indexOf(i) - living.indexOf(j));
        const mount = this.seats[i].equip.进攻马;
        return Math.max(
            1,
            Math.min(n, living.length - n) -
                Number(!ignoreHorseSkill && this.has(i, '马术')) -
                Number(!!mount && !exclude.includes(mount)) +
                Number(!!this.seats[j].equip.防御马)
        );
    }

    range(i, exclude = []) {
        const w = this.seats[i].equip.武器;
        return !w || exclude.includes(w) ? 1 : weaponRange[w.name];
    }

    items(i) {
        const s = this.seats[i];
        return [...s.hand, ...Object.values(s.equip)];
    }

    attitude(i, j) {
        if (i === j) return 1;
        const a = this.seats[i],
            b = this.seats[j];
        if (a.role === '内奸' && this.order().length === 2) return -1;
        if (b.role === '主公') return a.role === '反贼' ? -1 : 1;
        const loyalty = Math.tanh(b.reputation);
        return (a.role === '反贼' ? -1 : 1) * loyalty;
    }

    *ask(i, phase, actions, optional = false) {
        if (this.result || !this.seats[i].alive) return null;
        if (!actions.length) return null;
        if (optional) actions = [...actions, { name: '放弃', label: '放弃' + phase, score: 0 }];
        const a = yield { actor: i, phase, actions };
        return a?.name === '放弃' ? null : a;
    }

    *invoke(i, skill, score = 2) {
        if (!this.has(i, skill)) return false;
        const yes = yield* this.ask(
            i,
            skill,
            [{ name: skill, label: '发动' + skill, score }],
            true
        );
        if (yes) this.skill(i, skill);
        return !!yes;
    }

    *selectCards(i, cards, min, max, prompt) {
        const chosen = [];
        while (chosen.length < max) {
            const options = cards
                .filter((c) => !chosen.includes(c))
                .map((c) => ({
                    name: '选择',
                    card: c,
                    source: handKey(c),
                    label: '选择 ' + cardLabel(c),
                    score: c.name === '桃' ? -2 : 1
                }));
            if (chosen.length >= min)
                options.push({
                    name: '确定',
                    label: '确定 · 已选 ' + chosen.length + ' 张',
                    score: 2
                });
            const a = yield* this.ask(i, prompt, options);
            if (!a?.card) break;
            chosen.push(a.card);
        }
        return chosen;
    }
    // 先移动全部实体牌，再按这一次移动触发失牌技能。
    *move(i, cards, destination = this.discard) {
        const s = this.seats[i],
            before = s.hand.length;
        let lostEquip = 0,
            lion = false;
        for (const c of cards) {
            let at = s.hand.indexOf(c);
            if (at >= 0) s.hand.splice(at, 1);
            else {
                const slot = Object.keys(s.equip).find((k) => s.equip[k] === c);
                if (slot) {
                    delete s.equip[slot];
                    lostEquip++;
                    if (c.name === '白银狮子') lion = true;
                } else {
                    at = s.delay.findIndex((d) => d.card === c);
                    if (at < 0) continue;
                    s.delay.splice(at, 1);
                }
            }
            destination.push(c);
        }
        if (!s.alive) return;
        if (lion && s.hp < s.max) this.recover(i);
        if (before && !s.hand.length && (yield* this.invoke(i, '连营'))) this.draw(i, 1);
        for (let j = 0; j < lostEquip; j++) if (yield* this.invoke(i, '枭姬')) this.draw(i, 2);
    }

    *strip(actor, target, destination, includeDelay = true) {
        const s = this.seats[target],
            options = [];
        if (s.hand.length) options.push({ name: '手牌', label: '随机手牌', score: 1 });
        const exposed = [
            ...Object.values(s.equip),
            ...(includeDelay ? s.delay.map((d) => d.card) : [])
        ];
        for (const c of exposed)
            options.push({ name: c.name, card: c, label: cardLabel(c), score: 2 });
        const a = yield* this.ask(actor, '选择牌区', options);
        if (!a) return;
        const c = a.card ?? s.hand[Math.floor(Math.random() * s.hand.length)];
        yield* this.move(target, [c], destination);
    }
}
