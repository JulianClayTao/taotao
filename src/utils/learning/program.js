import {
    moves,
    terrain,
    features,
    maxGroup,
    maxBlocks,
    maxRepeat,
    lessonsPerChapter
} from '../../config/coding.js';

function validArrow(code) {
    return Number.isInteger(code) && code >= 0 && code < moves.length * 2;
}

export function validProgram(blocks) {
    if (!Array.isArray(blocks) || blocks.length > maxBlocks) return false;
    return blocks.every((block) => {
        if (validArrow(block)) return true;
        if (!block || typeof block !== 'object' || !Array.isArray(block.body)) return false;
        if (!Number.isInteger(block.repeat) || block.repeat < 2 || block.repeat > maxRepeat)
            return false;
        if (!block.body.length || block.body.length > maxGroup) return false;
        return block.body.every(validArrow);
    });
}

export function validGarden(rows, lesson = false) {
    if (!Array.isArray(rows) || rows.length < 3 || rows.length > 6) return false;
    if (typeof rows[0] !== 'string' || rows[0].length < 4 || rows[0].length > 7) return false;
    if (!rows.every((row) => typeof row === 'string' && row.length === rows[0].length))
        return false;
    const cells = rows.join('');
    if (lesson) {
        const portals = cells.split('P').length - 1;
        if (portals !== 0 && portals !== 2) return false;
        if (cells.includes('B') !== cells.includes('T')) return false;
    }
    if (
        ![...cells].every(
            (cell) => Object.hasOwn(terrain, cell) || (lesson && Object.hasOwn(features, cell))
        )
    )
        return false;
    return cells.split('S').length === 2 && cells.split('H').length === 2;
}

// 自由创作时用连通性判断，不要求孩子事先写出完整解法。
export function gardenIssue(rows) {
    const cells = rows.join('');
    const width = rows[0].length;
    const seen = new Set([cells.indexOf('S')]);
    for (const at of seen) {
        for (const { dx, dy } of moves) {
            const x = (at % width) + dx;
            const y = Math.floor(at / width) + dy;
            if (rows[y]?.[x] && rows[y][x] !== '~') seen.add(y * width + x);
        }
    }
    if (!seen.has(cells.indexOf('H'))) return '小屋被小溪围住了，留一条路吧。';
    if ([...cells].some((cell, i) => cell === 'C' && !seen.has(i)))
        return '有胡萝卜被小溪围住了，试着挪一挪。';
    return '';
}

// 改变画布尺寸时只裁掉空地，保留地图上的每件物品。
export function resizeGarden(rows, width, height) {
    if (width < 4 || width > 7 || height < 3 || height > 6) return null;
    for (const [i, row] of rows.entries()) {
        const outside = i >= height ? row : row.slice(width);
        if ([...outside].some((cell) => cell !== '.')) return null;
    }
    return Array.from({ length: height }, (_, i) =>
        (rows[i] ?? '').padEnd(width, '.').slice(0, width)
    );
}

export function paintTile(rows, index, brush) {
    const cells = [...rows.join('')];
    if (cells[index] === brush || ['S', 'H'].includes(cells[index])) return rows;
    if (brush === 'S' || brush === 'H') cells[cells.indexOf(brush)] = '.';
    cells[index] = brush;
    const w = rows[0].length;
    return rows.map((_, i) => cells.slice(i * w, (i + 1) * w).join(''));
}

export function blockLabel(block, spoken = false) {
    if (typeof block === 'number') {
        const direction = moves[block % moves.length];
        const flower = block >= moves.length;
        if (spoken) return (flower ? '如果有花就' : '') + '向' + direction.label;
        return (flower ? '✿' : '') + direction.arrow;
    }
    const body = block.body.map((i) => blockLabel(i, spoken)).join(spoken ? '，' : '');
    if (spoken) return '重复' + block.repeat + '次，' + body;
    return '↻ ' + block.repeat + ' × ' + body;
}

