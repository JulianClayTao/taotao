import { createGame as go } from '../services/games/go.js';
import { createGame as junqi } from '../services/games/junqi.js';
import { createGame as gomoku } from '../services/games/gomoku.js';
import { createGame as kingdoms } from '../services/games/kingdoms.js';
import { createGame as werewolf } from '../services/games/werewolf.js';
import { createChessMatch } from '../services/games/chessMatch.js';

const factories = {
    kingdoms,
    werewolf,
    junqi,
    gomoku,
    go,
    chess: createChessMatch,
    xiangqi: createChessMatch
};
let game,
    revision = 0,
    options = [],
    snapshot;
self.onmessage = ({ data }) => {
    try {
        if (data.type === 'start') {
            if (data.id === 'kingdoms') game = kingdoms(data.hero, data.mode);
            else game = factories[data.id](data.id);
        } else {
            if (data.revision !== revision || snapshot.result) return;
            let action;
            if (snapshot.turn === 0 && data.type === 'human') action = options[data.index];
            if (snapshot.turn !== 0 && data.type === 'bot')
                action = game.choose(options, data.level);
            if (!action) return;
            game.play(action);
        }
        snapshot = game.view();
        options = snapshot.result ? [] : game.actions();
        revision++;
        self.postMessage({
            snapshot,
            revision,
            options:
                snapshot.turn === 0
                    ? options.map(({ source, target, label }, index) => ({
                          source,
                          target,
                          label,
                          index
                      }))
                    : []
        });
    } catch (error) {
        self.postMessage({ error: error.message || String(error) });
    }
};
