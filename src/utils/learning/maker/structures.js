// 每个方格的横杆随所在行列族一起转动。斜撑固定横竖两族之间的直角。
// 分属不同连通组的杆仍能相对转动，回放用一个小角度示意这种自由度。
export function braceGroups(d, v) {
    const group = Array.from({ length: d.cols + d.rows }, (_, i) => i);
    for (const [i, active] of v.entries()) {
        if (!active) continue;
        const a = group[i % d.cols],
            b = group[d.cols + Math.floor(i / d.cols)];
        for (let j = 0; j < group.length; j++) if (group[j] === b) group[j] = a;
    }
    return group;
}

export function shake(d, v) {
    const group = braceGroups(d, v);
    const count = new Set(group).size;
    const hit = count === 1;
    const frames = [0, 1, -1, 0].map((bend, i) => ({
        bend,
        text: [
            '固定第一列的横杆',
            hit ? '各组已连成整体' : '试着往右推',
            hit ? '换方向也没变形' : '再往左推',
            hit ? '框架稳定！' : '还有 ' + count + ' 组能相对转动'
        ][i]
    }));
    return {
        frames,
        hit,
        label: hit ? '框架稳定' : '分成 ' + count + ' 组',
        setup: v.filter(Boolean).length + ' 根撑',
        advice: '同一行或列的撑能接力。让所有斜撑横竖连成一片，并经过每行每列。',
        discovery: '拿掉一根斜撑再推，看看哪一排先变形。'
    };
}

export function checkWall(v) {
    const frames = [];
    let cracks = 0;
    for (let i = 1; i < v.length; i++) {
        const error = v[i] === v[i - 1];
        if (error) cracks++;
        frames.push({
            row: i,
            error,
            text: '第 ' + i + '、' + (i + 1) + ' 层 · ' + (error ? '竖缝对齐了' : '砖压住了缝 ✓')
        });
    }
    return {
        frames,
        hit: !cracks,
        label: cracks ? '有 ' + cracks + ' 处对缝' : '层层错缝',
        setup: v.length + ' 层砖',
        advice: '找两层连在一起的竖缝，点其中一层错开它。',
        discovery: '换一排砖，注意它上下两边的缝都会受影响。'
    };
}

export function shade(reach, gap) {
    return [1, 2].map((slope) => Math.max(0, Math.min(8, reach * slope - gap)));
}

export function measureShade(d, [reach, gap]) {
    const goal = shade(d.reach, d.gap);
    const result = shade(reach, gap);
    const frames = result.map((value, i) => ({
        sun: i,
        error: value !== goal[i],
        text: (i ? '高太阳' : '低太阳') + ' · 遮住 ' + value + ' 格，目标 ' + goal[i] + ' 格'
    }));
    const miss = frames.find((f) => f.error);
    return {
        frames,
        hit: !miss,
        label: '低 ' + result[0] + ' · 高 ' + result[1],
        setup: '伸 ' + reach + '，抬 ' + gap,
        advice: '伸长棚子能多遮住一些。抬高棚子，阴影下沿会往上移。',
        discovery: '保持棚子不动，只换太阳高度，影子下沿走了几格？'
    };
}

export function sight(v, reverse) {
    const seen = [];
    let top = 0;
    for (let i = 0; i < v.length; i++) {
        const at = reverse ? v.length - 1 - i : i;
        if (v[at] > top) {
            seen.push(at);
            top = v[at];
        }
    }
    return seen;
}

export function inspectStreet(d, v) {
    const frames = [false, true].map((reverse) => {
        const seen = sight(v, reverse);
        const count = sight(d.plan, reverse).length;
        return {
            reverse,
            seen,
            error: count !== seen.length,
            text: (reverse ? '从右' : '从左') + '看见 ' + seen.length + ' 栋，目标 ' + count + ' 栋'
        };
    });
    return {
        frames,
        hit: frames.every((f) => !f.error),
        setup: v.length + ' 栋楼',
        label: '左 ' + frames[0].seen.length + ' · 右 ' + frames[1].seen.length,
        advice: '站在街口，只有超过前面所有楼的楼顶才能看到。',
        discovery: '把最高楼挪到街口，从这一头还能看到几栋？'
    };
}

// 每个面用向右、向下和向外的三个单位向量表示。沿公共边转 90°，法向相同即叠面。
function turn([r, b, n], dir) {
    const neg = (a) => a.map((x) => -x);
    return [
        [neg(n), b, r],
        [r, neg(n), b],
        [n, b, neg(r)],
        [r, n, neg(b)]
    ][dir];
}

export function boxFaces(cells) {
    const root = cells.indexOf(1);
    if (root < 0) return [];
    const queue = [
        {
            pos: root,
            axes: [
                [1, 0, 0],
                [0, 1, 0],
                [0, 0, 1]
            ],
            dir: -1,
            parent: -1
        }
    ];
    const visited = new Set([root]);
    const faces = new Set();
    for (const [index, face] of queue.entries()) {
        const key = face.axes[2].join(',');
        face.duplicate = faces.has(key);
        faces.add(key);
        for (const [dir, delta] of [1, 5, -1, -5].entries()) {
            if (dir === 0 && face.pos % 5 === 4) continue;
            if (dir === 2 && face.pos % 5 === 0) continue;
            const pos = face.pos + delta;
            if (!cells[pos] || visited.has(pos)) continue;
            visited.add(pos);
            queue.push({ pos, axes: turn(face.axes, dir), parent: index, dir });
        }
    }
    return queue;
}

export function foldBox(v) {
    const count = v.filter(Boolean).length;
    if (count !== 6) return '还差 ' + (6 - count) + ' 格。选满六格再折一折。';
    const faces = boxFaces(v);
    if (faces.length !== 6) return '有的格子断开了。要整条边相连，碰角不算。';
    const unique = faces.filter((f) => !f.duplicate).length;
    const hit = unique === 6;
    const frames = Array.from({ length: 7 }, (_, i) => ({
        angle: i * 15,
        text: '沿相邻的边折起 ' + i * 15 + '°'
    }));
    frames.push({ angle: 90, error: !hit, text: hit ? '六面都到位！' : '橙色格子和别的面重叠了' });
    return {
        hit,
        frames,
        label: hit ? '折成正方体' : '只有 ' + unique + ' 个不同面',
        setup: '六个方格',
        advice: '试着把橙色格子挪到另一边。连成一条的五格也会叠面。',
        discovery: '多点几次转面，看看底下的编号。换个纸样试着点亮新图鉴。'
    };
}
