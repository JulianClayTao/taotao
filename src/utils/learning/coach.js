import { chapters, missions, lessonsPerChapter } from '../../config/coding.js';

export function firstSteps(blocks) {
    const first = blocks.findIndex((block) => block !== 3);
    if (first >= 0) return { text: '点第 ' + (first + 1) + ' 块，把方向换成向右。', edit: first };
    if (blocks.length > 3) return { text: '已经走过头了，点撤销，留下三支箭头。', undo: true };
    const hints = [
        '先点亮起的右箭头，让小兔走一格。',
        '再点一次向右，就能采到胡萝卜。',
        '还差一步。再点一次向右，走到小屋。'
    ];
    if (blocks.length === 3) return { text: '三块都排好啦！点运行，看小兔照着走。', run: true };
    return { text: hints[blocks.length], right: true };
}

export function chapterCounts(stars) {
    return chapters.map(
        (_, i) => stars.filter((n) => Math.floor(n / lessonsPerChapter) === i).length
    );
}

// 只用本机日历日，跨午夜切换；离线不受时区偏移影响。
export function calendarDay(date = new Date()) {
    return Math.floor(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86400000);
}

export function practiceList(book) {
    return missions
        .map((_, i) => i)
        .filter((i) => book.practice[i] > 0)
        .sort((a, b) => book.practice[b] - book.practice[a] || a - b);
}

export function dailyLevel(day) {
    return Math.abs(day * 17) % missions.length;
}

export function recordAttempt(book, index, success, day) {
    if (!missions[index]) return;
    book.attempts[index] = (book.attempts[index] ?? 0) + 1;
    if (!success) {
        book.practice[index] = (book.practice[index] ?? 0) + 1;
        return;
    }
    delete book.practice[index];
    if (index === dailyLevel(day)) book.daily = day;
    if (!book.days.includes(day)) book.days = [...book.days, day].slice(-31);
}
