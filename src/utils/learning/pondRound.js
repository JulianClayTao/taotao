import { shuffled } from '../games/session.js';

export function pondRound(adding, level, first = false) {
    const max = level === 0 ? 5 : 10;
    const missing = level === 2;
    const bound = adding ? max - 1 : max;
    let start = 1 + Math.floor(Math.random() * bound);
    if (first) start = adding ? 2 : 4;
    const limit = adding ? max - start : start;
    const change = first ? 1 : 1 + Math.floor(Math.random() * limit);
    const result = adding ? start + change : start - change;
    const answer = missing ? change : result;
    // 猜变化时至少有一只小鸭在游动，点数量时允许游走后剩零只。
    const pool = Array.from({ length: max + 1 }, (_, i) => i).filter(
        (n) => n !== answer && (!missing || n > 0)
    );
    const choices = shuffled([answer, ...shuffled(pool).slice(0, 2)]);
    return { start, change, result, answer, choices };
}
