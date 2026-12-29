// 首次打开参考书架年级，已有进度时由课程存档恢复原来的玩法、难度和关卡。
export function exploreChapters(modes, year) {
    let first = 0;
    if (year >= 5) first = 2;
    else if (year >= 2) first = 1;
    const groups = [];
    for (let i = 0; i < 3; i++) {
        const level = (first + i) % 3;
        for (const mode of modes) {
            const tasks = mode.rounds[level];
            groups.push({
                id: mode.id + '-' + level,
                mode: mode.id,
                title: mode.title,
                action: mode.action,
                guide: mode.guide,
                level,
                tasks,
                keys: tasks.map((task) => task.title)
            });
        }
    }
    return groups;
}
