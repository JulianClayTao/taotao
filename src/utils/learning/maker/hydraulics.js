// 平底水箱，孔水平出水。忽略水头变化、阻力和喷口收缩，落点以地面为零高。
export function jetDistance(level, height) {
    return 2 * Math.sqrt(height * Math.max(0, level - height));
}

export function pour(d, [level, height]) {
    const range = jetDistance(level, height);
    const target = jetDistance(d.water, d.h);
    const hit = Math.abs(target - range) < 0.5;
    const frames = Array.from({ length: 7 }, (_, n) => {
        const time = n / 6;
        return {
            time,
            text: n
                ? '飞出 ' + (range * time).toFixed(1) + ' 格'
                : '孔上有 ' + (level - height) + ' 格水'
        };
    });
    const label = '落点 ' + range.toFixed(1) + ' 格';
    const direction = range < target ? '太近' : '太远';
    frames.at(-1).text = label + ' · ' + (hit ? '接住了！' : direction);
    return {
        frames,
        hit,
        label,
        setup: '水位 ' + level + '，孔高 ' + height,
        advice:
            range > target
                ? '喷远了。试着把孔移向水面或箱底。'
                : '靠近一半水深试试。若还不够远，再升高水位。',
        discovery: '同一水位下，把孔移到上下对称的位置，再看落点。'
    };
}

// 每个连通组守恒的是水量。图中各杯前后厚度相同，横截面积与杯宽成比例。
export function settle(d, open) {
    const end = [];
    let area = 0,
        volume = 0;
    for (const [i, width] of d.widths.entries()) {
        area += width;
        volume += width * d.fill[i];
        if (open[i]) continue;
        while (end.length <= i) end.push(volume / area);
        area = 0;
        volume = 0;
    }
    const ok = end.map((h, i) => h === d.target[i]);
    const label = ok.filter(Boolean).length + ' / ' + end.length + ' 杯到线';
    const frames = Array.from({ length: 5 }, (_, i) => ({
        levels: end.map((h, j) => d.fill[j] + ((h - d.fill[j]) * i) / 4),
        text: [
            '先看各杯水位',
            '水流向较低的一边',
            '同一组逐渐靠近',
            '再等等，观察宽杯',
            '静止 · ' + label
        ][i]
    }));
    return {
        hit: ok.every(Boolean),
        label,
        setup: '开 ' + open.filter(Boolean).length + ' 道',
        frames,
        advice: '先看目标线，不同高度的两杯之间要关门。宽杯每格装得多。',
        discovery: '只连接水位不同的两杯，看看哪边升、哪边降。'
    };
}

export function lift(d, v) {
    const frames = [];
    let total = 0;
    for (let tick = 0; tick < v.length; tick++) {
        const bucket = (v.length - tick) % v.length;
        total += v[bucket];
        const error = v[bucket] !== Number(d.plan[tick]);
        const action = v[bucket] ? '倒一杯' : '空位';
        frames.push({
            tick,
            bucket,
            error,
            total,
            text: '第 ' + (tick + 1) + ' 拍 · ' + action + (error ? '，和订单不同' : ' ✓')
        });
    }
    const miss = frames.find((f) => f.error);
    frames.push({
        tick: v.length,
        total,
        error: !!miss,
        text: miss ? '转完一圈，有几拍不同' : '转完一圈，每拍都对了！'
    });
    return {
        frames,
        hit: !miss,
        setup: '转一圈',
        label: '送出 ' + total + ' 杯',
        advice: miss
            ? '第 ' + (miss.tick + 1) + ' 拍轮到 ' + (miss.bucket + 1) + ' 号位，点它换空位或水斗。'
            : '试试换一个水斗。',
        discovery: '同样多的水斗，挪个位置就能改变出水的节奏。'
    };
}

export function beads(grid) {
    return Array.from(grid.join(''), (cell, pos) =>
        cell === '1' ? { pos, size: 1, key: pos } : null
    ).filter(Boolean);
}

// 一次倾斜让所有水珠滑到边缘或第一块石头前。相遇后体积相加。
export function slide(grid, points, move) {
    const width = grid[0].length;
    const step = [-width, 1, width, -1][move];
    const result = new Map();
    for (const point of points) {
        let pos = point.pos;
        while (true) {
            if (move === 1 && pos % width === width - 1) break;
            if (move === 3 && pos % width === 0) break;
            const next = pos + step;
            const cell = grid[Math.floor(next / width)]?.[next % width];
            if (!cell || cell === '#') break;
            pos = next;
        }
        const landed = result.get(pos);
        if (landed) landed.size += point.size;
        else result.set(pos, { ...point, pos });
    }
    return [...result.values()];
}

export function roll(d, moves) {
    let points = beads(d.grid);
    const frames = [{ points, text: '出发 · ' + points.length + ' 颗水珠' }];
    for (const [step, move] of moves.entries()) {
        const before = points.length;
        points = slide(d.grid, points, move);
        frames.push({
            points,
            step: step + 1,
            text:
                ['向上', '向右', '向下', '向左'][move] +
                (before === points.length ? '滑动' : '合流') +
                ' · 剩 ' +
                points.length +
                ' 颗'
        });
    }
    const hit = points.length === 1 && d.grid.join('')[points[0].pos] === 'F';
    return {
        hit,
        frames,
        setup: moves.length + ' 次倾斜',
        label: hit ? '大水珠到花心啦' : '还剩 ' + points.length + ' 颗',
        advice:
            points.length > 1
                ? '让水珠先在同一行或同一列，再向一边倾斜。'
                : '大水珠会滑到底。找找花后面的石头或边缘。',
        discovery: '合成的水珠变大了。数一数里面一共几份水。'
    };
}

export function irrigate(d, v) {
    let stored = d.water,
        waste = 0;
    const frames = [
        { stored, day: -1, text: '出发 · 储水 ' + stored + ' 格，最多 ' + d.cap + ' 格' }
    ];
    for (const [day, rain] of d.rain.entries()) {
        const extra = v[day] * 2;
        const loss = Math.max(0, stored + rain + extra - d.cap);
        waste += loss;
        stored += rain + extra - loss;
        frames.push({
            day,
            stored,
            text:
                '第 ' +
                (day + 1) +
                ' 天 · 雨水 +' +
                rain +
                '，补 +' +
                extra +
                (loss ? '，溢出 ' + loss : '')
        });
        const short = stored < d.need[day];
        stored = Math.max(0, stored - d.need[day]);
        frames.push({
            day,
            stored,
            error: short,
            text: short
                ? '第 ' + (day + 1) + ' 天缺水'
                : '浇花 −' + d.need[day] + ' · 剩 ' + stored + ' 格'
        });
        if (short) break;
    }
    const last = frames.at(-1);
    return {
        hit: !last.error,
        frames,
        setup: '溢出 ' + waste + ' 格',
        label: last.error ? last.day + ' 天够用' : '全浇好 · 余 ' + stored + ' 格',
        advice: '在缺水那天或之前补。留意桶口，满桶再补会溢出。',
        discovery: '这一轮溢了 ' + waste + ' 格，能不能少补一次？'
    };
}
