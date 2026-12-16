function storageKey(course) {
    return 'taotao.learn.lesson.v1.' + course;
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
    for (const { id, keys, review } of chapters) {
        const saved = data?.sections?.[id];
        const stars = Array.isArray(saved?.stars) ? new Set(saved.stars) : new Set();
        const at = keys.includes(saved?.at) ? saved.at : keys[0];
        const limit = Math.max(keys.indexOf(at), keys.indexOf(saved?.reached));
        sections[id] = { at, reached: keys[limit], stars: keys.filter((key) => stars.has(key)) };
        if (review) {
            const pending = new Set(Array.isArray(saved?.review) ? saved.review : []);
            sections[id].review = keys.filter((key) => pending.has(key));
        }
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
