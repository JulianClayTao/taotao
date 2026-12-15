const fingers = [
    ['QAZ', '左手小指'],
    ['WSX', '左手无名指'],
    ['EDC', '左手中指'],
    ['RFVTGB', '左手食指'],
    ['YHNUJM', '右手食指'],
    ['IK', '右手中指'],
    ['OL', '右手无名指'],
    ['P', '右手小指']
];

export function fingerFor(letter) {
    return fingers.find(([keys]) => keys.includes(letter))?.[1];
}

export function pinyinKeys(reading) {
    // 先分离声调，保留 ü 与 u 的区别。键盘拼音用 V 输入 ü。
    return reading
        .normalize('NFD')
        .replace(/u\u0308/g, 'v')
        .replace(/\p{M}/gu, '')
        .toUpperCase();
}

export function practiceKey(event) {
    if (event.isComposing || event.repeat || event.altKey || event.ctrlKey || event.metaKey)
        return '';
    if (event.key === 'Enter' || event.key === 'Backspace') return event.key;
    if (/^Key[A-Z]$/.test(event.code)) return event.code.slice(-1);
    if (/^[A-Za-z]$/.test(event.key)) return event.key.toUpperCase();
    return '';
}

export function nextLetter(keys, at, key) {
    if (at === keys.length) return at;
    if (key === 'Backspace') return Math.max(0, at - 1);
    return keys[at] === key ? at + 1 : at;
}
