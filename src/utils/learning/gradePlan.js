import { shuffled } from '../games/session.js';
import { gradeBooks, difficulties } from '../../config/primaryMath.js';

// 用年级、主题和难度定位，调整课程顺序时保留原有记录。
export const gradeUnits = gradeBooks.map(({ name, lessons }, grade) =>
    lessons.map(({ title, tip, tasks }, lesson) =>
        tasks.map(([question, options, reason, visual], level) => ({
            key: [name, title, difficulties[level]].join('-'),
            grade,
            lesson,
            level,
            title,
            tip,
            question,
            options,
            reason,
            visual
        }))
    )
);

export const gradeTasks = gradeUnits.flat(2);

export function gradeRound(grade, level, stars) {
    const pool = gradeTasks.filter((task) => task.grade === grade && task.level === level);
    const picked = shuffled(pool);
    const learned = new Set(stars);
    return picked
        .sort((a, b) => Number(learned.has(a.key)) - Number(learned.has(b.key)))
        .slice(0, 5);
}

export function gradeVoice({ question, visual }, options) {
    let context = typeof visual === 'string' ? visual + '。' : '';
    if (Array.isArray(visual)) {
        const [kind, a, b, c, d] = visual;
        if (kind === 'groups') {
            const total = a * b + (c ?? 0);
            if (!question.startsWith(String(total))) context = '一共' + total + (d ?? '个') + '。';
        }
        if (kind === 'bridge' && !question.includes('＋')) context = a + '加' + b + '。';
        if (kind === 'break' && !question.includes('−')) context = a + '减' + b + '。';
        if (kind === 'column') context = a + c + b + '。';
        if (kind === 'order') context = a + '。';
        if (kind === 'blocks') context = '每排' + a + '块，共' + b + '排，高' + c + '层。';
        if (kind === 'compare') context = a + '⁄' + b + '和' + c + '⁄' + d + '。';
        if (kind === 'balance')
            context = (a === 1 ? '' : a) + '艾克斯' + (b ? '加' + b : '') + '等于' + c + '。';
        if (kind === 'place') context = visual[1].split('').join('、') + '。';
    }
    return mathSpeech(context + question + '。' + options.join('，'));
}

export function mathSpeech(text) {
    return text
        .replace(/(\d+)⁄(\d+)/g, '$2分之$1')
        .replace(/(\d+)%/g, '百分之$1')
        .replaceAll('∶', '比')
        .replaceAll('✓', '答对了。')
        .replaceAll('℃', '摄氏度')
        .replaceAll('×', '乘')
        .replaceAll('÷', '除以')
        .replace(/-(?=\d)/g, '负')
        .replace(/(^|[，。、 ])−(?=\d+℃)/g, '$1负')
        .replaceAll('−', '减')
        .replaceAll('＋', '加')
        .replaceAll('+', '加')
        .replaceAll('=', '等于')
        .replaceAll('?', '几');
}
