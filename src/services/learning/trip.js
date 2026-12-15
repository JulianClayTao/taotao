import { levels, rounds, islands } from '../../config/adventure.js';

const key = 'taotao.learn.trip.v1';

export function stageKey(tier, id, index) {
    return [tier, id, index].join('-');
}

export function reviewKey({ level, id, stop, round }) {
    return stageKey(level, id, stop) + '-' + round;
}

function validReviews(entries) {
    if (!Array.isArray(entries)) return [];
    const pending = new Map();
    for (const entry of entries) {
        if (!entry || typeof entry !== 'object') continue;
        const { level, id, stop, round } = entry;
        if (!Number.isInteger(level) || !levels[level]) continue;
        const island = islands.find((item) => item.id === id);
        if (!island || !Number.isInteger(stop) || !island.stops[stop]) continue;
        if (!Number.isInteger(round) || round < 0 || round >= rounds) continue;
        pending.set(reviewKey(entry), { level, id, stop, round });
    }
    return [...pending.values()];
}

export function restoreTrip() {
    const trip = { level: 0, world: 0, scores: {}, reviews: [], sound: false, saved: true };
    try {
        const data = JSON.parse(localStorage.getItem(key));
        if (!data || typeof data !== 'object') return trip;
        if (Number.isInteger(data.world) && islands[data.world]) trip.world = data.world;
        if (Number.isInteger(data.level) && levels[data.level]) trip.level = data.level;
        trip.sound = data.sound === true;
        trip.reviews = validReviews(data.reviews);
        if (!data.scores || typeof data.scores !== 'object') return trip;

        // 只恢复当前题库的连续进度，旧版或损坏的键不能越过前置关卡。
        for (const tier of levels.keys()) {
            for (const island of islands) {
                for (const i of island.stops.keys()) {
                    const id = stageKey(tier, island.id, i);
                    const count = data.scores[id];
                    if (!Number.isInteger(count) || count < 1 || count > rounds) break;
                    trip.scores[id] = count;
                    if (count < rounds) break;
                }
            }
        }
    } catch {
        trip.saved = false;
    }
    return trip;
}

export function saveTrip(data) {
    try {
        localStorage.setItem(key, JSON.stringify(data));
        return true;
    } catch {
        return false;
    }
}
