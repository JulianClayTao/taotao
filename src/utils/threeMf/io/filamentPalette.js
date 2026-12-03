// MakeNow 的双色配方用第 5 个字段记录第二种耗材的百分比，多色配方用 g/w 列出槽号和权重。
function mixedColor(recipe, physical, slot) {
    const fields = recipe.split(',').map((field) => field.trim());
    const group = fields.find((field) => field.startsWith('g'))?.slice(1);
    const ratios = fields.find((field) => field.startsWith('w'))?.slice(1);
    let slots;
    let weights;
    if (group || ratios) {
        if (!group || !ratios) throw new Error('混色配方缺少槽号或权重：' + slot);
        slots = group.split('|').map(Number);
        weights = ratios.split('/').map((value) => (value.trim() ? Number(value) : NaN));
    } else {
        const percent = fields[4] ? Number(fields[4]) : NaN;
        slots = [Number(fields[0]), Number(fields[1])];
        weights = [100 - percent, percent];
    }

    if (slots.length !== weights.length || slots.length < 2) {
        throw new Error('混色配方的槽号与权重数量不匹配：' + slot);
    }
    const channels = [0, 0, 0, 0];
    let total = 0;
    for (const [index, id] of slots.entries()) {
        const color = physical[id - 1];
        if (!Number.isInteger(id) || color === undefined) {
            throw new Error('混色配方引用了无效的实体耗材槽：' + id);
        }
        const weight = weights[index];
        if (!Number.isFinite(weight) || weight < 0) throw new Error('混色权重无效：' + slot);
        total += weight;
        for (let channel = 0; channel < channels.length; channel++) {
            channels[channel] += ((color >>> (24 - channel * 8)) & 255) * weight;
        }
    }
    if (!total) throw new Error('混色权重总和为零：' + slot);
    return channels.reduce((packed, value) => packed * 256 + Math.round(value / total), 0);
}

export function filamentPalette(physical, definitions) {
    const recipes = typeof definitions === 'string' ? definitions.split(';') : [];
    const mixed = new Map();

    // 虚拟槽紧接实体槽，按配方声明顺序编号。只解析网格实际引用的配方。
    return (slot) => {
        if (slot <= physical.length) return physical[slot - 1];
        if (mixed.has(slot)) return mixed.get(slot);
        const recipe = recipes[slot - physical.length - 1];
        if (!recipe?.trim()) return undefined;
        const color = mixedColor(recipe, physical, slot);
        mixed.set(slot, color);
        return color;
    };
}