// 连续冰面算一条指令。传送只在落脚时发生一次。
// 每帧保留自己的机关状态，后续移动不能改写单步回放的画面。
function advance(rows, at, code, state) {
    const { dx, dy } = moves[code % moves.length];
    const width = rows[0].length;
    let x = at % width;
    let y = Math.floor(at / width);
    let cell;
    do {
        x += dx;
        y += dy;
        cell = rows[y]?.[x];
        if (!cell) return { error: '走出草地了' };
        if (cell === '~') return { error: '小溪挡住了' };
    } while (cell === 'I');
    const next = y * width + x;
    if (cell === 'D' && !state.key) return { error: '遇到栅栏，先去找金钥匙吧' };
    if (next === state.box) {
        const beyond = rows[y + dy]?.[x + dx];
        if (!['.', 'S', 'T', 'B'].includes(beyond)) return { error: '木箱前面没有空地' };
        state.box = next + dy * width + dx;
        return { at: next, event: beyond === 'T' ? '木箱到靶心了！' : '箱子向前移动了一格。' };
    }
    if (cell === 'P') {
        const cells = rows.join('');
        const first = cells.indexOf('P');
        const exit = first === next ? cells.lastIndexOf('P') : first;
        return { at: exit, portal: next, event: '穿过旋涡，到另一边了！' };
    }
    if (cell === 'K' && !state.key) {
        state.key = true;
        return { at: next, event: '拿到钥匙，栅栏打开了！' };
    }
    if (cell === '*') {
        const lights = new Set(state.lights);
        const dim = lights.delete(next);
        if (!dim) lights.add(next);
        state.lights = lights;
        return { at: next, event: dim ? '又踩了一次，星星熄灭了。' : '点亮了一颗星星！' };
    }
    return { at: next };
}

export function initialBoard(rows) {
    return { box: rows.join('').indexOf('B'), key: false, lights: new Set() };
}

// 最多 32 块，每块最多重复 6 次、每次 6 个动作。预览、单步和运行共用轨迹。
export function traceProgram(rows, blocks) {
    const cells = rows.join('');
    let at = cells.indexOf('S');
    const frames = [];
    const state = initialBoard(rows);
    const collected = new Set();
    for (const [index, block] of blocks.entries()) {
        const body = block.body ?? [block];
        const repeat = block.repeat ?? 1;
        for (let round = 1; round <= repeat; round++) {
            for (const [offset, code] of body.entries()) {
                const conditional = code >= moves.length;
                const skip = conditional && cells[at] !== 'F';
                const result = skip ? {} : advance(rows, at, code, state);
                at = result.at ?? at;
                const frame = {
                    index,
                    round,
                    offset,
                    repeat,
                    code,
                    skip,
                    conditional,
                    at,
                    ...result,
                    board: { ...state }
                };
                frames.push(frame);
                if (frame.error) return frames;
                if (cells[at] === 'C' && !collected.has(at)) {
                    frame.picked = true;
                    collected.add(at);
                }
            }
        }
    }
    return frames;
}

export function evaluateRun(rows, frames, level) {
    const last = frames.at(-1);
    if (!last) return '先选一支方向箭头。';
    if (last.error) return '第 ' + (last.index + 1) + ' 块' + last.error + '，点这块改一改。';
    const cells = rows.join('');
    if (cells.includes('T') && last.board.box !== cells.indexOf('T'))
        return '把木箱推到圆靶上，再回家。';
    if (cells.includes('K') && !last.board.key) return '找到金钥匙再回家吧。';
    const dark = cells.split('*').length - 1 - last.board.lights.size;
    if (dark) return '还差 ' + dark + ' 颗星星，踩过亮星会让它熄灭。';
    const left = cells.split('C').length - 1 - frames.filter((f) => f.picked).length;
    if (left) return '还剩 ' + left + ' 根胡萝卜，别忘了把它们都带回家。';
    if (cells[last.at] !== 'H') return '再走几步，让小兔停在小屋。';
    const chapter = Math.floor(level / lessonsPerChapter);
    if (chapter === 3 && !frames.some((f) => f.repeat > 1))
        return '到家啦！再用一次重复积木来过关。';
    if (chapter === 4) {
        const conditions = frames.filter((f) => f.conditional && f.repeat > 1);
        const skipped = new Set(
            conditions.filter((f) => f.skip).map((f) => f.index + '-' + f.offset)
        );
        const used = conditions.some((f) => !f.skip && skipped.has(f.index + '-' + f.offset));
        if (!used) return '让同一块花朵指令在重复里既走过，也跳过。';
    }
    return '';
}
