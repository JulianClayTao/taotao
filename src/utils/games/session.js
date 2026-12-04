export function shuffled(values) {
    const copy = [...values];
    for (let i = copy.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
}

export function journal() {
    const history = [];
    let event = null;
    let serial = 0;
    return {
        record(text, at = null, effect = '', from = null) {
            event = { text, at, effect, from, serial: ++serial };
            history.unshift(text);
            if (history.length > 60) history.pop();
        },

        display() {
            return { event, history: [...history] };
        }
    };
}

export function bestAction(actions, score) {
    let best = actions[0];
    let bestScore = -Infinity;
    for (const action of actions) {
        const value = score(action) + Math.random() * 0.18;
        if (value > bestScore) {
            best = action;
            bestScore = value;
        }
    }
    return best;
}
