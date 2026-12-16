<template>
    <!-- 演示跟随孩子的每一次操作，回退后原题条件始终可见 -->
    <section class="workbench">
        <svg class="tools" viewBox="0 0 520 254" role="img" :aria-label="caption">
            <!-- 凑十时下排的珠子逐个搬到上排，破十时先从十格移出 -->
            <g v-if="beads">
                <rect
                    v-for="i in 2"
                    :key="i"
                    x="9"
                    :y="i === 1 ? 45 : 130"
                    width="502"
                    height="68"
                    rx="20"
                    fill="#fff6df"
                    stroke="#e7cca1"
                    stroke-width="3"
                />
                <circle
                    v-for="i in 20"
                    :key="'well' + i"
                    :cx="35 + 50 * ((i - 1) % 10)"
                    :cy="i <= 10 ? 79 : 164"
                    r="20"
                    fill="#e7deca"
                />
                <g
                    v-for="(bead, i) in beads"
                    :key="'ball' + i"
                    class="piece"
                    :style="{
                        transform: 'translate(' + bead.x + 'px,' + bead.y + 'px)',
                        opacity: bead.removed ? 0 : 1
                    }"
                >
                    <circle r="20" :fill="bead.lower ? '#f28b2e' : '#129482'" />
                    <circle cx="-6" cy="-6" r="5" fill="#ffffff80" />
                </g>
            </g>

            <!-- 盘子的虚线用于标记还没分完的部分 -->
            <g v-else-if="kind === 'groups'">
                <g
                    v-for="r in b + Number(!!c)"
                    :key="r"
                    :transform="
                        'translate(' +
                        ((r - 1) % columns) * trayWidth +
                        ' ' +
                        Math.floor((r - 1) / columns) * trayHeight +
                        ')'
                    "
                >
                    <rect
                        x="6"
                        y="5"
                        :width="trayWidth - 12"
                        :height="trayHeight - 10"
                        rx="14"
                        :stroke="r <= step ? '#00866e' : '#b38b50'"
                        :stroke-dasharray="r <= step ? '' : '6 4'"
                        :fill="r <= step ? '#c2f4dd' : '#fff5df'"
                        stroke-width="3"
                    />
                </g>
                <g
                    v-for="(dot, i) in pieces"
                    :key="'d' + i"
                    class="piece"
                    :style="{ transform: 'translate(' + dot.x + 'px,' + dot.y + 'px)' }"
                >
                    <circle :r="dot.radius" :fill="dot.moved ? '#169681' : '#ec794a'" />
                    <circle
                        :r="dot.radius * 0.24"
                        :cx="-dot.radius * 0.32"
                        :cy="-dot.radius * 0.32"
                        fill="#fff9"
                    />
                </g>
            </g>

            <!-- 走外围与铺满土地分别记录边和格 -->
            <g
                v-else-if="kind === 'garden'"
                :transform="'translate(' + (520 - a * cell) / 2 + ' ' + (220 - b * cell) / 2 + ')'"
            >
                <rect
                    v-for="i in a * b"
                    :key="i"
                    :x="((i - 1) % a) * cell"
                    :y="Math.floor((i - 1) / a) * cell"
                    :width="cell"
                    :height="cell"
                    :fill="c === 'cover' && i <= step * a ? '#48bb91' : '#fff6db'"
                    stroke="#739484"
                    stroke-width="1.7"
                />
                <template v-if="c === 'edge'">
                    <polyline
                        :points="
                            edges
                                .slice(0, step + 1)
                                .map((pair) => pair.join(','))
                                .join(' ')
                        "
                        fill="none"
                        stroke="#e77734"
                        stroke-width="7"
                        stroke-linejoin="round"
                    />
                    <circle
                        class="piece"
                        r="9"
                        fill="#df5629"
                        stroke="white"
                        stroke-width="3"
                        :style="{
                            transform:
                                'translate(' + edges[step][0] + 'px,' + edges[step][1] + 'px)'
                        }"
                    />
                </template>
            </g>

            <!-- 逐层搭起等轴测方块，三种方向用不同明暗表示 -->
            <g
                v-else
                :transform="
                    'translate(260 106) scale(' +
                    scale +
                    ') translate(' +
                    (b - a) * 12 +
                    ' ' +
                    (c * 12 - (a + b) * 6 - 12) +
                    ')'
                "
            >
                <g
                    v-for="layer in c"
                    :key="layer"
                    :style="{
                        opacity: layer <= step ? 1 : 0.16,
                        transform: 'translateY(' + (1 - layer) * 24 + 'px)'
                    }"
                    class="piece"
                >
                    <g
                        v-for="i in a * b"
                        :key="i"
                        :transform="
                            'translate(' +
                            (((i - 1) % a) - Math.floor((i - 1) / a)) * 24 +
                            ' ' +
                            (((i - 1) % a) + Math.floor((i - 1) / a)) * 12 +
                            ')'
                        "
                        stroke="#246f73"
                        stroke-width="1.5"
                        stroke-linejoin="round"
                    >
                        <path d="M0 0l24 12-24 12-24-12Z" fill="#b3f2da" />
                        <path d="M0 24v24l-24-12v-24Z" fill="#65cab3" />
                        <path d="M0 24v24l24-12v-24Z" fill="#329792" />
                    </g>
                </g>
            </g>
            <text v-if="kind === 'blocks'" x="66" y="185">正面</text>
            <text v-if="kind === 'blocks'" x="456" y="185">右面</text>
            <text x="260" y="247">{{ caption }}</text>
        </svg>
        <div class="controls">
            <button :disabled="!step" @click="moveAction.set(step - 1)">退一步</button>
            <button class="sunny" :disabled="step === limit" @click="moveAction.set(step + 1)">{{
                step === limit ? '已完成' : action
            }}</button>
            <button :disabled="!step" @click="moveAction.set(0)">重来</button>
        </div>
    </section>
