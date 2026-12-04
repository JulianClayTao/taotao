export const camps = new Set([11, 13, 17, 21, 23, 36, 38, 42, 46, 48]);
export function linked(a, b) {
    const x = Math.abs((a % 5) - (b % 5)),
        y = Math.abs(Math.floor(a / 5) - Math.floor(b / 5));
    if (x > 1 || y > 1 || !(x + y)) return false;
    if (
        (Math.floor(a / 5) === 5 && Math.floor(b / 5) === 6) ||
        (Math.floor(b / 5) === 5 && Math.floor(a / 5) === 6)
    )
        return !x && (a % 5) % 2 === 0;
    return !x || !y || camps.has(a) || camps.has(b);
}
export function railway(a, b) {
    if (!linked(a, b)) return false;
    const x = a % 5,
        y = Math.floor(a / 5),
        z = Math.floor(b / 5);
    if (y === z) return [1, 5, 6, 10].includes(y);
    if (x !== b % 5 || Math.min(y, z) < 1 || Math.max(y, z) > 10) return false;
    return x === 0 || x === 4 || (x === 2 && Math.min(y, z) === 5);
}
