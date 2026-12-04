import { journal, shuffled, bestAction } from '../../utils/games/session.js';

const names = ['你', '青栀', '夜航', '小满', '山岚', '阿澈', '白露', '星野', '北辰'];
export function createGame() {
    const roles = shuffled([
        '狼人',
        '狼人',
        '狼人',
        '预言家',
        '女巫',
        '猎人',
        '平民',
        '平民',
        '平民'
    ]);
    const alive = roles.map(() => true),
        clues = roles.map(() => new Map()),
        suspicion = roles.map(() => 0);
    const log = journal();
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
    const living = () => names.map((_, i) => i).filter((i) => alive[i]);

    function victory() {
        const team = living().map((i) => roles[i]);
        if (!team.includes('狼人')) result = '好人阵营胜利';
        else if (!team.includes('平民') || team.every((r) => ['狼人', '平民'].includes(r)))
            result = '狼人阵营胜利';
        return !!result;
    }

    function moveQueue() {
        actor = queue.shift();
    }

    function nightStart() {
        night++;
        knife = -1;
        poison = -1;
        saved = false;
        phase = '狼队行动';
        const wolves = living().filter((i) => roles[i] === '狼人');
        actor = wolves.includes(0) ? 0 : wolves[(night - 1) % wolves.length];
        log.record('第 ' + night + ' 夜 · 天黑请闭眼', null, '夜幕');
    }

    function seer() {
        actor = living().find((i) => roles[i] === '预言家');
        if (actor === undefined) witch();
        else phase = '预言家查验';
    }

    function witch() {
        actor = living().find((i) => roles[i] === '女巫');
        if (actor === undefined || (!cure && !toxin)) dawn();
        else phase = '女巫用药';
    }

    function speeches() {
        phase = '白天发言';
        queue = living();
        moveQueue();
        log.record('进入白天，按座号发言', null, '破晓');
    }

    function eliminate(ids, poisoned, after) {
        const dead = [...new Set(ids)].filter((i) => i >= 0 && alive[i]);
        dead.forEach((i) => {
            alive[i] = false;
        });
        log.record(
            dead.length ? dead.map((i) => names[i]).join('、') + ' 出局' : '昨夜平安',
            dead[0] ?? null,
            dead.length ? '出局' : '平安'
        );
        const hunter = dead.find((i) => roles[i] === '猎人' && i !== poisoned);
        if (hunter !== undefined) {
            actor = hunter;
            phase = '猎人开枪';
            nextPhase = after;
            return;
        }
        if (!victory()) {
            if (after === '白天') speeches();
            else nightStart();
        }
    }

    function dawn() {
        eliminate([saved ? -1 : knife, poison], poison, '白天');
    }

    function voting(tied) {
        phase = tied ? '平票复投' : '放逐投票';
        revote = !!tied;
        nominees = tied ?? living();
        ballots = [];
        queue = living().filter((i) => !revote || !nominees.includes(i));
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
        if (phase === '狼队行动')
            targets(
                '袭击',
                others.filter((i) => roles[i] !== '狼人')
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
        if (phase === '猎人开枪') {
            targets('开枪', others);
            choices.push({ label: '放下猎枪', kind: '跳过' });
        }
        if (phase === '白天发言') {
            targets('质疑', others);
            targets('信任', others);
            if (roles[actor] === '预言家') {
                for (const [i] of clues[actor]) targets('报查验', [i]);
            }
            if (roles[actor] === '狼人')
                targets(
                    '假报查杀',
                    others.filter((i) => roles[i] !== '狼人')
                );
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

    function play(a) {
        const t = a.target;
        if (phase === '狼队行动') {
            knife = t;
            seer();
            return;
        }
        if (phase === '预言家查验') {
            if (t !== undefined) clues[actor].set(t, roles[t] === '狼人');
            witch();
            return;
        }
        if (phase === '女巫用药') {
            if (a.kind === '解药') {
                saved = true;
                cure = false;
            }
            if (a.kind === '毒药') {
                poison = t;
                toxin = false;
            }
            dawn();
            return;
        }
        if (phase === '猎人开枪') {
            if (t !== undefined) {
                alive[t] = false;
                log.record(names[actor] + ' 亮明猎人，带走 ' + names[t], t, '枪响');
            }
            if (!victory()) {
                if (nextPhase === '白天') speeches();
                else nightStart();
            }
            return;
        }
        if (phase === '白天发言') {
            let statement = '暂时观望。';
            if (a.kind === '质疑') {
                suspicion[t] += 0.6;
                statement = '我怀疑' + names[t] + '。';
            }
            if (a.kind === '信任') {
                suspicion[t] -= 0.4;
                statement = '我倾向相信' + names[t] + '。';
            }
            if (a.kind === '报查验' || a.kind === '假报查杀') {
                const wolf = a.kind === '假报查杀' || clues[actor].get(t);
                if (!reports.has(actor)) reports.set(actor, new Map());
                reports.get(actor).set(t, wolf);
                statement = '我报预言家，' + names[t] + (wolf ? '是狼人。' : '是好人。');
            }
            log.record(names[actor] + '：' + statement, actor, '发言');
            if (queue.length) moveQueue();
            else voting();
            return;
        }
        ballots.push({ voter: actor, t });
        if (queue.length) {
            moveQueue();
            return;
        }
        voteHistory.push(...ballots);
        const lastVote = ballots
            .map((b) => names[b.voter] + '→' + (names[b.t] ?? '弃票'))
            .join('　');
        log.record(lastVote, null, '计票');
        const counts = nominees.map((i) => ballots.filter((b) => b.t === i).length),
            max = Math.max(...counts);
        const tied = nominees.filter((_, i) => counts[i] === max);
        if (max && tied.length === 1) eliminate(tied, -1, '夜晚');
        else if (max && !revote) voting(tied);
        else {
            log.record('无人被放逐');
            nightStart();
        }
    }

    // 每人只用自己的身份、查验及公开发言判断证词。被诬指的村民能直接识破假预言家。
    function assess(target) {
        if (target === undefined) return 0;
        const knowledge = clues[actor];
        if (knowledge.has(target)) return knowledge.get(target) ? 10 : -10;
        let value = Math.max(-2, Math.min(2, suspicion[target] * 0.25));
        for (const [speaker, claims] of reports) {
            let credibility = 1;
            if (roles[actor] === '预言家' && speaker !== actor) credibility = -3;
            for (const [seat, wolf] of claims) {
                const known = seat === actor ? roles[actor] === '狼人' : knowledge.get(seat);
                if (known === undefined) continue;
                if (known !== wolf) {
                    credibility = -3;
                    break;
                }
                credibility += 0.7;
            }
            if (speaker === target && credibility < 0) value += 5;
            if (claims.has(target)) value += (claims.get(target) ? 1 : -1) * credibility * 2;
        }
        return value;
    }

    function choose(options, level = 'medium') {
        return bestAction(options, (a) => {
            const t = a.target,
                known = clues[actor].get(t);
            if (level === 'easy') {
                if (a.kind === '解药') return 3;
                if (a.kind === '查验' || a.kind === '报查验') return 3 + Math.random();
                if (roles[actor] === '狼人' && roles[t] === '狼人' && a.kind === '投票') return -6;
                return Math.random() * 2;
            }
            let distrust = assess(t) + Math.random() * 1.6;
            if (level === 'hard') {
                for (const vote of voteHistory) {
                    if (vote.voter !== t || vote.t === undefined) continue;
                    const evidence = clues[actor].get(vote.t);
                    if (evidence === true) distrust -= 1;
                    if (evidence === false) distrust += 0.8;
                    if (vote.t === actor && roles[actor] !== '狼人') distrust += 0.25;
                }
                if (phase === '狼队行动' && reports.has(t)) return 6 + Math.random();
                if (a.kind === '查验' && reports.has(t)) return 7 + distrust * 0.15;
                if (a.kind === '毒药' && distrust < 2.5) return -6;
            }
            if (phase === '狼队行动') return Math.random() * 2 - suspicion[t] * 0.15;
            if (a.kind === '查验') return 4 + distrust * 0.25;
            if (a.kind === '解药') return 4;
            if (a.kind === '毒药') return distrust - 2.8;
            if (a.kind === '报查验') return alive[t] ? (known ? 22 : 12) : 0.1;
            if (a.kind === '假报查杀') {
                const otherClaimant = [...reports.keys()].some(
                    (i) => i !== actor && alive[i] && roles[i] === '狼人'
                );
                if (otherClaimant) return -3;
                return Math.random() * 2.8;
            }
            if (t === undefined) return -0.1;
            if (roles[actor] === '狼人' && roles[t] === '狼人') return a.kind === '信任' ? 1 : -6;
            return a.kind === '信任' ? -distrust : distrust;
        });
    }

    function publicRole(i) {
        return alive[i] ? '在场' : '已出局';
    }

    function view() {
        let secret = '';
        if (roles[0] === '狼人')
            secret = '狼队：' + names.filter((_, i) => roles[i] === '狼人').join('、');
        if (roles[0] === '预言家')
            secret = [...clues[0]]
                .map(([i, wolf]) => names[i] + '：' + (wolf ? '狼人' : '好人'))
                .join('　');
        if (roles[0] === '女巫') secret = '解药 ' + Number(cure) + ' · 毒药 ' + Number(toxin);
        const isNight = ['狼队行动', '预言家查验', '女巫用药'].includes(phase);
        return {
            ...log.display(),
            turn: isNight && actor !== 0 ? 1 : actor,
            night: isNight,
            result,
            round: night,
            cols: 9,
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
                active: actor === i && (!isNight || actor === 0),
                dead: !alive[i],
                sub:
                    result || !i || (roles[0] === '狼人' && roles[i] === '狼人')
                        ? roles[i]
                        : publicRole(i),
                note: i + 1 + ' 号席'
            }))
        };
    }
    nightStart();
    return { view, actions, play, choose };
}
