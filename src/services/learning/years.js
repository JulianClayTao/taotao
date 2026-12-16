import { validYear } from '../../config/curriculum/paths.js';

const key = 'taotao.learn.year.v1';
export function selectedYear() {
    try {
        const year = localStorage.getItem(key);
        if (validYear(year)) return year;
    } catch {
        // 禁用存储时仅在当前课堂内保留年级。
    }
    return '0';
}

export function saveYear(year) {
    if (!validYear(year)) return false;
    try {
        localStorage.setItem(key, year);
        return true;
    } catch {
        return false;
    }
}
