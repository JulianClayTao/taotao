// 巡夜人的私下巡查和白天所有人的说法分开保存。公开数据不包含真伪标记。
function samePair(link, a, b) {
    return (link.a === a && link.b === b) || (link.b === a && link.a === b);
}

export function linkText(names, { a, b, same }) {
    return names[a] + '与' + names[b] + (same ? '同阵营' : '不同阵营');
}

export function patrolChoices(names, others, privateLinks, anchor) {
    const choices = [];
    for (const target of others) {
        if (anchor === null) {
            const possible = others.some(
                (i) => i !== target && !privateLinks.some((link) => samePair(link, i, target))
            );
            if (possible)
                choices.push({ kind: '参照', target, label: '选作参照 · ' + names[target] });
        } else if (
            target !== anchor &&
            !privateLinks.some((link) => samePair(link, anchor, target))
        ) {
            choices.push({
                kind: '比对',
                target,
                label: '比对 · ' + names[anchor] + '与' + names[target]
            });
        }
    }
    choices.push({ kind: '跳过', label: '本夜不巡查' });
    return choices;
}

export function testimony(names, others, links, claims, actor, night, pretend) {
    if (!pretend) {
        return links.map((link) => ({
            kind: '报巡夜',
            target: link.b,
            link,
            label: '报巡夜 · ' + linkText(names, link)
        }));
    }
    // 狼人可以选任意两个存活的其他席位。按第一个席位筛选时仍能指定另一人。
    const reported = claims.filter((c) => c.speaker === actor);
    if (reported.length >= night) return [];
    const choices = [];
    for (const a of others) {
        for (const b of others) {
            if (b <= a || reported.some((link) => samePair(link, a, b))) continue;
            for (const same of [false, true]) {
                const link = { a, b, same };
                choices.push({
                    kind: '假报巡夜',
                    target: a,
                    link,
                    label: '假报 · ' + linkText(names, link)
                });
            }
        }
    }
    return choices;
}

export function consistentLinks(mask, privateLinks, claims, owner) {
    const wolf = (i) => (mask & (1 << i)) !== 0;
    const matches = ({ a, b, same }) => (wolf(a) === wolf(b)) === same;
    if (privateLinks && !privateLinks.every(matches)) return false;
    // 好人只有巡夜人可以报结果，其他报验者一定在狼队。
    let honest = owner;
    for (const claim of claims) {
        if (wolf(claim.speaker)) continue;
        if (honest !== null && honest !== claim.speaker) return false;
        honest = claim.speaker;
        if (!matches(claim)) return false;
    }
    return true;
}

// 只串联已实际查证的私密记录。公开发言含伪证，不能混入传递推理。
export function inferLinks(links) {
    const network = new Map();
    for (const { a, b, same } of links) {
        if (!network.has(a)) network.set(a, new Map());
        if (!network.has(b)) network.set(b, new Map());
        network.get(a).set(b, same);
        network.get(b).set(a, same);
    }
    const inferred = [];
    for (const [start, known] of network) {
        const queue = [start];
        const seen = new Map([[start, true]]);
        for (const seat of queue) {
            for (const [other, same] of network.get(seat)) {
                if (seen.has(other)) continue;
                const matches = seen.get(seat) === same;
                seen.set(other, matches);
                queue.push(other);
                if (other > start && !known.has(other))
                    inferred.push({ a: start, b: other, same: matches });
            }
        }
    }
    return inferred;
}

// 选能把候选狼队组合分得最开的比对。若所有剩余组合都给出相同答案，再查一次没有信息收益。
export function matchingPairs(masks, a, b) {
    let same = 0;
    for (const mask of masks) {
        if (((mask >> a) & 1) === ((mask >> b) & 1)) same++;
    }
    return same;
}

export function pairInformation(masks, a, b) {
    if (!masks.length) return 0;
    const same = matchingPairs(masks, a, b);
    return Math.min(same, masks.length - same) / masks.length;
}
