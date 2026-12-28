import {
    gradeTrial,
    trialLevel,
    validTrial,
    readProgress,
    trialOptions,
    updateProgress
} from './arcadeProgress.js';
import {
    moonPairs,
    raceGoals,
    railGoals,
    challenges,
    matchModes,
    villageDeck,
    villageMarks
} from '../../config/arcadeModes.js';
import { oddsPieces, timeControls } from '../../config/chessPuzzles.js';
import { gameRegistry } from '../../config/gameRegistry.js';
import { generals } from '../../config/kingdomsArmy.js';
import { roles, teamRoles } from '../../config/kingdomsDeck.js';

const VERSION = 2;
const HISTORY_LIMIT = 20;

export const outcomeText = { win: '胜利', loss: '落败', draw: '和局' };
export const levelText = { easy: '简单', medium: '中等', hard: '困难' };
const levels = Object.keys(levelText);
const outcomes = Object.keys(outcomeText);

export function newRecord(id, options = {}) {
    const mission = options.trial ? trialOptions(id, options.trial) : null;
    const { mode = 'army', hero = '', setup } = mission ?? options;
    const seed = mission?.seed ?? Math.floor(Math.random() * 4294967296);
    const startedAt = Date.now();
    return {
        version: VERSION,
        ...(mission ? { trial: mission.trial } : {}),
        key: startedAt + '-' + seed,
        id,
        seed,
        startedAt,
        mode,
        hero,
        setup: { variant: matchModes[id]?.[0].id, ...setup },
        cursor: 0,
        steps: []
    };
}

function validSetup(id, setup) {
    if (!setup || typeof setup !== 'object' || Array.isArray(setup)) return false;
    if (!matchModes[id].some((mode) => mode.id === setup.variant)) return false;
    // 旧牌池只能由无 setup 的一版棋谱启用。布尔选项不能把 'false' 当成开启。
    if (Object.hasOwn(setup, 'legacy')) return false;
    for (const field of ['badge', 'restricted', 'open', 'give']) {
        if (field in setup && typeof setup[field] !== 'boolean') return false;
    }
    if (setup.pair != null && !Object.hasOwn(moonPairs, setup.pair)) return false;
    if (setup.role != null && setup.role !== '') {
        if (id === 'werewolf') {
            if (!villageDeck(setup.variant, setup.pair).includes(setup.role)) return false;
        } else if (id === 'kingdoms') {
            if (Object.hasOwn(teamRoles, setup.variant) || !roles.includes(setup.role))
                return false;
        } else return false;
    }
    if (setup.side != null && ![0, 1].includes(setup.side)) return false;
    if (setup.points != null && (setup.variant !== 'front' || !railGoals.includes(setup.points)))
        return false;
    if (setup.goal != null && (setup.variant !== 'race' || !raceGoals.includes(setup.goal)))
        return false;
    if (setup.size != null && ![9, 13, 19].includes(setup.size)) return false;
    if (
        setup.challenge != null &&
        (!Number.isInteger(setup.challenge) ||
            setup.challenge < 0 ||
            setup.challenge >= (challenges[id]?.length ?? 0))
    )
        return false;
    if (
        setup.handicap != null &&
        (!Number.isInteger(setup.handicap) || setup.handicap < 2 || setup.handicap > 9)
    )
        return false;
    if (setup.clock != null && !Object.hasOwn(timeControls, setup.clock)) return false;
    if (setup.odds != null && !Object.hasOwn(oddsPieces, setup.odds)) return false;
    return Object.values(setup).every((field) =>
        ['number', 'boolean', 'string'].includes(typeof field)
    );
}

export function validRecord(record, id) {
    if (!record || record.id !== id || !Object.hasOwn(matchModes, id)) return false;
    if (record.version === 1) {
        if (record.setup !== undefined) return false;
    } else if (record.version !== VERSION || !validSetup(id, record.setup)) return false;
    if (record.trial != null && !validTrial(record)) return false;
    if (record.setup && !record.trial) {
        const special = ['opening', 'dailyOpening', 'symmetry'];
        if (special.some((field) => Object.hasOwn(record.setup, field))) return false;
    }
    if (record.rewinds != null && (!Number.isSafeInteger(record.rewinds) || record.rewinds < 0))
        return false;
    if (record.elapsed != null && (!Number.isSafeInteger(record.elapsed) || record.elapsed < 0))
        return false;
    if (!Number.isInteger(record.seed) || record.seed < 0 || record.seed > 0xffffffff) return false;
    if (!Number.isFinite(record.startedAt) || record.key !== record.startedAt + '-' + record.seed)
        return false;
    if (!['army', 'classic'].includes(record.mode) || typeof record.hero !== 'string') return false;
    if (id === 'kingdoms' && record.hero && !generals.some(([name]) => name === record.hero))
        return false;
    const partner = record.setup?.partner;
    if (partner != null) {
        if (record.setup.variant !== 'siege' || record.hero === partner) return false;
        if (!generals.some(([name]) => name === partner)) return false;
    }
    if (!Array.isArray(record.steps) || !Number.isInteger(record.cursor)) return false;
    if (record.cursor < 0 || record.cursor > record.steps.length) return false;
    return record.steps.every((step) => {
        if (!step || !Number.isInteger(step.index) || step.index < 0) return false;
        if (step.ms != null && (!Number.isSafeInteger(step.ms) || step.ms < 0)) return false;
        if (step.timeout != null && typeof step.timeout !== 'boolean') return false;
        if (step.timeout && record.setup?.variant !== 'timed') return false;
        if (step.moment != null && typeof step.moment !== 'string') return false;
        return ['human', 'assist', 'bot'].includes(step.by);
    });
}

