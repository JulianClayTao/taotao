import { goPuzzles } from './goPuzzles.js';
import { chessPuzzles } from './chessPuzzles.js';
import { gomokuPuzzles } from './gomokuPuzzles.js';

export const featuredMoments = {
    kingdoms: ['破军', '调粮', '固守', '同策', '列盾', '运粮', '借风', '破釜', '救援', '技能'],
    werewolf: ['验影', '对证', '枪响', '翻牌', '反击', '警徽', '守护', '墓讯'],
    xiangqi: ['破阵', '揭棋', '暗获', '将军'],
    chess: ['登顶', '二将', '三将', '易位', '升变', '将军'],
    junqi: ['潜入', '破围', '夺旗', '控站', '司令阵亡', '占站'],
    gomoku: ['冲六', '六连', '活四', '连夹', '双杀', '夹珠', '换色'],
    go: ['封气', '绝路', '提子', '数子', '做活', '抢提']
};

export const villageMarks = ['留意', '可疑', '信任'];
export const railGoals = [8, 12, 18];
export const raceGoals = [1, 3, 5, 10];

export const challenges = { ...chessPuzzles, go: goPuzzles, gomoku: gomokuPuzzles };

export { matchModes } from './gameRegistry.js';

export function isWolf(role) {
    return role === '狼人' || role === '狼王';
}

export const villageRoles = {
    eclipse: [
        '狼王',
        '狼人',
        '狼人',
        '狼人',
        '预言家',
        '女巫',
        '猎人',
        '守墓人',
        '平民',
        '平民',
        '平民',
        '平民'
    ],
    dusk: ['狼人', '狼人', '预言家', '女巫', '平民', '平民'],
    patrol: ['狼人', '狼人', '狼人', '巡夜人', '女巫', '猎人', '平民', '平民', '平民'],
    village: ['狼人', '狼人', '狼人', '预言家', '女巫', '猎人', '平民', '平民', '平民'],
    moon: [
        '狼人',
        '狼人',
        '狼人',
        '狼人',
        '预言家',
        '女巫',
        '守卫',
        '白痴',
        '平民',
        '平民',
        '平民',
        '平民'
    ]
};

export const moonPairs = {
    guard: ['守卫', '白痴'],
    hunter: ['猎人', '守卫'],
    fool: ['猎人', '白痴']
};

export function villageDeck(variant, pair) {
    const deck = [...villageRoles[variant]];
    if (variant === 'moon') deck.splice(6, 2, ...(moonPairs[pair] ?? moonPairs.guard));
    return deck;
}