</template>
<script setup>
    import { ref, computed } from 'vue';

    const props = defineProps({ visual: { type: Array, required: true } });
    const [kind, a, b, c = 0, unit = '个'] = props.visual;
    const columns = b + Number(!!c) <= 3 ? 1 : 2;
    const trayWidth = 520 / columns;
    const trayHeight = 212 / Math.ceil((b + (c ? 1 : 0)) / columns);
    const cell = Math.min(435 / a, 151 / b);

    const scale =
        kind === 'blocks' ? Math.min(460 / (24 * (a + b)), 183 / (12 * (a + b) + 24 * c)) : 1;
    const step = ref(0);
    const emit = defineEmits(['read']);
    const edges = computed(() => [
        [0, 0],
        [a * cell, 0],
        [a * cell, b * cell],
        [0, b * cell],
        [0, 0]
    ]);
    const limit = computed(() => {
        if (kind === 'bridge') return 10 - a;
        if (kind === 'blocks') return c;
        if (kind === 'garden' && c === 'edge') return 4;
        return b;
    });
    const action = computed(() => {
        if (kind === 'garden') return c === 'edge' ? '走一条边' : '铺一排';
        return { groups: '分一组', bridge: '移一颗', break: '拿走一颗', blocks: '搭一层' }[kind];
    });
    const caption = computed(() => {
        const n = step.value;
        if (kind === 'blocks')
            return '每排 ' + a + ' 块，共 ' + b + ' 排　已搭 ' + n + ' / ' + c + ' 层';
        if (kind === 'groups')
            return (
                '共 ' + (a * b + c) + unit + '　已分 ' + n + ' 组　还剩 ' + (a * (b - n) + c) + unit
            );
        if (kind === 'bridge') return '上排 ' + (a + n) + ' 颗　下排 ' + (b - n) + ' 颗';
        if (kind === 'break') return '从十里拿走 ' + n + ' 颗　另有 ' + (a - 10) + ' 颗';
        if (c === 'cover') return '每排 ' + a + ' 格　已铺 ' + n + ' 排，共 ' + n * a + ' 格';
        if (!n) return '从橙色小点出发，沿边走一圈';
        if (n === 1) return '第一条边长 ' + a + ' 格';
        const lengths = [a, b, a, b].slice(0, n);
        return lengths.join(' + ') + ' = ' + lengths.reduce((sum, m) => sum + m, 0) + ' 格长';
    });
    const beads = computed(() => {
        if (!['bridge', 'break'].includes(kind)) return;
        const top = kind === 'bridge' ? a : 10;
        const total = kind === 'bridge' ? a + b : a;
        return Array.from({ length: total }, (_, i) => {
            const lower = i >= top;
            const moved = kind === 'bridge' && i < top + step.value;
            const position = lower && !moved ? i - top : i;
            return {
                x: 35 + position * 50,
                y: lower && !moved ? 164 : 79,
                lower,
                removed: kind === 'break' && i < 10 && i >= 10 - step.value
            };
        });
    });
    const pieces = computed(() => {
        if (kind !== 'groups') return [];

        return Array.from({ length: a * b + c }, (_, i) => {
            const group = Math.floor(i / a);
            const moved = group < step.value;

            const inset = Math.min((trayWidth - 28) / a, trayHeight - 18, 49);
            const radius = inset * 0.4;
            const count = group === b ? c : a;
            const x = trayWidth * ((group % columns) + 0.5) + ((i % a) - (count - 1) / 2) * inset;
            const stagger = (i % 2 ? 1 : -1) * Math.min(6, trayHeight / 12);
            const y = trayHeight * (Math.floor(group / columns) + 0.5) + (moved ? 0 : stagger);
            return { x, y, moved, radius };
        });
    });
    const moveAction = {
        set(n) {
            step.value = n;
            emit('read', caption.value);
        }
    };
</script>
<style scoped lang="scss">
    section.workbench {
        display: grid;
        grid-template-rows: minmax(0, 1fr) auto;
        justify-items: center;
        height: 97%;
        width: 98%;
        gap: 1cqh;
        .tools {
            width: 100%;
            height: 100%;
            max-height: 455px;
            text {
                font-size: 21px;
                fill: #20474e;
                font-weight: 800;
                text-anchor: middle;
            }
        }
        .controls {
            display: flex;
            align-items: center;
            gap: 1.5cqw;
            button {
                min-height: clamp(22px, 11cqh, 42px);
                font-size: clamp(12px, 5cqh, 19px);
                padding: 2px clamp(4px, 2cqw, 14px);
                &:disabled {
                    opacity: 0.56;
                }
            }
        }
        @media (prefers-reduced-motion: no-preference) {
            .piece {
                transition:
                    transform 0.36s ease,
                    opacity 0.34s ease;
            }
            rect,
            circle {
                transition: fill 0.24s;
            }
        }
    }
</style>
