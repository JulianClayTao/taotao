import { group } from './liberties.js';

// 巡夜证词的两个席位都能用于筛选。Worker 里是原始 link，界面只接收可公开的字段。
export function actionTargets(action) {
    if (Number.isInteger(action.partner)) return [action.partner, action.target];
    const pair = action.pair ?? action.link;
    if (pair) return [pair.a, pair.b];
    return Number.isInteger(action.target) ? [action.target] : [];
}

// 牌面、席位和键盘列表共用同一批合法选项，避免只在某个入口拦截非法行动。
export function tableChoices(game, options, snapshot, { source, focus }) {
    const hand = [...new Set(options.map((a) => a.source).filter((s) => typeof s === 'string'))];
    let commandSources = hand;
    let selectedHand = '';
    let candidates = options;
    if (game.family === 'cards') {
        const physical = new Set(snapshot?.hand?.map((card) => card.source));
        commandSources = hand.filter((key) => !physical.has(key));
        if (physical.has(source)) selectedHand = source;
        if (source === null && hand.length) candidates = options.filter((a) => a.source == null);
    }
    if (source !== null) candidates = options.filter((a) => a.source === source);
    const targets = source !== null || game.social ? candidates.flatMap(actionTargets) : [];
    let buttons = candidates;
    if (focus !== null) buttons = candidates.filter((a) => actionTargets(a).includes(focus));
    else if (!game.social) buttons = options.filter((a) => a.target === undefined);
    return { hand, selectedHand, commandSources, candidates, targets, buttons };
}

export function tableInstruction(id, snapshot, variant, selection, choices) {
    if (id === 'kingdoms') {
        if (['赤壁军令', '暗选军策'].includes(snapshot?.phase)) return '';
        if (snapshot?.phase && snapshot.phase !== '出牌') return snapshot.phase;
        return choices.hand.length && selection.source === null ? '选择手牌后指定行动。' : '';
    }
    if (id === 'werewolf') {
        if (
            snapshot?.patrol &&
            snapshot.night &&
            snapshot.playerRole === '巡夜人' &&
            !snapshot.turn
        )
            return snapshot.patrol.anchor === null
                ? '选一席作参照，随后选择另一席。'
                : '再选一席，查看二人是否同阵营。';
        if (selection.focus !== null)
            return '选择对' + snapshot.board[selection.focus].label + '的行动。';
        return '点击议席筛选对象，或直接选择行动。';
    }
    if (id === 'go' && snapshot?.status === '终局确认')
        return '点选棋块标记死子，再点可恢复。确认后数子，也可以继续行棋。';
    if (
        selection.focus !== null &&
        Number.isInteger(selection.source) &&
        choices.buttons.length === 1
    )
        return '已选建议走法。再次点金色落点即可执行。';
    if (selection.focus !== null) return '选择本次行动。';
    if (snapshot?.preparing) return selection.source === null ? '' : '点亮环中可与它互换的棋子。';
    if (selection.source !== null) return '点亮环中的落点。';
    if (id === 'go') {
        if (selection.inspection) return '青圈标出同一棋块，亮点为气。再次点击可收起。';
        if (variant === 'challenge') return '在标出的眼位落子，外墙固定。点击棋子可查气。';
        if (variant === 'liberty') return '点棋子查气，点红叉看禁点原因。新封住的落点会闪烁。';
        if (variant === 'race') return '点棋子查气。先达到提子目标即胜，双停比提子数。';
        return '点空位落子，点棋子查气。双方连续停着后数子。';
    }
    if (id === 'junqi') {
        if (!variant || variant === 'flip') return '点暗棋翻开，或选明棋移动。';
        if (variant === 'raid') return '选未送信的部队，向标记的敌营进发。每支部队只得一分。';
        if (variant === 'front') return '点己方棋子，抢占五处标记的据点。大本营内不能移动。';
        return '选择己方棋子，进入大本营后不能移动。';
    }
    if (id === 'gomoku') {
        if (variant === 'six')
            return snapshot?.left === 2
                ? '本手连下两子，先选第一处落点。'
                : '本手还需一子，连成六子即胜。';
        if (variant === 'pairsCapture') return '横竖斜向夹吃一对，先满五对或连五获胜。';
        if (snapshot?.zone) return '在高亮范围内摆子。';
        if (choices.buttons.length) return '请选择是否交换，随后白方行棋。';
        if (snapshot?.blocked?.length) return '红叉为黑方禁手，点按可查看原因。';
        return '点击空交点落' + (snapshot?.activeSide ? '白' : '黑') + '子。';
    }
    if (variant === 'crossing') return '兵卒过河再前进一步得一分。先送两兵突破，或将死、困毙对方。';
    if (variant === 'summit') return '保护己王，抢占中心四格之一。王不能进入受攻格。';
    if (variant === 'covered') return '暗子首步按所借棋形走，走后揭晓真身。点选棋子查看落点。';
    if (variant === 'checks') return '点击棋子查看合法落点。将死对方或率先完成三次将军获胜。';
    return '点击己方棋子查看合法落点。';
}

export function inspectStones(board, at, previous) {
    if (previous?.cells.has(at)) return null;
    const raw = board.map((piece) => piece?.side ?? null);
    const { cells, air } = group(raw, at);
    const color = raw[at] ? '白棋' : '黑棋';
    const warning = air.size === 1 ? ' · 被打吃' : '';
    return {
        cells,
        air,
        label: color + ' ' + cells.size + ' 子 · ' + air.size + ' 口气' + warning
    };
}
