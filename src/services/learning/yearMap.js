import { readLesson } from './lessonLog.js';
import { gradeCourse } from '../../config/primaryMath.js';
import { paths, years, lessonLink } from '../../config/curriculum/paths.js';
import { gradeUnits } from '../../utils/learning/gradePlan.js';
import { dueTitles, routeYears } from '../../utils/learning/curriculum.js';
import { mathReviewLabel } from '../../utils/learning/studyRoute.js';
import { journeys, audienceQuestions } from '../../config/curriculum/journeys.js';
import { variantCount, restorePractice } from '../../utils/learning/practice/bank.js';

function mathGroup(year) {
    const units = gradeUnits[year];
    const keys = units.flat().map((task) => task.key);
    const { progress, available } = readLesson('numbers', [
        { id: gradeCourse, keys, restore: restorePractice }
    ]);
    const section = progress.sections[gradeCourse];
    const lessons = units.map((tasks) => {
        const title = tasks[0].title;
        const earned = tasks
            .filter((task) => section.stars.includes(task.key))
            .map((task) => task.key);
        const next = tasks.find((task) => !section.stars.includes(task.key)) ?? tasks[0];
        const keys = new Set(tasks.map((task) => task.key));
        const retry = section.review.filter((key) => keys.has(key.split('#')[0]));
        const review = retry.map((key) => ({
            title,
            detail: mathReviewLabel(key),
            link: lessonLink('numbers', year, key, 'review')
        }));
        return {
            title,
            done: earned.length > 0,
            levels: [...keys],
            variantCount,
            earned,
            guide: next.tip,
            detail: '★ ' + earned.length + ' / 3',
            link: lessonLink('numbers', year, next.key),
            review
        };
    });
    return { id: 'numbers', name: '数学', lessons, available };
}

function courseGroup(path, year, day) {
    const chapter = routeYears(path.id)[year];
    const { progress, available } = readLesson(path.id, [chapter]);
    const section = progress.sections[chapter.id];
    const canReview = !['projects', 'art'].includes(path.id);
    const due = new Set(dueTitles(section, day));
    const lessons = chapter.keys.map((title, index) => {
        const record = section.records[title] || {};
        const unit = chapter.units[index];
        const link = lessonLink(path.id, year, title, record.scratch ? 'work' : undefined);
        const done = section.stars.includes(title);
        const review = [];
        if (canReview && due.has(title)) {
            const detail = record.stage === 0 ? '上次用过提示或答错' : '到了回顾时间';
            review.push({
                title,
                detail,
                due: record.due,
                link: lessonLink(path.id, year, title, 'review')
            });
        }
        const work =
            record.note?.trim() ||
            record.writing ||
            record.lines?.length ||
            record.garden ||
            record.tune ||
            record.draft ||
            record.evidence?.length;
        let detail = done ? '已完成' : '试一试';
        if (!done && (work || record.checks)) detail = '接着做';
        const nextDue = canReview && record.stage && record.due > day ? record.due : null;
        if (nextDue) detail = nextDue - day + ' 天后复习';
        if (record.scratch) detail = '接着创作';
        return {
            title,
            done,
            detail,
            link,
            review,
            nextDue,
            loom: unit.kind === 'loom' ? unit.pattern : undefined,
            work: work ? record : null,
            guide: unit.guide,
            island: unit.lab === 'reservoir' || !!unit.park,
            hasSketch: !!record.scratch,
            inProgress: !!record.scratch || (!done && !!(work || record.checks)),
            cards: unit.cards,
            score: unit.score
        };
    });
    return { id: path.id, name: path.name, lessons, available };
}

// 只读现有存档，地图不另存完成状态。数学同一主题的三档难度合计为一课。
export function yearMap(year, day) {
    const groups = paths.map((path) => courseGroup(path, year, day));
    groups.splice(2, 0, mathGroup(year));
    const reviews = [];
    const works = [];
    let upcoming = null;
    let done = 0;
    let total = 0;
    for (const group of groups) {
        group.done = group.lessons.filter((lesson) => lesson.done).length;
        done += group.done;
        total += group.lessons.length;
        for (const lesson of group.lessons) {
            for (const item of lesson.review) reviews.push({ ...item, name: group.name });
            if (lesson.nextDue && (!upcoming || lesson.nextDue < upcoming.day)) {
                upcoming = { day: lesson.nextDue, name: group.name, title: lesson.title };
            }
            if (lesson.work) {
                const link = lessonLink(group.id, year, lesson.title, 'work');
                works.push({ name: group.name, title: lesson.title, record: lesson.work, link });
            }
        }
    }
    reviews.sort((a, b) => (a.due ?? day) - (b.due ?? day));
    const stations = journeys[year].map(([id, title, tip], index) => {
        const group = groups.find((g) => g.id === id);
        const lesson = group.lessons.find((item) => item.title === title);
        const link = { name: id, query: { year: String(year), trip: String(index) } };
        return {
            title,
            tip,
            link,
            name: group.name,
            done: lesson.done,
            question: audienceQuestions[year][index],
            work: lesson.work,
            cards: lesson.cards,
            score: lesson.score
        };
    });
    return {
        year,
        day,
        name: years[year],
        groups,
        reviews,
        upcoming,
        works,
        stations,
        island: groups.flatMap((group) => group.lessons.filter((item) => item.island)),
        done,
        total,
        available: groups.every((group) => group.available)
    };
}
