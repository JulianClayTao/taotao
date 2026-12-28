import { featuredMoments } from '../../config/arcadeModes.js';

// cursor 是已落地的步数，决策点则是轮到本人之前的下标。悔棋后不能读到重做分支。
export function findDecision(record, start, direction) {
    if (direction !== -1 && direction !== 1) return -1;
    for (let i = start; i >= 0 && i < record.cursor; i += direction) {
        if (record.steps[i].by !== 'bot') return i;
    }
    return -1;
}

export function replayMoments(record) {
    const items = [];
    for (let i = 0; i < record.cursor; i++) {
        const { moment } = record.steps[i];
        if (moment) items.push({ cursor: i + 1, moment });
    }
    return items;
}

// 结算只选已公开的事件。回看定位到事情发生后，试走定位到当时玩家最近一次能行动的位置。
export function reviewScenes(record) {
    if (!record.cursor) return [];
    const preferred = featuredMoments[record.id];
    const scenes = replayMoments(record);
    if (scenes.at(-1)?.cursor !== record.cursor) {
        scenes.push({ cursor: record.cursor, moment: '终局' });
    }
    // 逐步找出事件前最近一次自主决策，避免身份局长夜反复回扫同一段记录。
    let origin = -1;
    let next = 0;
    for (const scene of scenes) {
        while (next < scene.cursor) {
            if (record.steps[next].by !== 'bot') origin = next;
            next++;
        }
        scene.origin = origin;
    }
    const chosen = [scenes.at(-1)];
    // 同类事件只取一次，优先保留本玩法的代表动作，并尽量分散到开局、中盘和收官。
    while (chosen.length < 4) {
        let best = null;
        let value = -1;
        for (const scene of scenes) {
            if (chosen.some((item) => item.origin === scene.origin || item.moment === scene.moment))
                continue;
            const distance = Math.min(
                ...chosen.map((item) => Math.abs(item.cursor - scene.cursor))
            );
            const priority = preferred.includes(scene.moment) ? record.cursor : 0;
            const score = distance + priority;
            if (score > value) {
                best = scene;
                value = score;
            }
        }
        if (!best) break;
        chosen.push(best);
    }
    return chosen.sort((a, b) => a.cursor - b.cursor);
}
