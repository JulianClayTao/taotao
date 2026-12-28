import { isWolf, villageDeck } from '../../config/arcadeModes.js';
import {
    linkText,
    testimony,
    matchingPairs,
    patrolChoices,
    pairInformation
} from '../../utils/games/patrol.js';
import { journal, shuffled, bestAction } from '../../utils/games/session.js';
import { readVillage, possiblePacks } from '../../utils/games/villageReasoning.js';

const villagers = [
    '你',
    '青栀',
    '夜航',
    '小满',
    '山岚',
    '阿澈',
    '白露',
    '星野',
    '北辰',
    '长夏',
    '鹿鸣',
    '秋池'
];
const nightPhases = ['守卫守护', '狼队行动', '预言家查验', '巡夜比对', '女巫用药'];
const statements = ['白天发言', '竞选发言', '警长加赛发言'];

export function createGame(random = Math.random, setup = {}) {
    const { variant = 'village', badge = variant !== 'village' } = setup;
    const patrol = variant === 'patrol';
    const links = [],
        claims = [];
    let anchor = null;
    const eclipse = variant === 'eclipse';
    const roles = shuffled(villageDeck(variant, setup.pair), random);
    const names = villagers.slice(0, roles.length);
    const selected = roles.indexOf(setup.role);
    if (selected > 0) [roles[0], roles[selected]] = [roles[selected], roles[0]];
    const alive = roles.map(() => true),
        clues = roles.map(() => new Map()),
        suspicion = roles.map(() => 0);
    const log = journal();
    const graves = [];
    const nights = [];
    const packs = possiblePacks(roles.length);
    const rescued = new Set();
    const obituaries = new Map();
    const revealed = new Set();
    const reports = new Map(),
        voteHistory = [];
    let night = 0,
        phase = '',
        actor = 0,
        result = '',
        queue = [],
        knife = -1,
        poison = -1,
        saved = false,
        cure = true,
        toxin = true,
        nominees = [],
        ballots = [],
        revote = false,
        nextPhase = '';
    let shield = -1,
        previous = -1,
        exposed = -1,
        sheriff = -1;
    let election = badge,
        candidates = [],
        stalled = 0;
    const living = () => names.map((_, i) => i).filter((i) => alive[i]);
    const electorate = () => living().filter((i) => i !== exposed);

    function assign(stage, seats) {
        phase = stage;
        queue = [...seats];
        moveQueue();
    }

    function prepareShot(shooter, after) {
        actor = shooter;
        const king = roles[actor] === '狼王';
        phase = king ? '狼王反击' : '猎人开枪';
        if (eclipse) {
            revealed.add(actor);
            log.record(
                names[actor] + ' 亮明' + roles[actor] + '，可以选择带走一人',
                actor,
                king ? '狼啸' : '开枪'
            );
        }
        nextPhase = after;
    }

    function victory() {
        const team = living().map((i) => roles[i]);
        if (!team.some(isWolf)) result = '好人阵营胜利';
        else if (!team.includes('平民') || team.every((r) => isWolf(r) || r === '平民'))
            result = '狼人阵营胜利';
        return !!result;
    }

    function moveQueue() {
        actor = queue.shift();
    }

    function nightStart() {
        // 老局没有连续平安判和，回放时保留原来的行动序列。
        if (!setup.legacy && stalled >= 5) {
            result = '和局 · 连续五昼夜无人出局';
            return;
        }
        if (eclipse) {
            const keeper = living().find((i) => roles[i] === '守墓人');
            const exile = graves.at(-1);
            if (keeper != null && exile?.night === night) {
                clues[keeper].set(exile.target, isWolf(roles[exile.target]));
            }
        }
        night++;
        stalled++;
        knife = -1;
        poison = -1;
        saved = false;
        previous = shield;
        shield = -1;
        log.record('第 ' + night + ' 夜 · 天黑请闭眼', null, '夜幕');
        const guard = living().find((i) => roles[i] === '守卫');
        if (guard != null) {
            actor = guard;
            phase = '守卫守护';
        } else hunt();
    }

    function hunt() {
        phase = '狼队行动';
        const wolves = living().filter((i) => isWolf(roles[i]));
        actor = wolves.includes(0) ? 0 : wolves[(night - 1) % wolves.length];
    }

    function seer() {
        const role = patrol ? '巡夜人' : '预言家';
        actor = living().find((i) => roles[i] === role);
        if (actor === undefined) witch();
        else phase = patrol ? '巡夜比对' : '预言家查验';
    }

    function witch() {
        actor = living().find((i) => roles[i] === '女巫');
        if (actor === undefined || (!cure && !toxin)) dawn();
        else phase = '女巫用药';
    }

    function speeches(direction = 1) {
        const order = living();
        if (sheriff !== -1) {
            const start = order.indexOf(sheriff);
            const seats = Array.from(
                { length: order.length },
                (_, i) => order[(start + (i + 1) * direction + order.length) % order.length]
            );
            assign('白天发言', seats);
            log.record(
                '警长指定' + (direction === 1 ? '顺' : '逆') + '时针发言，警长归票',
                sheriff,
                '警徽'
            );
        } else {
            assign('白天发言', order);
            log.record('进入白天，按座号发言', null, '破晓');
        }
    }

    function day() {
        if (election) {
            election = false;
            candidates = [];
            assign('警长报名', electorate());
            log.record('首日竞选开始 · 在场者可上警', null, '警徽');
        } else if (sheriff !== -1) {
            actor = sheriff;
            phase = '决定发言顺序';
        } else speeches();
    }

    function finishElection(winner = -1) {
        sheriff = winner;
        candidates = [];
        const text = sheriff < 0 ? '本局无警长' : names[sheriff] + '当选警长 · 放逐票计 1.5 票';
        log.record(text, winner < 0 ? null : winner, '警徽');
        day();
    }

    function campaignVote(tied = false) {
        if (candidates.length <= 1) return finishElection(candidates[0]);
        const voters = electorate().filter((i) => !candidates.includes(i));
        if (!voters.length) return finishElection();
        ballots = [];
        assign(tied ? '警长复投' : '警长投票', voters);
    }

    function afterDeaths(after) {
        if (victory()) return;
        if (sheriff !== -1 && !alive[sheriff]) {
            actor = sheriff;
            nextPhase = after;
            phase = '警徽移交';
            return;
        }
        if (after === '白天') day();
        else nightStart();
    }

    function eliminate(ids, poisoned, after) {
        const dead = [...new Set(ids)].filter((i) => i >= 0 && alive[i]);
        if (dead.length) stalled = 0;
        if (dead.length && after === '白天') nights.push(dead);
        dead.forEach((i) => {
            alive[i] = false;
        });
        log.record(
            dead.length ? dead.map((i) => names[i]).join('、') + ' 出局' : '昨夜平安',
            dead[0] ?? null,
            dead.length ? '出局' : '平安'
        );
        const shooter = dead.find((i) => {
            if (i === poisoned) return false;
            if (roles[i] === '猎人') return true;
            return roles[i] === '狼王' && after === '夜晚';
        });
        if (shooter !== undefined) return prepareShot(shooter, after);
        afterDeaths(after);
    }

    function dawn() {
        // 同守同救失效，守卫不挡毒药。公开战报不透露夜间技能目标。
        const protectedByGuard = shield === knife;
        const protectedOnce = saved !== protectedByGuard;
        eliminate([protectedOnce ? -1 : knife, poison], poison, '白天');
    }

    function voting(tied) {
        phase = tied ? '平票复投' : '放逐投票';
        revote = !!tied;
        nominees = tied ?? electorate();
        ballots = [];
        queue = electorate().filter((i) => !revote || !nominees.includes(i));
        if (queue.length) moveQueue();
        else nightStart();
    }

    function actions() {
        if (result) return [];
        const choices = [];

        function targets(label, ids) {
            for (const target of ids)
                choices.push({ label: label + ' · ' + names[target], target, kind: label });
        }
        const others = living().filter((i) => i !== actor);
        if (phase === '巡夜比对') return patrolChoices(names, others, links, anchor);
        if (phase === '守卫守护') {
            targets(
                '守护',
                living().filter((i) => i !== previous)
            );
            choices.push({ kind: '跳过', label: '空守' });
        }
        if (phase === '警长报名')
            return [
                { kind: '上警', label: '上警竞选' },
                { kind: '不上警', label: '留在警下' }
            ];
        if (phase === '竞选退水')
            return [
                { kind: '留警', label: '继续竞选' },
                { kind: '退水', label: '退水 · 退出竞选' }
            ];
        if (phase === '决定发言顺序')
            return [
                { kind: '顺序', label: '顺时针发言' },
                { kind: '逆序', label: '逆时针发言' }
            ];
        if (phase === '警长投票' || phase === '警长复投') {
            targets('选警长', candidates);
            choices.push({ kind: '跳过', label: '弃票' });
        }
        if (phase === '警徽移交') {
            targets('移交警徽', electorate());
            choices.push({ kind: '撕徽', label: '撕毁警徽' });
        }
        if (phase === '狼队行动')
            targets(
                '袭击',
                others.filter((i) => !isWolf(roles[i]))
            );
        if (phase === '预言家查验') {
            targets(
                '查验',
                others.filter((i) => !clues[actor].has(i))
            );
            choices.push({ label: '跳过查验', kind: '跳过' });
        }
        if (phase === '女巫用药') {
            if (cure && knife !== actor) targets('解药', [knife]);
            if (toxin) targets('毒药', others);
            choices.push({ label: '保留药剂', kind: '跳过' });
        }
        if (phase === '狼王反击') {
            targets('反击', others);
            choices.push({ label: '放弃反击', kind: '跳过' });
        }
        if (phase === '猎人开枪') {
            targets('开枪', others);
            choices.push({ label: '放下猎枪', kind: '跳过' });
        }
        if (statements.includes(phase)) {
            targets('质疑', others);
            targets('信任', others);
            if (roles[actor] === '预言家') {
                for (const [i] of clues[actor]) targets('报查验', [i]);
            }
            if (patrol && (roles[actor] === '巡夜人' || isWolf(roles[actor]))) {
                choices.push(
                    ...testimony(names, others, links, claims, actor, night, isWolf(roles[actor]))
                );
            }
            if (!patrol && isWolf(roles[actor]))
                targets(
                    '假报查杀',
                    others.filter((i) => !isWolf(roles[i]))
                );
            if (eclipse && isWolf(roles[actor])) targets('假报金水', others);
            if (eclipse && roles[actor] === '守墓人') {
                for (const [target, wolf] of clues[actor]) {
                    choices.push({
                        target,
                        kind: '报墓讯',
                        label: '报墓讯 · ' + names[target] + (wolf ? ' 为狼' : ' 为好人')
                    });
                }
            }
            if (eclipse && isWolf(roles[actor])) {
                for (const { target } of graves) {
                    for (const kind of ['假报为狼', '假报好人']) {
                        choices.push({ target, kind, label: kind + ' · ' + names[target] });
                    }
                }
            }
            choices.push({ label: '暂时观望', kind: '跳过' });
        }
        if (phase === '放逐投票' || phase === '平票复投') {
            targets(
                '投票',
                nominees.filter((i) => i !== actor)
            );
            choices.push({ label: '弃票', kind: '跳过' });
        }
        return choices;
    }

    function campaign(kind) {
        if (phase === '警长报名') {
            if (kind === '上警') candidates.push(actor);
            if (queue.length) return moveQueue();
            if (candidates.length <= 1) return finishElection(candidates[0]);
            log.record('上警 · ' + candidates.map((i) => names[i]).join('、'), null, '警徽');
            return assign('竞选发言', candidates);
        }
        if (phase === '竞选退水') {
            if (kind === '退水') {
                candidates = candidates.filter((i) => i !== actor);
                log.record(names[actor] + ' 退水', actor, '警徽');
            }
            if (queue.length) return moveQueue();
            return campaignVote();
        }
        if (phase === '决定发言顺序') return speeches(kind === '顺序' ? 1 : -1);
    }

    function countVotes() {
        const electing = phase === '警长投票' || phase === '警长复投';
        const choices = electing ? candidates : nominees;
        const tally = new Map(choices.map((i) => [i, 0]));
        const lastVote = ballots.map(({ voter, t }) => {
            const bonus = !electing && voter === sheriff;
            const weight = bonus ? 1.5 : 1;
            // 全员表决完毕才公布票型。记录投票当时的票权，后续转交警徽不改旧票。
            voteHistory.push({ night, phase, voter, t, weight, electing });
            if (t != null) tally.set(t, tally.get(t) + weight);
            return names[voter] + (bonus ? '(1.5)' : '') + '→' + (names[t] ?? '弃票');
        });
        const max = Math.max(...tally.values());
        const tied = choices.filter((i) => tally.get(i) === max);
        log.record(phase + ' · ' + lastVote.join('　'), null, '计票');
        if (electing) {
            if (max && tied.length === 1) return finishElection(tied[0]);
            if (max && phase === '警长投票') {
                candidates = tied;
                return assign('警长加赛发言', tied);
            }
            return finishElection();
        }
        if (max && tied.length === 1) {
            const victim = tied[0];
            if (roles[victim] === '白痴') {
                exposed = victim;
                if (sheriff === victim) sheriff = -1;
                log.record(
                    names[victim] + ' 翻开白痴牌，免于放逐，失去表决权与警徽资格',
                    victim,
                    '翻牌'
                );
                return nightStart();
            }
            if (eclipse) graves.push({ night, target: victim });
            return eliminate(tied, -1, '夜晚');
        }
        if (max && !revote) return voting(tied);
        log.record('无人被放逐');
        nightStart();
    }

    function play(a) {
        const t = a.target;
        if (phase === '守卫守护') {
            shield = t ?? -1;
            return hunt();
        }
        if (['警长报名', '竞选退水', '决定发言顺序'].includes(phase)) return campaign(a.kind);
        if (phase === '警徽移交') {
            sheriff = t ?? -1;
            log.record(sheriff < 0 ? '警徽已撕毁' : '警徽传给 ' + names[t], t ?? null, '警徽');
            return afterDeaths(nextPhase);
        }
        if (phase === '狼队行动') {
            knife = t;
            seer();
            return;
        }
        if (phase === '巡夜比对') {
            if (a.kind === '参照') {
                anchor = t;
                return;
            }
            if (a.kind === '比对') {
                const link = {
                    a: anchor,
                    b: t,
                    same: isWolf(roles[t]) === isWolf(roles[anchor]),
                    night
                };
                links.push(link);
                if (actor === 0) log.record('你的巡查 · ' + linkText(names, link), t, '验影');
            }
            anchor = null;
            return witch();
        }
        if (phase === '预言家查验') {
            if (t !== undefined) clues[actor].set(t, isWolf(roles[t]));
            witch();
            return;
        }
        if (phase === '女巫用药') {
            if (a.kind === '解药') {
                saved = true;
                cure = false;
                rescued.add(knife);
            }
            if (a.kind === '毒药') {
                poison = t;
                toxin = false;
            }
            dawn();
            return;
        }
        if (phase === '猎人开枪' || phase === '狼王反击') {
            const king = phase === '狼王反击';
            if (t !== undefined) {
                alive[t] = false;
                log.record(
                    names[actor] + ' 亮明' + roles[actor] + '，带走 ' + names[t],
                    t,
                    king ? '反击' : '枪响'
                );
                if (eclipse && (roles[t] === '猎人' || roles[t] === '狼王'))
                    return prepareShot(t, nextPhase);
            } else if (eclipse) log.record(names[actor] + ' 放弃带人');
            afterDeaths(nextPhase);
            return;
        }
        if (statements.includes(phase)) {
            let statement = '暂时观望。';
            if (a.kind === '质疑') {
                suspicion[t] += 0.6;
                statement = '我怀疑' + names[t] + '。';
            }
            if (a.kind === '信任') {
                suspicion[t] -= 0.4;
                statement = '我倾向相信' + names[t] + '。';
            }
            if (['报查验', '假报查杀', '假报金水'].includes(a.kind)) {
                const wolf = a.kind === '报查验' ? clues[actor].get(t) : a.kind === '假报查杀';
                if (!reports.has(actor)) reports.set(actor, new Map());
                reports.get(actor).set(t, wolf);
                statement = '我报预言家，' + names[t] + (wolf ? '是狼人。' : '是好人。');
            }
            const obituary = ['报墓讯', '假报为狼', '假报好人'].includes(a.kind);
            if (obituary) {
                const wolf = a.kind === '报墓讯' ? clues[actor].get(t) : a.kind === '假报为狼';
                if (!obituaries.has(actor)) obituaries.set(actor, new Map());
                obituaries.get(actor).set(t, wolf);
                statement = '我报守墓人，' + names[t] + '被放逐时是' + (wolf ? '狼人。' : '好人。');
            }
            let effect = obituary ? '墓讯' : '发言';
            if (a.link) {
                const { a: left, b, same } = a.link;
                const repeated = claims.some(
                    (c) => c.speaker === actor && c.a === left && c.b === b
                );
                if (!repeated) claims.push({ speaker: actor, a: left, b, same, night });
                statement = '我报巡夜人，' + linkText(names, a.link) + '。';
                effect = repeated ? '发言' : '对证';
            }
            log.record(names[actor] + '：' + statement, actor, effect);
            if (queue.length) moveQueue();
            else if (phase === '竞选发言') assign('竞选退水', candidates);
            else if (phase === '警长加赛发言') campaignVote(true);
            else voting();
            return;
        }
        ballots.push({ voter: actor, t });
        if (queue.length) {
            moveQueue();
            return;
        }
        countVotes();
    }

    // 狼人知道同伴，但也只能从桌面的发言判断其他席位会把票投向谁。
    function pressure(target) {
        if (target === exposed) return -10;
        let value = Math.max(-2, Math.min(2, suspicion[target] * 0.25));
        for (const [speaker, claims] of reports) {
            const opposed = claims.get(actor) === false;
            if (speaker === target && opposed) value += 5;
            if (claims.has(target)) value += (claims.get(target) ? 1 : -1) * (opposed ? -6 : 2);
        }
        for (const claims of obituaries.values()) {
            for (const [seat, wolf] of claims) {
                const voted = voteHistory.some(
                    (v) => v.voter === target && !v.electing && v.t === seat
                );
                if (voted) value += wolf ? -0.55 : 0.7;
            }
        }
        return value;
    }

    function deductions(level, masks) {
        const known = new Map(clues[actor]);
        if (roles[actor] === '女巫') {
            for (const seat of rescued) known.set(seat, false);
            if (phase === '女巫用药' && cure) known.set(knife, false);
        }
        if (exposed >= 0) known.set(exposed, false);
        for (const seat of revealed) known.set(seat, isWolf(roles[seat]));
        return readVillage({
            packs,
            patrol: patrol
                ? { masks, claims, privateLinks: roles[actor] === '巡夜人' ? links : null }
                : null,
            seats: roles.length,
            night,
            actor,
            role: roles[actor],
            known,
            reports,
            obituaries,
            nights,
            votes: level === 'easy' && !patrol ? [] : voteHistory,
            level
        });
    }

    function wolfPlan() {
        if (!statements.includes(phase)) return {};
        const rival = [...reports.keys()].some((i) => !isWolf(roles[i]) && alive[i]);
        const seer = night === 1 && (rival || Math.random() < 0.26);
        const keeper = eclipse && night === 2 && Math.random() < 0.33;
        return { seer, keeper };
    }

    function wolfScore({ kind, target: t }, level, plan) {
        const ally = isWolf(roles[t]);
        if (kind === '反击' || kind === '袭击') {
            if (ally) return -20;
            if (level === 'easy') return 1 + Math.random();
            if (level === 'hard' || kind === '反击') {
                if (reports.has(t) || claims.some((c) => c.speaker === t)) return 8 + Math.random();
                if (obituaries.has(t)) return 7;
                if (t === sheriff) return 6;
            }
            return Math.random() * 2 - suspicion[t] * 0.15;
        }
        if (kind === '假报为狼' || kind === '假报好人') {
            if (reports.has(actor) || obituaries.get(actor)?.has(t)) return -2;
            if (level !== 'easy') {
                const other = [...obituaries.keys()].some((j) => j !== actor && isWolf(roles[j]));
                if (other || (!obituaries.has(actor) && !plan.keeper)) return -1;
            }
            const contradiction = (kind === '假报为狼') !== ally;
            return contradiction ? Math.random() * 2.7 : 0.3;
        }
        if (kind === '假报查杀' || kind === '假报金水') {
            if (!plan.seer && !reports.has(actor)) return -3;
            if (obituaries.has(actor) || reports.get(actor)?.has(t)) return -3;
            if (reports.get(actor)?.size >= night) return -3;
            const other = [...reports.keys()].some(
                (i) => i !== actor && alive[i] && isWolf(roles[i])
            );
            if (other) return -3;
            return Math.random() * (kind === '假报金水' ? 2.6 : 2.8);
        }
        if (level === 'easy') {
            if (ally && kind === '投票') return -6;
            return Math.random() * 2;
        }
        if (ally) {
            // 同伴已受到多方质疑时有概率跟票，避免票型过早暴露整队。
            if (level === 'hard' && (kind === '投票' || kind === '质疑')) {
                if (suspicion[t] >= 1.2 && Math.random() < 0.45) return 8;
            }
            return kind === '信任' ? 1 : -6;
        }
        const doubt = pressure(t) + Math.random() * 1.6;
        return kind === '信任' ? -doubt : doubt;
    }

    function bestPartner(masks, reference) {
        const others = living().filter((j) => j !== actor);
        const seconds = patrolChoices(names, others, links, reference);
        let best = null;
        for (const { target } of seconds) {
            if (target == null) continue;
            const gain = pairInformation(masks, reference, target);
            if (!best || gain > best.gain) best = { target, gain };
        }
        return best;
    }

    function choose(options, level = 'medium') {
        const wolf = isWolf(roles[actor]);
        const masks = [];
        const chances = wolf ? null : deductions(level, masks);
        // 同分时沿用上一步说明中的配对，玩家改选其他席位仍可正常比对。
        if (actor === 0 && phase === '巡夜比对' && level === 'hard' && anchor !== null) {
            const preferred = bestPartner(masks, anchor);
            const pair = preferred && options.find((a) => a.target === preferred.target);
            if (pair && preferred.gain > 0) return pair;
        }
        const plan = wolf ? wolfPlan() : null;
        const forge =
            wolf &&
            patrol &&
            statements.includes(phase) &&
            !claims.some((c) => c.speaker !== actor && isWolf(roles[c.speaker])) &&
            (claims.some((c) => c.speaker === actor) || Math.random() < 0.28);
        return bestAction(options, (a) => {
            const t = a.target;
            if (a.kind === '参照' || a.kind === '比对') {
                if (level === 'easy') return 1 + Math.random();
                const value =
                    anchor === null
                        ? bestPartner(masks, t).gain
                        : pairInformation(masks, anchor, t);
                return value * 15 + Math.random() * 0.3;
            }
            if (a.kind === '报巡夜') {
                const repeated = claims.some(
                    (c) => c.speaker === actor && c.a === a.link.a && c.b === a.link.b
                );
                return repeated ? -1 : 9 + Number(!a.link.same);
            }
            if (a.kind === '假报巡夜') {
                if (!forge) return -4;
                const { a: left, b, same } = a.link;
                const mixed = isWolf(roles[left]) !== isWolf(roles[b]);
                // 将同伴与可信者捆绑，或让两位好人互相怀疑；只用狼队已知阵营。
                if (mixed && same) return 5 + Math.random();
                if (!mixed && !same && !isWolf(roles[left])) return 4 + Math.random();
                return Math.random();
            }
            if (a.kind === '上警') {
                if (['预言家', '巡夜人'].includes(roles[actor])) return 5;
                if (wolf) return living().find((i) => isWolf(roles[i])) === actor ? 3 : -1;
                return Math.random() * 2.4;
            }
            if (a.kind === '不上警') return 1.8;
            if (a.kind === '留警') return wolf || roles[actor] === '预言家' ? 3 : Math.random() * 2;
            if (a.kind === '退水') return 1;
            if (a.kind === '撕徽') return -4;
            if (['移交警徽', '选警长', '守护'].includes(a.kind)) {
                if (wolf && isWolf(roles[t])) return 20;
                if (level === 'easy') return Math.random() * 2;
                let value = wolf ? 1 - pressure(t) * 0.6 : 2 - 9 * chances[t];
                if (reports.has(t)) value += 2.4;
                if (patrol && claims.some((c) => c.speaker === t)) value += 1.1;
                if (t === sheriff) value += 1.5;
                if (t === actor) value += 1;
                if (level === 'hard' && a.kind === '守护' && t === exposed) value += 1.5;
                return value + Math.random();
            }
            if (a.kind === '顺序' || a.kind === '逆序') return Math.random();
            if (t == null) return -0.1;
            if (wolf) return wolfScore(a, level, plan);
            if (a.kind === '报墓讯') return obituaries.get(actor)?.has(t) ? -1 : 9;
            if (a.kind === '报查验') {
                if (!alive[t]) return 0.1;
                const known = clues[actor].get(t);
                if (reports.get(actor)?.has(t)) return known ? 5 : 0.5;
                return known ? 22 : 12;
            }
            if (a.kind === '解药') return 4;
            const risk = chances[t];
            if (a.kind === '毒药') return (risk - 0.51) * 10 + Math.random() * 0.3;
            if (a.kind === '开枪') return (risk - 0.39) * 10 + Math.random() * 0.3;
            if (a.kind === '查验') {
                const info = 1 - Math.abs(0.58 - risk);
                return 3 + info + Math.random() * 0.24;
            }
            const jitter = { hard: 1, medium: 1.45, easy: patrol ? 1.7 : 2 }[level];
            const doubt = (risk - 0.25) * 9 + Math.random() * jitter;
            if (a.kind === '投票') return doubt + suspicion[t] * 0.035;
            return a.kind === '信任' ? -doubt * 0.6 : doubt;
        });
    }

    function publicRole(i) {
        if (revealed.has(i)) return roles[i];
        if (i === exposed) return '白痴';
        return alive[i] ? '在场' : '已出局';
    }

    function view() {
        let secret = '';
        if (isWolf(roles[0]))
            secret = '狼队：' + names.filter((_, i) => isWolf(roles[i])).join('、');
        if (roles[0] === '预言家')
            secret = [...clues[0]]
                .map(([i, wolf]) => names[i] + '：' + (wolf ? '狼人' : '好人'))
                .join('　');
        if (roles[0] === '巡夜人') {
            const latest = links.at(-1);
            secret = latest ? '巡查 · ' + linkText(names, latest) : '每夜比对两位其他玩家的阵营';
            if (anchor !== null) secret = '已选 ' + names[anchor] + '，再选一席比对';
        }
        if (roles[0] === '守墓人') {
            const entries = [...clues[0]].map(
                ([i, wolf]) => names[i] + (wolf ? ' · 狼人' : ' · 好人')
            );
            secret = entries.length ? '墓讯 ' + entries.join('，') : '放逐后的夜里可获知阵营';
        }
        if (roles[0] === '女巫') secret = '解药 ' + Number(cure) + ' · 毒药 ' + Number(toxin);
        if (roles[0] === '守卫') {
            const last = phase === '守卫守护' ? previous : shield;
            secret = last === -1 ? '上次空守' : '上次守护 · ' + names[last];
        }
        if (roles[0] === '白痴' && exposed === 0) secret = '已翻牌 · 可发言，不能投票';
        const isNight = nightPhases.includes(phase) && !result;
        const publicCandidates = phase === '警长报名' ? [] : candidates;
        let objective = '';
        if (badge) objective = sheriff < 0 ? '警徽暂缺' : '警长 · ' + names[sheriff] + ' · 1.5 票';
        if (publicCandidates.length)
            objective = '候选 · ' + publicCandidates.map((i) => names[i]).join('、');
        if (patrol && actor === 0 && phase === '巡夜比对')
            objective =
                anchor === null ? '先选一席作参照' : '参照 · ' + names[anchor] + '，再选一席';
        let title = roles.length + ' 人';
        if (patrol) title = '双影夜巡';
        if (eclipse) title = '蚀月迷局';
        const team = isWolf(roles[0]) ? '狼人' : '好人';
        const won = result === team + '阵营胜利';
        let outcome = won ? 'win' : 'loss';
        if (result.startsWith('和局')) outcome = 'draw';
        return {
            ...log.display(),
            turn: isNight && actor !== 0 ? 1 : actor,
            night: isNight,
            edition: title + ' · ' + (badge ? '警长竞选' : '屠边局'),
            patrol: patrol
                ? {
                      privateLinks: roles[0] === '巡夜人' ? [...links] : [],
                      anchor: roles[0] === '巡夜人' ? anchor : null,
                      claims: [...claims]
                  }
                : null,
            exiles: eclipse ? graves.map((g) => ({ ...g })) : null,
            objective,
            sheriff,
            exposed,
            votes: [...voteHistory],
            candidates: [...publicCandidates],
            playerRole: roles[0],
            result,
            outcome: result && outcome,
            round: night,
            cols: roles.length,
            rows: 1,
            status:
                result || (isNight && actor !== 0 ? '夜间行动中' : names[actor] + ' · ' + phase),
            info: '你的身份：' + roles[0] + (alive[0] ? '' : ' · 已出局'),
            detail:
                secret +
                (actor === 0 && phase === '女巫用药' && cure ? '　今夜遇袭：' + names[knife] : ''),
            board: names.map((label, i) => ({
                label,
                side: 0,
                claims: Array.from(reports.get(i) ?? [], ([target, wolf]) => ({ target, wolf })),
                obituaries: Array.from(obituaries.get(i) ?? [], ([target, wolf]) => ({
                    target,
                    wolf
                })),
                inspection: clues[0].get(i),
                reference: patrol && roles[0] === '巡夜人' && anchor === i,
                badge: i === sheriff,
                candidate: publicCandidates.includes(i),
                active: actor === i && (!isNight || actor === 0),
                dead: !alive[i],
                sub:
                    result || !i || (isWolf(roles[0]) && isWolf(roles[i]))
                        ? roles[i]
                        : publicRole(i),
                note: i + 1 + ' 号席' + (i === sheriff ? ' · 警长' : '')
            }))
        };
    }
    nightStart();

    // 提示只引用自己的查验、已公开的证词和已完成的计票。
    function evidence(target) {
        if (target === exposed) return '对方已翻开白痴牌，身份确定为好人。';
        const accusations = [];
        const trust = [];
        for (const [speaker, claims] of reports) {
            if (speaker === target && claims.get(0) && !isWolf(roles[0]))
                return '对方报你是狼人，与你知道的身份冲突。';
            if (!claims.has(target)) continue;
            const list = claims.get(target) ? accusations : trust;
            list.push(names[speaker]);
        }
        if (accusations.length && trust.length)
            return accusations[0] + '报狼、' + trust[0] + '报好人，两份证词有冲突。';
        if (accusations.length)
            return accusations[0] + '报此人是狼人，请核对发言和票型，防止假报。';
        if (trust.length) return trust[0] + '报此人是好人，证词仍需核实。';
        const last = voteHistory.findLast((v) => v.voter === target && !v.electing);
        if (!last) return '';
        if (last.t == null) return '对方上次放逐时弃票，留意接下来的表态。';
        return '对方上次放逐投给了' + names[last.t] + '，可结合本轮发言判断。';
    }

    function patrolForecast(target) {
        const masks = [];
        deductions('hard', masks);
        const first = anchor ?? target;
        const second = anchor === null ? bestPartner(masks, first)?.target : target;
        if (second == null || !masks.length) return '本夜只比对两人的阵营，结果由你决定是否公开。';
        const count = matchingPairs(masks, first, second);
        const start = anchor === null ? '再选' + names[second] + '，' : '';
        if (!count || count === masks.length) {
            const known = count ? '同阵营' : '不同阵营';
            return start + '现有线索已能推断两人' + known + '，换一组更有价值。';
        }
        return (
            start +
            '按已知线索，狼队组合中有 ' +
            count +
            ' 种两人同阵营，' +
            (masks.length - count) +
            ' 种不同。比对可排除其中一组。'
        );
    }

    function explain({ kind, target }) {
        if (kind === '参照' || kind === '比对') return patrolForecast(target);
        if (kind === '报巡夜') return '公开一组真实线索，结合票型和身份对照判断。';
        if (kind === '假报巡夜') return '冒认巡夜人，用同阵营说法掩护队友，或让好人相互怀疑。';
        if (kind === '报墓讯') return '公开被放逐者的阵营，提醒大家回看他的放逐票。';
        if (kind === '假报为狼' || kind === '假报好人')
            return '以守墓人的身份发言，引导大家重看放逐票。注意和之前的发言保持一致。';
        if (kind === '反击') return '避开狼队同伴，优先带走公开提供查验或墓讯的玩家。';
        if (kind === '守护') return '可守自己，不能连续两夜守同一人。若女巫同救，守救均失效。';
        if (kind === '上警') return '利用竞选发言表明立场，争取警徽与最后发言权。';
        if (kind === '不上警' || kind === '退水') return '留在警下，对候选人保有投票权。';
        if (kind === '留警') return '继续争取警徽，候选人不参与本轮投票。';
        if (kind === '选警长' || kind === '移交警徽')
            return '选择可信的继任者，警长在放逐时拥有 1.5 票。';
        if (kind === '顺序' || kind === '逆序') return '选择发言方向，警长最后发言。';
        if (kind === '解药') return '救下今夜遇袭的玩家，保留场上人数。';
        if (kind === '毒药') return '发言与投票记录中存在疑点，谨慎使用唯一的毒药。';
        if (kind === '报查验') return '公开自己的查验结果，给同阵营提供线索。';
        if (kind === '假报金水') return '冒认预言家，声称目标是好人。留意其他人的公开查验。';
        if (kind === '假报查杀') return '尝试用假查验干扰好人的判断。';
        if (kind === '查验' && reports.has(target)) return '对方自称预言家，查验可核实其阵营。';
        if (kind === '查验') return '核实尚未查验的身份，为白天发言准备依据。';
        if (kind === '袭击' && claims.some((c) => c.speaker === target))
            return '这位玩家曾报巡夜结果，警惕留下更多比对线索。';
        if (kind === '袭击' && reports.has(target))
            return '优先袭击公开报过查验的玩家，阻止其继续提供线索。';
        if (kind === '袭击' && target === sheriff)
            return '警长掌握归票权和 1.5 票，注意警徽可能转交。';
        if (kind === '袭击') return '从狼队以外的玩家中选择夜间目标。';
        if (kind === '跳过') return '证据有限，这一轮先保留选择。';
        if (roles[0] === '巡夜人' && claims.some((c) => c.speaker === target))
            return '你是唯一的巡夜人。对方也公开过巡夜结果，必为冒认。';
        if (roles[0] === '守墓人') {
            if (obituaries.has(target)) return '你才是守墓人，对方也报过墓讯，留意其冒认身份。';
            const vote = voteHistory.findLast(
                (v) => v.voter === target && !v.electing && clues[0].has(v.t)
            );
            if (vote)
                return (
                    '墓讯显示，' +
                    names[target] +
                    '曾投给' +
                    (clues[0].get(vote.t) ? '狼队' : '好人') +
                    '的' +
                    names[vote.t] +
                    '，结合发言再判断。'
                );
        }
        if (clues[0].has(target))
            return clues[0].get(target) ? '你已查验出对方是狼人。' : '你已查验出对方是好人。';
        if (isWolf(roles[0])) return '结合狼队位置和公开发言，尽可能掩护队友。';
        return evidence(target) || '依据公开发言和票型推测，身份仍待核实。';
    }

    return { view, actions, play, choose, explain };
}
