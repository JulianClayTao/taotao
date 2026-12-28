import { ArcadeSession } from '../services/games/ArcadeSession.js';

let session;

self.onmessage = ({ data }) => {
    try {
        if (data.type === 'load') {
            session = new ArcadeSession(data.id, data.record, data.replay, {
                origin: data.origin,
                practice: data.practice
            });
        } else {
            if (session.revision !== data.revision) return;
            if (data.type === 'preview') {
                self.postMessage({
                    revision: session.revision,
                    request: data.request,
                    forecast: session.preview(data.index)
                });
                return;
            }
            if (data.type === 'suggest') {
                self.postMessage({
                    revision: session.revision,
                    request: data.request,
                    advice: session.suggest(data.scope, data.elapsed)
                });
                return;
            }
            if (data.type === 'seek' && session.replay) session.seek(data.cursor);
            if (data.type === 'undo') session.undo();
            if (data.type === 'redo') session.redo();
            if (data.type === 'play')
                session.play(data.by, data.index, data.level, data.scope, data.elapsed);
        }
        self.postMessage({ ...session.frame(), type: data.type });
    } catch (error) {
        self.postMessage({ error: error.message || String(error) });
    }
};
