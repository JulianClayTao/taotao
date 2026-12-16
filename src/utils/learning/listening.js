import { shuffled } from '../games/session.js';
import { english } from '../../config/curriculum/english.js';

// 句子是年级内的唯一标识。同一题只用本场景的译文作选项。
export const listeningBooks = english.map((units, grade) => {
    const cards = units.flatMap((unit) =>
        unit.cards.map(([line, meaning]) => ({
            title: unit.title,
            line,
            meaning,
            choices: unit.cards.map((pair) => pair[1])
        }))
    );
    return {
        id: String(grade),
        cards,
        keys: cards.map((card) => card.line),
        restore(keys, saved) {
            const pending = new Set(Array.isArray(saved?.pending) ? saved.pending : []);
            return { pending: keys.filter((key) => pending.has(key)) };
        }
    };
});

export function listeningRound(cards, section, topic, mode) {
    if (mode === 'lesson') return shuffled(cards.filter((card) => card.title === topic));
    if (mode === 'retry')
        return shuffled(cards.filter((card) => section.pending.includes(card.line))).slice(0, 5);
    // 混合练习优先还没独立听出来的句子，再补足五句。
    const known = new Set(section.stars);
    const fresh = shuffled(cards.filter((card) => !known.has(card.line)));
    const familiar = shuffled(cards.filter((card) => known.has(card.line)));
    return [...fresh, ...familiar].slice(0, 5);
}

export function markListening(section, line, independent) {
    const index = section.pending.indexOf(line);
    if (independent) {
        if (index >= 0) section.pending.splice(index, 1);
    } else if (index < 0) section.pending.push(line);
}
