import { startTurn } from './opening.js';
import { RULES } from '../../config/mahjongRules.js';

const KEY = 'taotao.mahjong.v1.';
const phases = ['deal', 'exchange', 'missing', 'draw', 'turn', 'claim', 'end'];

export function loadTables() {
    const tables = {};
    for (const mode of Object.keys(RULES)) {
        try {
            const game = JSON.parse(localStorage.getItem(KEY + mode));
            if (game?.mode !== mode || !phases.includes(game.phase)) continue;
            if (game.players?.length !== 4 || !Array.isArray(game.wall) || !Array.isArray(game.log))
                continue;
            if (
                !game.players.every(
                    (p) => Array.isArray(p.hand) && Array.isArray(p.melds) && Array.isArray(p.river)
                )
            )
                continue;
            // 杠后首打点炮要撤销对应副露的豆，恢复 JSON 后重新关联同一对象。
            if (game.lastKong) {
                const kong = game.lastKong;
                game.lastKong =
                    game.players[game.actor].melds.find(
                        (m) => m.tile === kong.tile && m.kind === kong.kind
                    ) ?? null;
            }
            if (game.phase === 'turn') startTurn(game);
            tables[mode] = game;
        } catch {
            // 浏览器禁用存储或单桌存档损坏时，其他牌桌仍可开局。
        }
    }
    return tables;
}

export function saveTable(game) {
    try {
        localStorage.setItem(KEY + game.mode, JSON.stringify(game));
        return true;
    } catch {
        return false;
    }
}
