export const eastern = {
    w: { p: '兵', r: '俥', n: '傌', b: '相', a: '仕', k: '帥', c: '炮' },
    b: { p: '卒', r: '車', n: '馬', b: '象', a: '士', k: '將', c: '砲' }
};
export const eastValues = { p: 1, r: 9, n: 4, b: 2, a: 2, k: 100, c: 4.5 };

export const backRank = ['r', 'n', 'b', 'a', 'k', 'a', 'b', 'n', 'r'];
export const concealedTypes = [
    ...backRank.filter((type) => type !== 'k'),
    'c',
    'c',
    'p',
    'p',
    'p',
    'p',
    'p'
];
