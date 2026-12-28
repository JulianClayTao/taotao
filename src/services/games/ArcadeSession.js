import { createEngine } from './gameEngines.js';
import { TurnAdvisor, publicAction } from './TurnAdvisor.js';
import { timeControls } from '../../config/chessPuzzles.js';
import { gameRegistry } from '../../config/gameRegistry.js';
import { validRecord } from '../../utils/games/arcadeRecords.js';
import { trialLevel } from '../../utils/games/arcadeProgress.js';

const notable = new Set([
    '破阵',
    '登顶',
    '潜入',
    '破围',
    '联星',
    '冲六',
    '六连',
    '封气',
    '绝路',
    '提子',
    '抢提',
    '将军',
    '暗获',
    '揭棋',
    '二将',
    '三将',
    '交锋',
    '吃子',
    '五连',
    '夹珠',
    '连夹',
    '夺五',
    '活四',
    '双杀',
    '冲四',
    '枪响',
    '墓讯',
    '狼啸',
    '反击',
    '阵亡',
    '易位',
    '将死',
    '换色',
    '夺旗',
    '占站',
    '控站',
    '制霸',
    '司令阵亡',
    '双活',
    '做活',
    '警徽',
    '守护',
    '翻牌',
    '突围',
    '布阵',
    '会师',
    '合击'
]);

function highlight(before, after, action) {
    if (after.strategy?.count > before.strategy?.count) return after.strategy.history[0].signal;
    if (before.turn === 0 && action.kind === '比对') return '验影';
    if (action.link && after.patrol?.claims.length > before.patrol?.claims.length) return '对证';
    if (after.siege?.signal?.serial !== before.siege?.signal?.serial)
        return after.siege.signal.effect;
    if (after.cues?.some((cue) => cue.kind === 'saved')) return '救援';
    if (after.cues?.some((cue) => cue.kind === 'dying')) return '濒死';
    if (after.cues?.some((cue) => cue.kind === 'skill')) return '技能';
    // 交徽、翻牌后可能立即切换昼夜，优先保留玩家实际看见的关键动作。
    if (before.exposed !== after.exposed) return '翻牌';
    if (before.sheriff !== after.sheriff || action.kind === '撕徽') return '警徽';
    if (action.kind === '反击') return '反击';
    if (after.event?.effect === '狼啸') return '狼啸';
    if (action.kind === '开枪') return '枪响';
    if (before.turn === 0 && action.kind === '守护') return '守护';
    if (before.night !== after.night) return after.night ? '入夜' : '破晓';
    if (after.event?.effect === '将死') return '将死';
    if (action.promotion) return '升变';
    if (action.kind === 'pass' && after.status === '终局确认') return '数子';
    if (before.event?.serial === after.event?.serial) return '';
    return notable.has(after.event?.effect) ? after.event.effect : '';
}

// 只在 Worker 内持有规则引擎。执行原始合法选项，保留生成器、劫争与重复局面的上下文。
export class ArcadeSession {
    constructor(id, record, replay = false, { origin = 0, practice = false } = {}) {
        if (!validRecord(record, id)) throw new Error('存档版本或游戏不匹配。');
        if (!Number.isInteger(origin) || origin < 0 || origin > record.cursor)
            throw new Error('所选起点超出原谱范围。');
        // 试走只继承起点以前的招法和钟面。原谱后续步骤既不能重做，也不会随新帧回传。
        this.practice = practice ? { origin, original: '' } : null;
        this.record = practice
            ? { ...record, steps: record.steps.slice(0, origin), cursor: origin, elapsed: 0 }
            : record;
        if (id === 'chess' && record.setup?.variant === 'timed') {
            this.control = timeControls[record.setup.clock] ?? timeControls.quick;
        }
        this.replay = replay;
        this.boardGame = !gameRegistry[id].social;
        this.cursor = -1;
        this.revision = 0;
        this.seek(replay ? origin : this.record.cursor);
        if (practice) {
            if (replay || this.snapshot.result) throw new Error('不能从终局试走。');
            const next = record.steps[origin];
            if (next && this.snapshot.turn === 0 && next.by !== 'bot') {
                this.practice.original = next.timeout
                    ? '超时'
                    : (this.options[next.index]?.label ?? '');
            }
        }
    }

    refresh() {
        this.snapshot = this.engine.view();
        this.options = this.snapshot.result ? [] : this.engine.actions();
        if (!this.snapshot.result && !this.options.length)
            throw new Error('未找到合法行动，请重新载入此局。');
        this.advisor = new TurnAdvisor(
            this.engine,
            this.options,
            gameRegistry[this.record.id].family
        );
    }

