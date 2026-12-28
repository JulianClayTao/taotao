// 洗牌和随机抽取共用一条随机序列，电脑思考和演出不会消耗它。
export function seededRandom(seed) {
    let state = seed >>> 0;
    return () => {
        state = (state + 0x6d2b79f5) >>> 0;
        let n = Math.imul(state ^ (state >>> 15), state | 1);
        n ^= n + Math.imul(n ^ (n >>> 7), n | 61);
        return ((n ^ (n >>> 14)) >>> 0) / 4294967296;
    };
}

export function shuffled(values, random = Math.random) {
    const copy = [...values];
    for (let i = copy.length - 1; i > 0; i--) {
        const j = Math.floor(random() * (i + 1));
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
