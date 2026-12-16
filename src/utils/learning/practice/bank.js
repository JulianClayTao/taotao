import { earlyYears } from './earlyYears.js';
import { fifthGrade } from './fifthGrade.js';
import { firstGrade } from './firstGrade.js';
import { sixthGrade } from './sixthGrade.js';
import { thirdGrade } from './thirdGrade.js';
import { fourthGrade } from './fourthGrade.js';
import { secondGrade } from './secondGrade.js';
import { shuffled } from '../../games/session.js';

export const variantCount = 20;
const generators = [
    earlyYears,
    firstGrade,
    secondGrade,
    thirdGrade,
    fourthGrade,
    fifthGrade,
    sixthGrade
];

// 例题沿用原始 key。练习题只额外保存题号，回看时用同一规则还原题图和计算过程。
export function practiceItem(base, index) {
    const make = generators[base.grade][base.title];
    return { ...base, ...make(base.level, index), index, reviewId: base.key + '#' + index };
}

function validIndex(n) {
    return Number.isInteger(n) && n >= 0 && n < variantCount;
}

export function resolveReview(id, lessons) {
    if (typeof id !== 'string') return;
    const [key, number] = id.split('#');
    const base = lessons.get(key);
    if (!base) return;
    if (id === key) return base;
    const n = Number(number);
    if (validIndex(n) && id === key + '#' + n) return practiceItem(base, n);
}

// 只记录各个难度最近呈现的题号。同一轮不重样，全部见过后从最久没有练过的一批中抽。
export function practiceSet(base, draws, count = 10) {
    const recent = draws[base.key] ?? [];
    const unseen = Array.from({ length: variantCount }, (_, i) => i).filter(
        (i) => !recent.includes(i)
    );
    const older = recent.slice(
        0,
        Math.max(count - unseen.length, recent.length - Math.max(5, count))
    );
    const pick = [...shuffled(unseen), ...shuffled(older)].slice(0, count);
    return pick.map((index) => practiceItem(base, index));
}

export function rememberDraw(draws, key, index) {
    const earlier = draws[key] ?? [];
    draws[key] = [...earlier.filter((value) => value !== index), index];
}

function restoreDraws(keys, saved) {
    const draws = {};
    for (const key of keys) {
        const list = saved?.[key];
        if (Array.isArray(list)) draws[key] = [...new Set(list.filter(validIndex))];
    }
    return draws;
}

export function restorePractice(keys, saved) {
    const allowed = new Set(keys);
    const old = Array.isArray(saved?.review) ? saved.review : [];
    const review = new Set();
    for (const id of old) {
        if (typeof id !== 'string') continue;
        const [key, n] = id.split('#');
        if (!allowed.has(key)) continue;
        if (id === key || (validIndex(Number(n)) && id === key + '#' + Number(n))) review.add(id);
    }
    return { review: [...review], draws: restoreDraws(keys, saved?.draws) };
}
