import { createGame as go } from './go.js';
import { createGame as junqi } from './junqi.js';
import { createGame as gomoku } from './gomoku.js';
import { createGame as kingdoms } from './kingdoms.js';
import { createGame as werewolf } from './werewolf.js';
import { createChessMatch } from './chessMatch.js';
import { createCoveredChess } from './coveredChess.js';
import { seededRandom } from '../../utils/games/session.js';

// 仅由 Worker 和无界面测试导入。旧版牌序、身份配置继续按旧引擎入口还原。
const factories = {
    kingdoms: ({ hero, mode, setup }, random) =>
        kingdoms(hero, mode, random, setup ?? { legacy: true }),
    werewolf: ({ setup }, random) => werewolf(random, setup ?? { legacy: true }),
    junqi: ({ setup }, random) => junqi(random, setup),
    gomoku: ({ setup }) => gomoku(setup),
    go: ({ setup }) => go(setup),
    chess: ({ id, setup }) => createChessMatch(id, undefined, setup),
    xiangqi: ({ id, setup }, random) =>
        setup?.variant === 'covered'
            ? createCoveredChess(random, setup)
            : createChessMatch(id, undefined, setup)
};

export function createEngine(record) {
    if (!Object.hasOwn(factories, record.id)) throw new Error('无法识别此游戏。');
    return factories[record.id](record, seededRandom(record.seed));
}