export function summarizeMatch(record, snapshot, level) {
    const { info, result, outcome, detail, board, event } = snapshot;
    const { social } = gameRegistry[record.id];
    const moves = record.steps.slice(0, record.cursor);
    const manual = moves.filter((step) => !step.timeout && step.by === 'human').length;
    const assisted = moves.filter((step) => step.by === 'assist').length;
    const seats = social ? board.map(({ label, sub, dead }) => ({ label, sub, dead })) : [];
    const moments = new Map();
    for (const step of moves) {
        if (step.moment) moments.set(step.moment, (moments.get(step.moment) ?? 0) + 1);
    }
    return {
        record,
        level: record.trial ? trialLevel(record.trial.index) : level,
        award: record.trial ? gradeTrial(record, snapshot, manual, assisted) : null,
        result,
        outcome,
        info,
        edition: snapshot.edition || '',
        detail,
        seats,
        manual,
        assisted,
        highlights: Array.from(moments, ([name, count]) => name + ' ' + count + ' 次').join(' · '),
        last: event?.text || '',
        finishedAt: Date.now()
    };
}

// 私记随当前局一起落盘，不属于棋谱。Worker、AI 和回放都不会收到私记。
function readMarks(record, marks) {
    const result = {};
    if (record?.id !== 'werewolf' || !marks || typeof marks !== 'object') return result;
    const seats = villageDeck(record.setup?.variant ?? 'village', record.setup?.pair).length;
    for (let i = 1; i < seats; i++) {
        if (villageMarks.includes(marks[i])) result[i] = marks[i];
    }
    return result;
}

export function readLibrary(id, storage) {
    const shelf = {
        current: null,
        marks: {},
        progress: readProgress(id),
        recent: [],
        cleared: [],
        stats: { win: 0, loss: 0, draw: 0 },
        settings: {
            difficulty: 'medium',
            sound: true,
            fast: false,
            hints: true,
            preview: false,
            flat: false,
            studio: false
        },
        damaged: false,
        warning: ''
    };
    try {
        const raw = (storage ?? localStorage).getItem('taotao.arcade.' + id);
        if (!raw) return shelf;
        const saved = JSON.parse(raw);
        if (!saved || typeof saved !== 'object' || Array.isArray(saved))
            throw new SyntaxError('无法识别存档格式。');
        shelf.progress = readProgress(id, saved.progress);
        if (saved.current != null) {
            if (validRecord(saved.current, id)) shelf.current = saved.current;
            else shelf.damaged = true;
        }
        shelf.marks = readMarks(shelf.current, saved.marks);
        if (Array.isArray(saved.cleared)) {
            shelf.cleared = [
                ...new Set(
                    saved.cleared.filter(
                        (index) =>
                            Number.isInteger(index) &&
                            index >= 0 &&
                            index < (challenges[id]?.length ?? 0)
                    )
                )
            ];
        }
        if (Array.isArray(saved.recent)) {
            shelf.recent = saved.recent
                .filter(
                    (entry) =>
                        validRecord(entry?.record, id) &&
                        outcomes.includes(entry.outcome) &&
                        Number.isFinite(entry.finishedAt) &&
                        Array.isArray(entry.seats) &&
                        entry.seats.every((seat) => seat && typeof seat.label === 'string')
                )
                .slice(0, HISTORY_LIMIT);
        }
        for (const key of outcomes) {
            const count = saved.stats?.[key];
            if (Number.isSafeInteger(count) && count >= 0) shelf.stats[key] = count;
        }
        const prefs = saved.settings;
        if (levels.includes(prefs?.difficulty)) shelf.settings.difficulty = prefs.difficulty;
        for (const key of ['sound', 'fast', 'hints', 'preview', 'flat', 'studio']) {
            if (typeof prefs?.[key] === 'boolean') shelf.settings[key] = prefs[key];
        }
    } catch (error) {
        if (error instanceof SyntaxError) shelf.damaged = true;
        else shelf.warning = '无法读取本机存档，本次可继续游玩。';
    }
    if (shelf.damaged) shelf.warning = '本机存档损坏或版本不兼容，重新开局后会替换原进度。';
    return shelf;
}

export function saveLibrary(id, shelf, storage) {
    // 等玩家明确选择重新开局，避免用设置更新或空白局面覆盖异常进度。
    if (shelf.damaged) return;
    try {
        const { current, recent, stats, settings, cleared, progress } = shelf;
        const marks = id === 'werewolf' && current ? shelf.marks : undefined;
        (storage ?? localStorage).setItem(
            'taotao.arcade.' + id,
            JSON.stringify({ current, recent, stats, settings, cleared, progress, marks })
        );
        shelf.warning = '';
    } catch {
        shelf.warning = '本机存储不可用，本次进度仅在当前页面保留。';
    }
}

// 终局、战绩与当前进度一次写入，回看同一终局不重复计分。
export function rememberFrame(shelf, record, snapshot) {
    if (record.id === 'werewolf' && (snapshot.result || record.key !== shelf.current?.key))
        shelf.marks = {};
    if (!snapshot.result) {
        shelf.current = record;
        return;
    }
    shelf.current = null;
    const entry = shelf.recent.find((item) => item.record.key === record.key);
    if (entry) return entry;
    const summary = summarizeMatch(record, snapshot, shelf.settings.difficulty);
    if (record.setup?.variant === 'challenge' && summary.outcome === 'win') {
        const challenge = record.setup.challenge ?? 0;
        if (!shelf.cleared.includes(challenge)) shelf.cleared = [...shelf.cleared, challenge];
    }
    shelf.progress = updateProgress(shelf.progress ?? readProgress(record.id), summary);
    shelf.stats[summary.outcome]++;
    shelf.recent = [summary, ...shelf.recent].slice(0, HISTORY_LIMIT);
    return summary;
}
