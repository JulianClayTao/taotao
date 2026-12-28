export const moonSheet = new URL('../../assets/arcade/moonVillage.webp', import.meta.url).href;
export const crestSheet = new URL('../../assets/arcade/generalCrests.webp', import.meta.url).href;
export const crestStart = 25;

export function seatPortrait(piece, index, count) {
    if (piece.portrait != null) return portraitStyle(piece.portrait);
    if (count === 12) return portraitStyle(index, 3);
    return portraitStyle(index + 5, 5);
}

export function portraitStyle(index, rows = 7) {
    if (!Number.isInteger(index) || index < 0) return null;
    if (rows === 3)
        return {
            backgroundImage: 'url("' + moonSheet + '")',
            backgroundSize: '400% 300%',
            backgroundPosition: ((index % 4) / 3) * 100 + '% ' + Math.floor(index / 4) * 50 + '%'
        };
    if (index >= crestStart && rows === 7) {
        const offset = index - crestStart;
        return {
            backgroundImage: 'url("' + crestSheet + '")',
            backgroundSize: '400% 200%',
            backgroundPosition: ((offset % 4) / 3) * 100 + '% ' + Math.floor(offset / 4) * 100 + '%'
        };
    }
    // 武将与议席图集都是四列，百分比按可移动的背景宽高计算。
    return {
        backgroundPosition:
            ((index % 4) / 3) * 100 + '% ' + (Math.floor(index / 4) / (rows - 1)) * 100 + '%'
    };
}
