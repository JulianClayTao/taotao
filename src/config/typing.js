import { blends } from './pinyin.js';
import { pinyinKeys } from '../utils/learning/keyboard.js';

export const rows = ['QWERTYUIOP', 'ASDFGHJKL', 'ZXCVBNM'];

// 先摸到定位键，再从中排向上下两排延伸。
const letters = [...'FJDKSLAGHRUEIWOQPTYVMCXZNB'];
const spellings = blends.map((item, index) => ({
    ...item,
    index,
    keys: pinyinKeys(item.reading)
}));
const symbols = spellings.map((card) => card.symbol);

export const deliveries = [
    { id: 'find', name: '找键位', keys: letters },
    { id: 'copy', name: '拼音跟打', keys: symbols },
    { id: 'spell', name: '看图拼写', keys: symbols }
];

export const mail = Object.fromEntries(spellings.map((item) => [item.symbol, item]));
