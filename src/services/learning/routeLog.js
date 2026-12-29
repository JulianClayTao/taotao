import { routeStops } from '../../utils/learning/studyRoute.js';

function storageKey(year, focus) {
    return 'taotao.learn.route.v1.' + year + '.' + focus;
}

export function readRoute(map, focus) {
    if (!map.available) return;
    try {
        const saved = JSON.parse(localStorage.getItem(storageKey(map.year, focus)));
        if (saved?.day === map.day) return routeStops(map, saved.entries, focus);
    } catch {
        // 没有可用存档时仍可按当前年级选课。
    }
}

// 首次出发才固定当天的站点，返回和回看不覆盖原来的错题编号。
export function startRoute(map, focus, stops) {
    if (!map.available || !stops.length) return false;
    const entries = stops.map(({ link }) => ({
        id: link.name,
        topic: link.query.topic,
        mode: link.query.mode
    }));
    try {
        localStorage.setItem(
            storageKey(map.year, focus),
            JSON.stringify({ day: map.day, entries })
        );
        return true;
    } catch {
        return false;
    }
}
