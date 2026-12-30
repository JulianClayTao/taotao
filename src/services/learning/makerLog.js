import { drawingRecord } from '../../utils/learning/drawingRecord.js';

const prefix = 'taotao.learn.maker.v1.';

function store(key, value) {
    try {
        localStorage.setItem(prefix + key, JSON.stringify(value));
        return true;
    } catch {
        return false;
    }
}

function load(key) {
    try {
        return JSON.parse(localStorage.getItem(prefix + key));
    } catch {
        return null;
    }
}

export function readShelf(mode, items) {
    const data = load(mode);
    const valid = new Set(items.map((v) => v.id));
    const done = Array.isArray(data?.done) ? data.done.filter((id) => valid.has(id)) : [];
    return { done: [...new Set(done)], last: valid.has(data?.last) ? data.last : null };
}

export function saveShelf(mode, shelf) {
    return store(mode, shelf);
}

export function newRound() {
    return {
        guess: -1,
        checks: 0,
        result: -1,
        counts: [null, null],
        step: 0,
        finished: false,
        change: ''
    };
}

export function hasCounts(project) {
    return project.counted || ['bridge', 'tower', 'fold', 'weave'].includes(project.group.id);
}

export function countLimit(project) {
    if (project.group.id === 'bridge') return 5;
    if (project.group.id === 'tower') return 4;
    return 24;
}

export function compareCounts(counts) {
    const [a, b] = counts;
    if (a === null || b === null) return -1;
    if (a === b) return 2;
    return a > b ? 0 : 1;
}

export function readRounds(project) {
    const rows = load('rounds.' + project.id);
    if (!Array.isArray(rows)) return [newRound()];
    const cleaned = [];
    for (const data of rows) {
        if (!data || typeof data !== 'object') continue;
        const round = newRound();
        if ([0, 1, 2, 3].includes(data.guess)) round.guess = data.guess;
        if ([0, 1, 2, 3].includes(data.result)) round.result = data.result;
        if (typeof data.change === 'string') round.change = data.change.slice(0, 80);
        if (Array.isArray(data.counts) && data.counts.length === 2) {
            round.counts = data.counts.map((n) =>
                Number.isInteger(n) && n >= 0 && n <= countLimit(project) ? n : null
            );
        }
        if (hasCounts(project) && round.result !== 3) round.result = compareCounts(round.counts);
        if (Number.isInteger(data.checks) && data.checks >= 0 && data.checks <= 7)
            round.checks = data.checks;
        if (round.guess >= 0) {
            round.finished = data.finished === true && round.checks === 7 && round.result >= 0;
            if (round.finished) round.step = 3;
            else if (data.step === 2 && round.checks === 7) round.step = 2;
            else if (data.step === 1) round.step = 1;
        }
        cleaned.push(round);
    }
    return cleaned.length ? cleaned : [newRound()];
}

export function roundOutcome(project, row) {
    if (row.result === 3) return '还看不清';
    if (row.result < 0) return '等待观察';
    if (row.counts.every((n) => n !== null))
        return project.options.map((v, i) => v + ' ' + row.counts[i]).join('，');
    if (row.result === 2) return '两种差不多';
    return '观察到「' + project.options[row.result] + '」';
}

export function saveRounds(id, rounds) {
    return store('rounds.' + id, rounds);
}

export function readDrawing(key) {
    return drawingRecord(load('drawing.' + key) || {});
}

export function saveDrawing(key, record) {
    return store('drawing.' + key, record);
}

// 照片与录音独立存储为 Blob，打开某一轮记录时才读取，不参与课程搜索和进度统计。
export async function attachment(key, blob) {
    const db = await new Promise((resolve, reject) => {
        const request = indexedDB.open('taotao.learn.maker.media', 1);
        request.onupgradeneeded = () => request.result.createObjectStore('media');
        request.onerror = () => reject(request.error);
        request.onsuccess = () => resolve(request.result);
    });
    try {
        return await new Promise((resolve, reject) => {
            const tx = db.transaction('media', blob === undefined ? 'readonly' : 'readwrite');
            const records = tx.objectStore('media');
            let request;
            if (blob === undefined) request = records.get(key);
            else if (blob === null) request = records.delete(key);
            else request = records.put(blob, key);
            tx.oncomplete = () => resolve(request.result);
            tx.onabort = () => reject(tx.error);
        });
    } finally {
        db.close();
    }
}