    apply(action, { by, ms = 0, timeout = false }) {
        const before = this.snapshot;
        if (this.control) {
            const side = before.turn;
            const remaining = this.clocks[side] - ms;
            const expired = remaining <= 0;
            if (timeout !== expired) throw new Error('计时记录与本局剩余时间不一致。');
            if (timeout) {
                this.clocks[side] = 0;
                const winner = 1 - before.activeSide;
                const pieces = before.board.filter((p) => p?.side === winner && p.type !== 'k');
                const bare =
                    !pieces.length ||
                    (pieces.length === 1 &&
                        ['n', 'b'].includes(pieces[0].type) &&
                        before.board.filter(Boolean).length === 3);
                const result = bare
                    ? '和棋 · 超时但对方无杀王子力'
                    : (winner ? '黑方' : '白方') + '胜 · 对手超时';
                const outcome = side === 0 ? 'loss' : 'win';
                this.snapshot = {
                    ...before,
                    status: result,
                    result,
                    outcome: bare ? 'draw' : outcome,
                    history: [result, ...before.history],
                    event: { text: result, effect: '超时', serial: (before.event?.serial ?? 0) + 1 }
                };
                this.caption = result;
                this.cursor++;
                this.options = [];
                this.advisor = null;
                return '超时';
            }
            this.clocks[side] = remaining + this.control.bonus * 1000;
        }
        if (by === 'bot') {
            // 身份局仅记录当时公开的阶段，不能通过回放泄露电脑的夜间目标或暗牌。
            this.caption = this.boardGame ? '电脑 · ' + action.label : before.status;
        } else {
            this.caption = (by === 'assist' ? '辅助行动 · ' : '你的行动 · ') + action.label;
        }
        this.engine.play(action);
        this.cursor++;
        this.refresh();
        if (action.route && this.snapshot.event?.from === action.source) {
            this.snapshot.route = action.route;
        }
        return highlight(before, this.snapshot, action);
    }

    seek(to) {
        const { steps } = this.record;
        const limit = this.replay ? this.record.cursor : steps.length;
        if (!Number.isInteger(to) || to < 0 || to > limit) throw new Error('步数超出棋谱范围。');
        if (this.cursor < 0 || to < this.cursor) {
            this.engine = createEngine(this.record);
            if (this.control) this.clocks = Array(2).fill(this.control.minutes * 60000);
            this.cursor = 0;
            this.caption = '开局';
            this.refresh();
        }
        while (this.cursor < to) {
            const { index, by } = steps[this.cursor];
            const action = this.options[index];
            const wrongTurn = this.snapshot.turn === 0 ? by === 'bot' : by !== 'bot';
            if (!action || wrongTurn)
                throw new Error('第 ' + (this.cursor + 1) + ' 步与当前规则不匹配。');
            this.apply(action, steps[this.cursor]);
        }
        if (!this.replay) this.record.cursor = to;
        this.revision++;
    }

    get canUndo() {
        if (!this.boardGame || this.replay || this.snapshot.result) return false;
        const start = this.practice?.origin ?? 0;
        return this.record.steps.some(
            (step, i) => i >= start && i < this.cursor && step.by !== 'bot'
        );
    }

    get canRedo() {
        return (
            this.boardGame &&
            !this.replay &&
            !this.snapshot.result &&
            this.cursor < this.record.steps.length
        );
    }

    // 一次悔棋回到自己的上一决策点。围棋数子阶段可能连续多步都由玩家操作。
    undo() {
        if (!this.canUndo) return;
        if (this.record.trial) this.record.rewinds = (this.record.rewinds ?? 0) + 1;
        let to = this.cursor - 1;
        while (to > 0 && this.record.steps[to].by === 'bot') to--;
        if (this.control) this.record.elapsed = 0;
        this.seek(to);
    }

    redo() {
        if (!this.canRedo) return;
        let to = this.cursor + 1;
        while (this.record.steps[to]?.by === 'bot') to++;
        if (this.control) this.record.elapsed = 0;
        this.seek(to);
    }

    preview(index) {
        if (this.replay || this.snapshot.turn !== 0 || this.snapshot.result) return null;
        if (!Number.isInteger(index)) return null;
        return this.advisor.preview(index);
    }

    suggest(scope = null, elapsed = this.record.elapsed ?? 0) {
        if (this.replay || this.snapshot.turn !== 0 || this.snapshot.result) return null;
        const remaining = (this.clocks?.[0] ?? Infinity) - elapsed;
        return this.advisor.suggest(scope, remaining);
    }

    play(by, index, level = 'medium', scope = null, elapsed = this.record.elapsed ?? 0) {
        if (this.replay || this.snapshot.result) return;
        const own = this.snapshot.turn === 0;
        if (own ? !['human', 'assist'].includes(by) : by !== 'bot') return;
        const started = performance.now();
        const limit = this.clocks?.[this.snapshot.turn] ?? Infinity;
        if (elapsed < limit && by !== 'human') {
            const trial = this.record.trial;
            const difficulty = trial ? trialLevel(trial.index) : level;
            index = this.advisor.decide(by, difficulty, scope, limit - elapsed);
        }
        const step = { index, by };
        if (this.control) {
            if (!Number.isSafeInteger(elapsed) || elapsed < 0) throw new Error('无效用时。');
            const thinking = by === 'human' ? 0 : Math.round(performance.now() - started);
            step.ms = Math.min(limit, elapsed + thinking);
            if (step.ms >= limit) {
                step.index = 0;
                step.timeout = true;
            }
            this.record.elapsed = 0;
        }
        const action = this.options[step.index];
        if (!action) throw new Error('行动已失效，请重新选择。');
        const moment = this.apply(action, step);
        if (moment) step.moment = moment;
        // 改走其他招法时，清掉原来可以重做的分支。
        this.record.steps.length = this.cursor - 1;
        this.record.steps.push(step);
        this.record.cursor = this.cursor;
        this.revision++;
    }

    frame() {
        const { snapshot, cursor, revision, canUndo, canRedo } = this;
        return {
            snapshot,
            practice: this.practice,
            cursor,
            revision,
            canUndo,
            canRedo,
            clocks: this.control ? [...this.clocks] : null,
            caption: this.caption,
            moment: this.record.steps[cursor - 1]?.moment,
            record: this.replay ? null : this.record,
            options: !this.replay && snapshot.turn === 0 ? this.options.map(publicAction) : []
        };
    }
}
