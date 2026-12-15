import { ref, watch, computed, reactive } from 'vue';

import { recordStudy } from '@/services/learning/studyLog';
import { readLesson, saveLesson } from '@/services/learning/lessonLog';

export function useLessonProgress(course, chapters) {
    const { progress, available } = readLesson(course, chapters);
    const book = reactive(progress);
    const saved = ref(available);
    const section = computed(() => book.sections[book.active]);
    const chapter = computed(() => chapters.find((item) => item.id === book.active));
    const position = computed(() => chapter.value.keys.indexOf(section.value.at));

    watch(
        book,
        () => {
            saved.value = saveLesson(course, book);
        },
        { flush: 'pre' }
    );

    const progressAction = {
        open(id, key) {
            if (!Object.hasOwn(book.sections, id)) return;
            book.active = id;
            const { keys } = chapter.value;
            if (!keys.includes(key)) return;
            const entry = section.value;
            entry.at = key;
            if (position.value > keys.indexOf(entry.reached)) entry.reached = key;
        },

        retry(key = section.value.at) {
            recordStudy(course, book.active + '-' + key, 'retry');
        },

        earn(key = section.value.at) {
            if (!chapter.value.keys.includes(key)) return;
            recordStudy(course, book.active + '-' + key, 'completed');
            const { stars } = section.value;
            if (!stars.includes(key)) stars.push(key);
        }
    };

    return { book, section, chapter, position, saved, progressAction };
}
