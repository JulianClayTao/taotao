import { action, alternatives } from './tasks.js';
import { pinyinKeys } from '../keyboard.js';
import { blends } from '../../../config/pinyin.js';
import { collections } from '../../../config/poetry.js';
import { tones, wordPairs } from '../../../config/wordPairs.js';

const initials = blends.map((card) => card.initial);
const endings = Object.values(wordPairs).map((pair) => pair[1]);
const poems = collections.flatMap((book) => book.poems);
const marks = ['\u0304', '\u0301', '\u030c', '\u0300'];

function wordInfo(card) {
    const { index, symbol, reading } = card;
    const [word, last] = wordPairs[symbol];
    const tone = marks.findIndex((mark) => reading.normalize('NFD').includes(mark));
    return { index, word, symbol, reading, last, tone };
}

export function soundTasks(level) {
    return blends.map((card) => {
        const info = wordInfo(card);
        const { index, word, last, reading, tone, symbol } = info;
        const whole = symbol === '狮';
        const wholeChoices = ['shī', 'sī', 'chī'];
        const [name, shape] = tones[tone];
        const steps = [
            action(
                name,
                tones.map((row) => row[0])
            )
        ];
        // 整体认读音节 shi 不拆成声母和韵母来拼。
        if (level === 1 && whole) steps.unshift(action(reading, wholeChoices));
        else if (level === 1)
            steps.unshift(
                alternatives(card.initial, initials, index),
                action(card.final, card.choices)
            );
        if (level === 2) {
            const choices = whole
                ? wholeChoices
                : card.choices.map((final) => card.initial + final);
            steps.unshift(action(reading, choices), alternatives(last, endings, index));
        }
        const prompts = [
            '看看调号，帮小鸟飞出正确的声调',
            '依次拼好声母、韵母，再选声调',
            '拼好两个音节，再选第一个字的声调'
        ];
        return {
            kind: 'sound',
            id: symbol,
            ...info,
            whole,
            steps,
            prompt: prompts[level],
            speech: level === 2 ? word : card.word,
            tip:
                level === 2
                    ? word + '读 ' + reading + ' ' + last + '。'
                    : symbol + '读 ' + reading + '，调号的走向是' + shape + '。',
            fact:
                word +
                '  ' +
                reading +
                ' ' +
                last +
                '。' +
                symbol +
                '是' +
                name +
                '，' +
                shape +
                '。'
        };
    });
}

export function mailTasks(level) {
    return blends.map((card) => {
        const info = wordInfo(card);
        const { symbol, word, reading, last } = info;
        const target = level ? word : symbol;
        const spelling = level ? reading + ' ' + last : reading;
        const keys = pinyinKeys(spelling.replace(' ', ''));
        const steps = [...keys].map((key) => action(key, [key]));
        return {
            kind: 'type',
            id: symbol,
            ...info,
            target,
            spelling,
            steps,
            prompt: ['看音节寄单字信', '连打两个音节，不用空格', '看词语，凭记忆打出两个音节'][
                level
            ],
            speech: target,
            tip: '拼音是 ' + spelling + '。不打声调，ü 用 V。',
            fact: target + ' 寄出啦！' + spelling + ' 对应 ' + keys + '。'
        };
    });
}

export function verseTasks(level) {
    const result = [];
    for (const [poemIndex, poem] of poems.entries()) {
        for (const [line, text] of poem.lines.entries()) {
            const chars = [...text.replace(/[，。？！、；]/g, '')];
            const pick = (poemIndex + line) % chars.length;
            let blanks = [pick];
            if (level === 1) blanks = [pick, (pick + 2) % chars.length].sort((a, b) => a - b);
            if (level === 2) blanks = chars.map((_, i) => i);
            const pool = [...poem.lines.join('').replace(/[，。？！、；]/g, '')];
            // 叠字句仍保留可选字，像“鹅鹅鹅”可以反复点同一个字。
            const unique = [...new Set(chars)];
            const choices = [...new Set([...unique, ...pool])].slice(0, Math.max(4, unique.length));
            const steps = blanks.map((i) =>
                level === 2 ? action(chars[i], choices) : alternatives(chars[i], pool, i + line, 4)
            );
            result.push({
                kind: 'verse',
                id: poem.scene + '-' + line,
                poem,
                line,
                chars,
                blanks,
                steps,
                prompt: [
                    '找回诗句里藏起来的字',
                    '看画意，依次补上两个字',
                    '按顺序点字，把诗句拼完整'
                ][level],
                speech: poem.notes[line],
                tip: '读一读。' + text,
                fact: text + ' ' + poem.notes[line]
            });
        }
    }
    // 一关里先遇见不同的诗，再回到同一首的下一句。
    return result.sort((a, b) => a.line - b.line);
}
