import { gameRegistry } from './gameRegistry.js';

// 按游戏标识解析本地资源，注册时不必再维护封面、场景与路由的对照表。
export const arcadeGames = Object.values(gameRegistry).map((game) => ({
    ...game,
    art: new URL(`../assets/boardgames/${game.id}.webp`, import.meta.url).href,
    panorama: new URL(`../assets/arcade/scenes/${game.id}.webp`, import.meta.url).href
}));
