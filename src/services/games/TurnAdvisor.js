import { actionTargets } from '../../utils/games/tableInput.js';

// 每个决策点独占一次缓存。只把可见的落点、路径和说明交给界面。
export function publicAction({ source, target, label, route, order, link, kind }, index) {
    const action = { index, source, target, label };
    if (route) action.route = route;
    if (order) action.order = order;
    if (kind === '假报巡夜') action.pair = { ...link };
    if (kind === '报巡夜') action.partner = link.a;
    return action;
}

export class TurnAdvisor {
    constructor(engine, options, family) {
        this.engine = engine;
        this.options = options;
        this.family = family;
        this.advice = new Map();
    }

    decide(by, level, scope, remaining) {
        if (by === 'assist') return this.suggest(scope, remaining)?.index;
        const choice = this.engine.choose(this.options, level, remaining);
        return this.options.indexOf(choice);
    }

    // 只分析这一项，预览绝不执行行动或翻看下一张牌。
    preview(index) {
        const choice = this.options[index];
        if (!choice) return null;
        const detail = this.engine.preview?.(choice);
        const info = detail ?? { reason: this.engine.explain(choice) };
        return { ...publicAction(choice, index), ...info };
    }

    suggest(scope, remaining) {
        const key = scope ? JSON.stringify([scope.source, scope.target]) : 'all';
        if (this.advice.has(key)) return this.advice.get(key);
        const matches = (action) => {
            if (scope?.source != null && scope.source !== action.source) return false;
            if (scope && scope.source == null && this.family === 'cards' && action.source != null)
                return false;
            if (scope?.target != null && !actionTargets(action).includes(scope.target))
                return false;
            return true;
        };
        // 点选推荐行动后沿用同一次判断，避免多个等分着法之间反复切换。
        if (scope?.source != null && scope.target != null) {
            const previous = this.advice.get(JSON.stringify([scope.source, null]));
            if (previous && matches(previous)) return previous;
        }
        const global = this.advice.get('all');
        if (global && matches(global)) return global;
        const candidates = scope ? this.options.filter(matches) : this.options;
        if (!candidates.length) return null;
        const choice =
            candidates.length === 1
                ? candidates[0]
                : this.engine.choose(candidates, 'hard', remaining);
        const hint = this.preview(this.options.indexOf(choice));
        this.advice.set(key, hint);
        return hint;
    }
}
