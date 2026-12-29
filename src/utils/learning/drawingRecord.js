// 与作品画板共用笔迹协议，保留旧版画纸的缺省高度。
export function drawingRecord(row) {
    const item = {};
    if (typeof row.note === 'string') item.note = row.note.slice(0, 360);
    if (Number.isInteger(row.height) && row.height >= 240 && row.height <= 1000) {
        item.height = row.height;
    }
    if (Array.isArray(row.lines))
        item.lines = row.lines
            .slice(0, 60)
            .filter(
                (line) =>
                    Number.isInteger(line?.color) &&
                    line.color >= 0 &&
                    line.color < 6 &&
                    typeof line.d === 'string' &&
                    line.d.length <= 4000 &&
                    /^M[0-9 L,]+$/.test(line.d)
            );

    return item;
}
