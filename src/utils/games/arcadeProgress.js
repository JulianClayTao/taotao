import { inferLinks } from './patrol.js';
import { isWolf } from '../../config/arcadeModes.js';
import { trials, dailyOpenings } from '../../config/arcadeTrials.js';
import { gameRegistry } from '../../config/gameRegistry.js';
import { legends } from '../../config/arcadeLegends.js';

const DAY_MS = 86400000;
const keys = Object.keys(trials);

export function localDay(now = new Date()) {
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');
    return now.getFullYear() + '-' + month + '-' + day;
}

function validDay(day) {
    if (typeof day !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(day)) return false;
    const date = new Date(day + 'T00:00:00Z');
    return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === day;
}

export function dailyTrial(id, day = localDay()) {
    const ordinal = Date.parse(day) / DAY_MS;
    const count = trials[id].length;
    const index = (((ordinal + keys.indexOf(id)) % count) + count) % count;
    return { day, index };
}

export function trialList(id, legend) {
    return legend ? legends[id] : trials[id];
}

export function trialOptions(id, trial) {
    const { index, day = '' } = trial;
    const item = trialList(id, trial.legend)[index];
    const ordinal = day ? Date.parse(day) / DAY_MS : 0;
    const seed =
        (Math.imul(ordinal + 1, 131071) +
            Math.imul(keys.indexOf(id) + 1, 970003) +
            index * 1091 +
            (trial.legend ? 375013 : 0)) >>>
        0;
    const variant = trial.legend ? gameRegistry[id].legend : gameRegistry[id].feature;
    const setup = { variant, ...item.setup };
    if (day && dailyOpenings[id]) {
        const cycle = Math.floor((ordinal + keys.indexOf(id)) / trials[id].length);
        const sets = dailyOpenings[id].length / trials[id].length;
        const group = ((cycle % sets) + sets) % sets;
        setup.dailyOpening = group * trials[id].length + index;
        delete setup.opening;
        if (id !== 'chess') setup.symmetry = Math.floor(cycle / sets) & 7;
    }
    return {
        trial: trial.legend ? { index, day, legend: true } : { index, day },
        seed,
        hero: item.hero ?? '',
        mode: item.mode ?? 'army',
        setup
    };
}

export function validTrial(record) {
    const { id, trial, setup } = record;
    if (!trial || typeof trial !== 'object' || !Number.isInteger(trial.index)) return false;
    if (Object.hasOwn(trial, 'legend') && (trial.legend !== true || trial.day !== '')) return false;
    if (!trialList(id, trial.legend)?.[trial.index]) return false;
    if (trial.day !== '') {
        if (!validDay(trial.day)) return false;
        if (trial.index !== dailyTrial(id, trial.day).index) return false;
    }
    const match = trialOptions(id, trial);
    if (
        !setup ||
        match.seed !== record.seed ||
        match.hero !== record.hero ||
        match.mode !== record.mode
    )
        return false;
    if (Object.keys(setup).length !== Object.keys(match.setup).length) return false;
    return Object.entries(match.setup).every(([k, v]) => setup[k] === v);
}

export function trialLevel(index) {
    return ['easy', 'medium', 'hard'][index];
}

function legendTarget(record, snapshot, cursor) {
    const {
        id,
        trial: { index }
    } = record;
    const { patrol, strategy, tally, playerSide } = snapshot;
    const scores = tally?.scores;
    const moves = record.steps.slice(0, cursor).filter((s) => s.by !== 'bot').length;
    const target = (n, goal, unit) => ({ met: n >= goal, value: n + '/' + goal + ' ' + unit });
    const finish = (max, won, unit) => ({
        met: won && moves <= max,
        value: moves + '/' + max + ' ' + unit
    });
    switch (id) {
        case 'kingdoms':
            if (index === 2) return target(strategy.activated.length, 3, '策');
            return target(strategy.counters, index + 1, '次');
        case 'werewolf': {
            if (index === 2) return target(inferLinks(patrol.privateLinks).length, 1, '组');
            const n = patrol.claims.filter((c) => c.speaker === 0).length;
            return target(n, 1, '组');
        }
        case 'xiangqi':
            if (index === 1) return target(scores[playerSide], 2, '卒');
            return finish(index === 0 ? 2 : 3, scores[playerSide] === 2, '手');
        case 'chess':
            return finish([1, 3, 4][index], scores[playerSide] === 1, '手');
        case 'junqi':
            if (index === 2) return { met: scores[1] <= 1, value: '失守 ' + scores[1] + ' 营' };
            return target(scores[0], index + 2, '营');
        case 'gomoku': {
            const line = snapshot.line;
            const slope = Math.abs(line[1] - line[0]);
            const angled = slope === snapshot.cols - 1 || slope === snapshot.cols + 1;
            const hit = snapshot.outcome === 'win' && (index !== 1 || angled);
            return finish(index === 2 ? 4 : 2, hit, '子');
        }
        case 'go':
            return target(snapshot.mobility[playerSide], index === 2 ? 2 : 1, '余点');
    }
}

