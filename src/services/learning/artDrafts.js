const key = 'taotao.learn.art.v1.';

function validPixels(values) {
    if (!Array.isArray(values) || values.length !== 32 * 20 * 4) return false;
    return values.every(
        (v, i) => Number.isInteger(v) && v >= 0 && v <= 255 && (i % 4 !== 3 || v === 255)
    );
}

function validColors(values, size) {
    if (!Array.isArray(values) || values.length > size) return false;
    return values.every(
        (color) => color === null || (typeof color === 'string' && /^#[0-9a-f]{6}$/i.test(color))
    );
}

function readValues(id) {
    const raw = localStorage.getItem(key + id);
    try {
        return JSON.parse(raw);
    } catch {
        // 单张草稿损坏时仍可继续载入其他作品。
        return null;
    }
}

export function readDrafts(papers) {
    const drafts = {};
    let available = true;
    let selected = papers[0].id;
    try {
        for (const sheet of papers) {
            if (sheet.colors) continue;
            const values = readValues(sheet.id);
            if (validColors(values, sheet.regions.length)) drafts[sheet.id] = values;
        }
        const pixels = readValues('blank');
        if (validPixels(pixels)) drafts.blank = pixels;
        const last = localStorage.getItem(key + 'latest');
        if (Object.hasOwn(drafts, last)) selected = last;
    } catch {
        available = false;
    }
    return { drafts, selected, available };
}

// 只记录内置纸张的笔色和 32 × 20 画布。用户上传的原图、分区和作品不进入存储。
export function saveDraft(id, values) {
    if (id === 'upload') return false;
    try {
        if (values.length) {
            localStorage.setItem(key + id, JSON.stringify(values));
            localStorage.setItem(key + 'latest', id);
        } else {
            localStorage.removeItem(key + id);
            if (localStorage.getItem(key + 'latest') === id)
                localStorage.removeItem(key + 'latest');
        }
        return true;
    } catch {
        return false;
    }
}
