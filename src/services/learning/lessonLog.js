function storageKey(course) {
    return 'taotao.learn.lesson.v1.' + course;
}

// 目录只需查询某个年级的进度，不加载整本教材。
export function readYearStars(course, year) {
    try {
        const book = JSON.parse(localStorage.getItem(storageKey(course)));
        const stars = book?.sections?.[year]?.stars;
        return Array.isArray(stars) ? stars : [];
    } catch {
        return [];
    }
}

export function readLesson(course, chapters) {
    let data;
    let available = true;
    try {
        data = JSON.parse(localStorage.getItem(storageKey(course)));
    } catch {
        available = false;
    }

    // 课程会增删、重排，按当前教材中的题目标识恢复，丢弃旧题与重复星星。
    const sections = {};
    for (const { id, keys, restore } of chapters) {
        const saved = data?.sections?.[id];
        const stars = Array.isArray(saved?.stars) ? new Set(saved.stars) : new Set();
        const at = keys.includes(saved?.at) ? saved.at : keys[0];
        const limit = Math.max(keys.indexOf(at), keys.indexOf(saved?.reached));
        sections[id] = { at, reached: keys[limit], stars: keys.filter((key) => stars.has(key)) };
        if (restore) Object.assign(sections[id], restore(keys, saved));
    }
    const active = chapters.some((item) => item.id === data?.active) ? data.active : chapters[0].id;
    return { available, progress: { active, sections } };
}

export function saveLesson(course, progress) {
    try {
        localStorage.setItem(storageKey(course), JSON.stringify(progress));
        return true;
    } catch {
        return false;
    }
}
