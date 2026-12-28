import { consistentLinks } from './patrol.js';

// 标准配置有三分之一狼人。十二人局最多 495 种组合，仅在对局 Worker 中推演。
export function possiblePacks(seats) {
    const masks = [];

    function fill(first, left, mask) {
        if (!left) {
            masks.push(mask);
            return;
        }
        for (let i = first; i <= seats - left; i++) {
            fill(i + 1, left - 1, mask | (1 << i));
        }
    }

    fill(0, seats / 3, 0);
    return masks;
}

function wolf(mask, seat) {
    return (mask & (1 << seat)) !== 0;
}

// 预言家和守墓人各只有一位。普通人无法选择报验，狼队可以编造证词。
function consistent(mask, claims, owner, night) {
    let honest = owner;
    for (const [speaker, testimony] of claims) {
        if (wolf(mask, speaker)) continue;
        if (honest !== null && honest !== speaker) return false;
        if (testimony.size > night) return false;
        honest = speaker;
        for (const [seat, verdict] of testimony) {
            if (wolf(mask, seat) !== verdict) return false;
        }
    }
    return true;
}

// 夜里出局的可能是中毒者。票型只调整权重，不把站队当作已经查实的身份。
function publicWeight(mask, nights, votes, level) {
    let weight = 1;
    for (const fallen of nights) {
        if (fallen.length > 1) {
            if (fallen.every((t) => wolf(mask, t))) return 0;
        } else if (wolf(mask, fallen[0])) weight *= 0.14;
    }
    for (const { voter, t, electing } of votes) {
        if (t == null || !wolf(mask, voter)) continue;
        if (electing) weight *= wolf(mask, t) ? 1.06 : 1;
        else if (wolf(mask, t)) weight *= level === 'hard' ? 0.76 : 0.73;
    }
    return weight;
}

// 只接收该席可见的信息。没有其他席的真身份、未公布的投票、袭击对象或守护目标。
export function readVillage({
    packs,
    seats,
    night,
    actor,
    role,
    known,
    reports,
    obituaries,
    nights,
    votes,
    patrol,
    level
}) {
    const seer = role === '预言家' ? actor : null;
    const keeper = role === '守墓人' ? actor : null;
    const scores = Array(seats).fill(0);
    let total = 0;
    for (const mask of packs) {
        if (wolf(mask, actor)) continue;
        let mismatch = false;
        for (const [target, verdict] of known) {
            if (wolf(mask, target) !== verdict) {
                mismatch = true;
                break;
            }
        }
        if (mismatch || !consistent(mask, reports, seer, night)) continue;
        if (!consistent(mask, obituaries, keeper, night - 1)) continue;
        if (patrol) {
            const owner = role === '巡夜人' ? actor : null;
            if (!consistentLinks(mask, patrol.privateLinks, patrol.claims, owner)) continue;
        }
        let weight = publicWeight(mask, nights, votes, level);
        for (const speaker of reports.keys()) {
            if (obituaries.has(speaker) && !wolf(mask, speaker)) weight = 0;
        }
        if (patrol && weight > 0) patrol.masks.push(mask);
        for (let seat = 0; seat < seats; seat++) {
            if (wolf(mask, seat)) scores[seat] += weight;
        }
        total += weight;
    }
    if (!total) return scores.map((_, seat) => (known.has(seat) ? Number(known.get(seat)) : 1 / 3));
    return scores.map((score) => score / total);
}
