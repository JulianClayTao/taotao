import { gameRegistry } from './gameRegistry.js';
import roomArt from '@/assets/mahjong/arcadeRoom.webp';

// 按游戏标识解析本地资源，注册时不必再维护封面、场景与路由的对照表。
export const arcadeGames = Object.values(gameRegistry).map((game) => ({
    ...game,
    art: new URL(`../assets/arcade/${game.id}.webp`, import.meta.url).href,
    panorama: new URL(`../assets/arcade/scenes/${game.id}.webp`, import.meta.url).href,
    backdrop: game.id === 'kingdoms' ? roomArt : undefined
}));