// 实时目标和终局判星共用同一判定。回放仅统计播放位置之前的己方行动。
export function trialTarget(record, snapshot, cursor = record.cursor) {
    const {
        id,
        trial: { index }
    } = record;
    if (record.trial.legend) return legendTarget(record, snapshot, cursor);
    const { board, siege, tally, playerSide } = snapshot;
    const scores = tally?.scores;
    const own = scores?.[playerSide];
    const rival = scores?.[1 - playerSide];
    const atLeast = (n, goal, unit) => ({ met: n >= goal, value: n + ' / ' + goal + ' ' + unit });
    const limit = (n, maximum, unit) => ({
        met: n <= maximum,
        value: n + ' / ' + maximum + ' ' + unit
    });
    const moves = () => record.steps.slice(0, cursor).filter((step) => step.by !== 'bot').length;
    switch (id) {
        case 'kingdoms': {
            if (index === 0)
                return atLeast([board[0], board[2]].filter((p) => !p.dead).length, 2, '将');
            if (index === 1) return atLeast(siege.wind, 1, '次');
            return limit(siege.round, 9, '轮');
        }
        case 'werewolf': {
            if (index === 0) return atLeast(board[0].obituaries.length, 1, '条');
            if (index === 1)
                return atLeast(board.filter((p) => !p.dead && isWolf(p.sub)).length, 2, '狼');
            return atLeast(board.filter((p) => p.inspection === true).length, 1, '狼');
        }
        case 'xiangqi':
            if (index === 0) return atLeast(snapshot.prizes.length, 2, '枚');
            if (index === 1) return atLeast(own, 3, '枚');
            return limit(moves(), 32, '手');
        case 'chess':
            if (index === 0) return limit(rival, 1, '次');
            if (index === 1) return atLeast(own, 3, '次');
            return { met: rival === 0, value: '被将 ' + rival + ' 次' };
        case 'junqi': {
            if (index === 0) {
                const positions = snapshot.sites.filter(
                    (at) => board[at] && board[at].side % 2 === 0
                );
                return atLeast(positions.length, 3, '站');
            }
            if (index === 1) return atLeast(scores[0] - scores[1], 3, '分');
            const allies = [0, 2].filter((side) => board.some((p) => p?.side === side));
            return atLeast(allies.length, 2, '军');
        }
        case 'gomoku':
            if (index === 1) return limit(rival, 1, '对');
            return atLeast(own, index === 0 ? 1 : 2, '对');
        case 'go': {
            if (index === 0) return limit(moves(), 18, '手');
            if (index === 1) return { met: own >= 3 && rival === 0, value: own + ' ∶ ' + rival };
            const margin = own - rival;
            return { met: own >= 5 && margin >= 3, value: '净胜 ' + margin + ' 子' };
        }
    }
}

export function gradeTrial(record, snapshot, manual, assisted) {
    const { index, day } = record.trial;
    const item = trialList(record.id, record.trial.legend)[index];
    const clean = manual > 0 && !assisted && !record.rewinds;
    const goalMet = trialTarget(record, snapshot).met;
    let stars = 0;
    if (snapshot.outcome === 'win') {
        stars = 1;
        if (clean) stars += 1 + Number(goalMet);
    }
    return { day, name: item.name, goal: item.goal, clean, goalMet, stars };
}

function natural(n) {
    return Number.isSafeInteger(n) && n >= 0;
}

function readBest(value) {
    if (!value || !natural(value.stars) || value.stars > 3) return null;
    if (!natural(value.attempts) || !natural(value.steps)) return null;
    return { stars: value.stars, attempts: value.attempts, steps: value.steps };
}

export function readProgress(id, data) {
    const modes = {},
        scenarios = {},
        daily = {};
    if (!Object.hasOwn(gameRegistry, id)) return { modes, scenarios, daily };
    for (const mode of gameRegistry[id].modes) {
        const stats = data?.modes?.[mode.id];
        if (!stats) continue;
        const { win, loss, draw, streak, record } = stats;
        if ([win, loss, draw, streak, record].every(natural))
            modes[mode.id] = { win, loss, draw, streak, record };
    }
    for (const index of trials[id].keys()) {
        const best = readBest(data?.scenarios?.[index]);
        if (best) scenarios[index] = best;
    }
    const extra = {};
    for (const index of legends[id].keys()) {
        const best = readBest(data?.legends?.[index]);
        if (best) extra[index] = best;
    }
    for (const [day, entry] of Object.entries(data?.daily ?? {})) {
        const best = readBest(entry);
        if (validDay(day) && best) daily[day] = best;
    }
    if (Object.keys(extra).length) return { modes, scenarios, daily, legends: extra };
    return { modes, scenarios, daily };
}

export function updateProgress(progress, summary) {
    const { record, outcome, award } = summary;
    const { id, setup, trial } = record;
    const variant = setup?.variant ?? gameRegistry[id].modes[0].id;
    const old = progress.modes[variant] ?? { win: 0, loss: 0, draw: 0, streak: 0, record: 0 };
    const streak = outcome === 'win' ? old.streak + 1 : 0;
    const stats = {
        ...old,
        [outcome]: old[outcome] + 1,
        streak,
        record: Math.max(streak, old.record)
    };
    const result = { ...progress, modes: { ...progress.modes, [variant]: stats } };
    if (!award) return result;
    let section = trial.day ? 'daily' : 'scenarios';
    if (trial.legend) section = 'legends';
    const key = trial.day || trial.index;
    const previous = progress[section]?.[key] ?? { stars: 0, steps: 0, attempts: 0 };
    const best = { ...previous, attempts: previous.attempts + 1 };
    const improved = award.stars > best.stars;
    const shorter = award.stars === best.stars && award.stars > 0 && record.cursor < best.steps;
    if (improved || shorter) {
        best.stars = award.stars;
        best.steps = record.cursor;
    }
    result[section] = { ...progress[section], [key]: best };
    return result;
}

// 以民用日期换算的天数计连续通关，跨夏令时或午夜无需额外定时器。
export function dayStreak(daily, day) {
    let n = 0;
    if (!validDay(day)) return 0;
    let time = Date.parse(day);
    if (!daily[day]?.stars) time -= DAY_MS;
    while (daily[new Date(time).toISOString().slice(0, 10)]?.stars) {
        n++;
        time -= DAY_MS;
    }
    return n;
}
