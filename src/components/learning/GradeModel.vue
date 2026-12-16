<template>
    <!-- 数实物时保留原来的行和列，点过的水果会挂上序号 -->
    <div
        v-if="kind === 'fruit'"
        class="orchard"
        :style="{ '--count': Math.max(...values, 3), '--lines': values.length }"
    >
        <div v-for="(amount, row) in values" :key="row" class="plate">
            <button
                v-for="n in amount"
                :key="n"
                :aria-label="'第' + (row + 1) + '排第' + n + '颗'"
                :aria-pressed="marks.includes(row * 10 + n)"
                @click="modelAction.count(row * 10 + n)"
                ><MarketFruit :kind="row % 3" /><b v-if="marks.includes(row * 10 + n)">{{
                    marks.indexOf(row * 10 + n) + 1
                }}</b></button
            >
        </div>
        <button v-if="marks.length" class="reset" @click="marks = []">重新数</button>
    </div>

    <!-- 分数图可以涂擦，橙色边框标记改过的格子。方格图用对勾记录。 -->
    <div v-else-if="tiles" class="tiles" :style="{ '--cols': tiles.cols, '--rows': tiles.rows }">
        <button
            v-for="n in tiles.total"
            :key="n"
            :class="{
                paint: modelAction.painted(n),
                changed: kind === 'parts' && marks.includes(n)
            }"
            :aria-label="(kind === 'parts' ? '涂或擦第' : '标记第') + n + '格'"
            :aria-pressed="kind === 'parts' ? modelAction.painted(n) : marks.includes(n)"
            @click="modelAction.mark(n)"
            >{{ kind === 'grid' && marks.includes(n) ? '✓' : '' }}</button
        >
        <button v-if="kind === 'parts' && marks.length" class="restore" @click="marks = []"
            >还原</button
        >
    </div>

    <!-- 情境文字与算式 -->
    <div v-else-if="kind === 'story'" class="story">
        <img src="@/assets/learning/buddy.svg" alt="" />
        <strong :style="{ '--size': Math.max(6, visual.length) }">{{ visual }}</strong>
    </div>

    <!-- 其余教具使用相同的坐标范围，横竖屏均完整显示 -->
    <div v-else class="diagram" :class="{ moving: motion }"
        ><svg :viewBox="modelBox" class="model" role="img" :aria-label="description">
            <g
                v-if="kind === 'shape'"
                :transform="'translate(260 115) scale(' + Math.min(1.65, 6 / a.length) + ')'"
            >
                <g
                    v-for="(char, i) in a"
                    :key="i"
                    :transform="'translate(' + (i - (a.length - 1) / 2) * 84 + ' 0)'"
                >
                    <circle v-if="char === 'o'" r="32" fill="#ea7960" />
                    <rect
                        v-else-if="char === 's'"
                        x="-31"
                        y="-31"
                        width="62"
                        height="62"
                        rx="2"
                        fill="#4585d2"
                    />
                    <path v-else-if="char === 't'" d="M0 -35L36 30H-36Z" fill="#f6ae24" />
                    <text v-else y="14" font-size="44">?</text>
                </g>
            </g>
            <g v-else-if="kind === 'balls'">
                <circle
                    v-for="n in a + b"
                    :key="n"
                    :cx="125 + 90 * ((n - 1) % 4)"
                    :cy="n <= 4 ? 69 : 159"
                    r="34"
                    :fill="n <= a ? '#df4539' : '#2972c7'"
                />
            </g>

            <!-- 钟面和方向 -->
            <g v-else-if="kind === 'clock'" transform="translate(260 115)">
                <circle r="107" fill="white" stroke="#299a8e" stroke-width="7" />
                <path
                    v-for="n in 60"
                    :key="n"
                    :transform="'rotate(' + n * 6 + ')'"
                    :d="n % 5 ? 'M0 -98v4' : 'M0 -100v9'"
                    stroke="#38687d"
                    stroke-width="2"
                />
                <text
                    v-for="n in 12"
                    :key="n"
                    :x="78 * Math.sin((n * Math.PI) / 6)"
                    :y="7 - 78 * Math.cos((n * Math.PI) / 6)"
                    font-size="21"
                >
                    {{ n }}
                </text>
                <g v-if="ticks" class="trail">
                    <path d="M0 0V-53" :transform="'rotate(' + (30 * a + b / 2) + ')'" />
                    <path d="M0 0V-66" :transform="'rotate(' + 6 * b + ')'" />
                    <circle
                        r="95"
                        stroke="#e08f1b"
                        pathLength="60"
                        :stroke-dasharray="Math.min(delta, 60) + ' 60'"
                        :transform="'rotate(' + (6 * b - 90) + ')'"
                    />
                </g>
                <g stroke-linecap="round">
                    <path
                        d="M0 4V-53"
                        stroke="#246482"
                        stroke-width="10"
                        class="pointer"
                        :style="{ transform: 'rotate(' + (30 * a + (b + delta) / 2) + 'deg)' }"
                    />
                    <path
                        d="M0 4V-66"
                        stroke="#ed644c"
                        stroke-width="6"
                        class="pointer"
                        :style="{ transform: 'rotate(' + 6 * (b + delta) + 'deg)' }"
                    />
                </g>
                <circle r="6" fill="#173d46" />
            </g>
            <g v-else-if="kind === 'compass'" transform="translate(260 115)">
                <circle r="77" fill="#d6f2f0" stroke="#2e8279" stroke-width="4" />
                <path
                    d="M0 -82V82M-82 0H82"
                    stroke="#589791"
                    stroke-dasharray="5 5"
                    stroke-width="2"
                />
                <g
                    v-for="(dir, i) in ['北', '东', '南', '西']"
                    :key="dir"
                    :transform="'rotate(' + i * 90 + ') translate(0 -100) rotate(' + -i * 90 + ')'"
                >
                    <text y="8">{{ dir }}</text>
                </g>
                <g v-if="ticks" class="trail">
                    <path d="M0 0V-74" :transform="'rotate(' + a + ')'" />
                    <circle
                        r="66"
                        stroke="#b86913"
                        pathLength="360"
                        :stroke-dasharray="Math.abs(delta) + ' 360'"
                        :transform="'rotate(' + (a + Math.min(delta, 0) - 90) + ')'"
                    />
                </g>
                <path
                    d="M0 -74L15 9L0 0L-15 9Z"
                    fill="#e3593a"
                    class="pointer"
                    :style="{ transform: 'rotate(' + (a + delta) + 'deg)' }"
                />
                <circle r="6" fill="#16495c" />
                <text v-if="a === 30 || a === 120" x="151" y="8">{{ a }}°</text>
            </g>

            <!-- 数轴、刻度和数位 -->
            <g v-else-if="kind === 'ruler' || kind === 'axis'">
                <rect
                    v-if="kind === 'ruler'"
                    x="16"
                    y="97"
                    width="488"
                    height="88"
                    rx="10"
                    fill="#ffdf8f"
                />
                <path d="M30 101H490" stroke="#286487" stroke-width="4" />
                <g
                    v-for="n in 11"
                    :key="n"
                    :transform="'translate(' + (30 + 46 * (n - 1)) + ' 101)'"
                >
                    <path d="M0 0v24" stroke="#285a68" stroke-width="3" />
                    <text y="55">{{ kind === 'axis' ? n - 6 : n - 1 }}</text>
                </g>
                <g v-if="ticks" class="trail">
                    <path :d="'M' + (260 + a * 46) + ' 86h' + delta * 46" />
                    <circle :cx="260 + a * 46" cy="86" r="6" fill="#258578" />
                </g>
                <g v-if="kind === 'ruler'">
                    <rect
                        :x="30 + 46 * a"
                        :width="46 * (b - a)"
                        y="46"
                        height="48"
                        fill="#21ae99"
                        rx="5"
                    />
                    <text x="464" y="211">厘米</text>
                </g>
                <path
                    v-else
                    class="pointer"
                    :style="{ transform: 'translate(' + (260 + (a + delta) * 46) + 'px,97px)' }"
                    d="M0 0l-16 -38h32Z"
                    fill="#ed7249"
                />
            </g>
            <g
                v-else-if="kind === 'place'"
                :transform="'translate(260 108) scale(' + Math.min(1.55, 8 / a.length) + ')'"
            >
                <g
                    v-for="(digit, i) in a"
                    :key="i"
                    :transform="'translate(' + (i - (a.length - 1) / 2) * 61 + ' 0)'"
                >
                    <rect
                        x="-29"
                        y="-49"
                        width="58"
                        height="105"
                        rx="8"
                        :fill="
                            ['#c6efe3', '#ffe49c', '#cbe5fa'][Math.floor((a.length - 1 - i) / 4)]
                        "
                    />
                    <text y="10" font-size="48">{{ digit }}</text>
                    <text y="42" font-size="21">{{ places[a.length - 1 - i] }}</text>
                </g>
            </g>

            <!-- 数据阅读 -->
            <g v-else-if="kind === 'table'">
                <g
                    v-for="(entry, i) in [
                        '组别',
                        '第一天',
                        '第二天',
                        '甲组',
                        a,
                        b,
                        '乙组',
                        values[2],
                        values[3]
                    ]"
                    :key="i"
                    :transform="
                        'translate(' +
                        (120 + (i % 3) * 140) +
                        ' ' +
                        (51 + Math.floor(i / 3) * 64) +
                        ')'
                    "
                >
                    <rect
                        x="-68"
                        y="-30"
                        width="136"
                        height="60"
                        rx="9"
                        :fill="i % 3 && i > 2 ? '#dcf5ed' : '#fce4a9'"
                    />
                    <text y="9">{{ entry }}</text>
                </g>
            </g>
            <g v-else-if="kind === 'bars'">
                <g
                    v-for="(v, i) in values"
                    :key="i"
                    :transform="'translate(' + (117 + i * 143) + ' 218)'"
                >
                    <rect
                        v-for="n in v"
                        :key="n"
                        x="-48"
                        :y="-n * 22"
                        width="96"
                        height="20"
                        rx="5"
                        :fill="['#4a97ca', '#fcad47', '#31a38a'][i]"
                    />
                    <text :y="-v * 22 - 6">{{ v }}</text>
                </g>
            </g>
            <g v-else-if="kind === 'line'">
                <path d="M52 11V192H480" stroke="#669690" fill="none" stroke-width="3" />
                <polyline
                    :points="values.map((v, i) => [94 + 111 * i, 192 - 20 * v].join(',')).join(' ')"
                    fill="none"
                    stroke="#268578"
                    stroke-width="6"
                />
                <g
                    v-for="(v, i) in values"
                    :key="i"
                    :transform="'translate(' + (94 + 111 * i) + ' 192)'"
                >
                    <circle :cy="-20 * v" r="7" fill="#db6247" />
                    <text :y="-20 * v - 10">{{ v }}</text>
                    <text y="30">第{{ i + 1 }}天</text>
                </g>
            </g>
            <g v-else-if="kind === 'point'" transform="translate(155 174)">
                <g v-for="n in 5" :key="n">
                    <path
                        :d="'M0 ' + (1 - n) * 36 + 'h208 M' + (n - 1) * 52 + ' 0v-144'"
                        stroke="#87b2a9"
                        stroke-width="2"
                    />
                    <text :x="(n - 1) * 52" y="32">{{ n }}</text>
                    <text x="-28" :y="(1 - n) * 36 + 8">{{ n }}</text>
                </g>
                <g
                    v-if="ticks"
                    class="trail"
                    :transform="'translate(' + (a - 1) * 52 + ' ' + (1 - b) * 36 + ')'"
                >
                    <path :d="'M0 0h' + shift.x + 'v' + shift.y" />
                    <circle r="6" fill="#258578" />
                </g>
                <text x="253" y="32">列</text>
                <text x="-68" y="-136">行</text>
                <text
                    :x="(a - 1) * 52"
                    :y="(1 - b) * 36 + 11"
                    font-size="40"
                    class="pointer"
                    :style="{ fill: '#d55732', transform: pointMove }"
                >
                    ★
                </text>
            </g>
            <!-- 平面与立体几何 -->
            <g
                v-else-if="kind === 'solid'"
                stroke="#276c71"
                stroke-width="3"
                stroke-linejoin="round"
                transform="translate(260 114)"
            >
                <g v-if="a === 'tube'">
                    <ellipse cy="65" rx="90" ry="35" fill="#72cdb5" />
                    <path d="M-90 65V-65H90V65" fill="#a5ebcf" />
                    <path d="M-90 65a90 35 0 0 1 180 0" fill="none" stroke-dasharray="7 6" />
                    <ellipse cy="-65" rx="90" ry="35" fill="#e2fcdb" />
                </g>
                <g v-else :transform="a === 'box' ? 'scale(1.65 0.85)' : ''">
                    <path d="M-96 -42H34V88H-96Z" fill="#78d2c0" />
                    <path d="M-96 -42L-36 -96H94L34 -42Z" fill="#cef5df" />
                    <path d="M34 -42L94 -96V34L34 88Z" fill="#38a496" />
                </g>
            </g>
            <g v-else-if="kind === 'angle'" transform="translate(260 189)">
                <path d="M-162 0a162 162 0 0 1 324 0" fill="#daf4ef" />
                <g
                    v-for="(n, i) in 19"
                    :key="n"
                    :transform="'rotate(' + -i * 10 + ') translate(162 0)'"
                >
                    <path d="M0 0h-13" stroke="#378981" stroke-width="2" />
                    <text
                        v-if="i % 3 === 0"
                        :transform="'rotate(' + i * 10 + ')'"
                        y="7"
                        :x="Math.sign(9 - i) * 21"
                        :dy="i === 9 ? -13 : 0"
                        font-size="19"
                    >
                        {{ i * 10 }}
                    </text>
                </g>
                <path v-if="ticks" class="trail" d="M0 0H145" :transform="'rotate(' + -a + ')'" />
                <path d="M0 0H145" stroke="#186a70" stroke-width="7" />
                <path
                    d="M0 0H145"
                    class="pointer"
                    :style="{ transform: 'rotate(' + (-a - delta) + 'deg)' }"
                    stroke="#df673a"
                    stroke-width="7"
                />
                <circle r="6" />
            </g>
            <g
                v-else-if="kind === 'triangle'"
                :transform="a === 60 ? 'translate(260 0)' : 'translate(300 0)'"
            >
                <path
                    :d="a === 60 ? 'M-110 208L0 17L110 208Z' : 'M-240 208L0 40L118 208Z'"
                    stroke="#448679"
                    fill="#c3efdd"
                    stroke-width="4"
                />
                <text :x="a === 60 ? -64 : -165" y="190">{{ a }}°</text>
                <text x="67" y="190">{{ b }}°</text>
                <text y="90">?</text>
            </g>
            <g v-else-if="kind === 'quad'">
                <path :d="polygons[a]" stroke="#20716a" stroke-width="4" fill="#a7e2ce" />
                <path
                    d="M189 36V194h16v-16h-16"
                    fill="none"
                    stroke="#b15230"
                    stroke-dasharray="6 3"
                    stroke-width="3"
                />
                <text x="215" y="129">高</text>
                <text x="250" y="222">{{ a === 'trap' ? '下底' : '底' }}</text>
                <text v-if="a === 'trap'" x="262" y="28">上底</text>
            </g>
            <g v-else-if="kind === 'circle' || kind === 'pie'" transform="translate(260 115)">
                <circle r="104" fill="#d1f3e9" stroke="#36897c" stroke-width="3" />
                <circle
                    v-if="kind === 'pie'"
                    r="52"
                    fill="none"
                    stroke="#175f83"
                    stroke-width="104"
                    pathLength="100"
                    :stroke-dasharray="a + ' 100'"
                    transform="rotate(-90)"
                />
                <g v-else>
                    <path d="M0 0H104" stroke="#cd5c44" stroke-width="5" />
                    <circle r="5" />
                    <text x="48" y="-11">{{ a }}</text>
                </g>
            </g>
        </svg>
        <!-- 手动推进时固定起点和题干，便于对照变化 -->
        <div v-if="motion" class="motion">
            <button :disabled="!ticks" @click="modelAction.adjust(0)">回起点</button>
            <output>{{ progressLabel }}</output>
            <button
                class="sunny"
                @click="modelAction.adjust(ticks === motion.count ? 0 : ticks + 1)"
                >{{ ticks === motion.count ? '再走一次' : motion.label }}</button
            >
        </div>
    </div>
</template>
<script setup>
    import { ref, computed } from 'vue';

    import MarketFruit from './MarketFruit.vue';

    const props = defineProps({ visual: { type: [Array, String], required: true } });
    const places = ['个', '十', '百', '千', '万', '十万', '百万', '千万', '亿', '十亿'];
    const polygons = {
        tri: 'M86 194L189 36L412 194Z',
        parallel: 'M86 194L189 36H458L355 194Z',
        trap: 'M86 194L189 36H335L435 194Z'
    };
    // 每道题重新挂载，局部点数和格子标记不带入下一题。
    const [kind, ...values] = Array.isArray(props.visual) ? props.visual : ['story'];
    const [a, b] = values;
    const modelBox = ['circle', 'pie', 'clock', 'solid', 'compass'].includes(kind)
        ? '88 0 344 230'
        : '0 0 520 230';
    const description = {
        shape: '图形队列',
        angle: '量角器',
        point: '星星坐标',
        clock: '时钟',
        place: '数位表',
        table: '两日得分',
        bars: '三组积木',
        compass: '指南针',
        ruler: '厘米尺',
        axis: '数轴',
        line: '四天的折线图',
        balls: '红蓝球',
        circle: '标有半径的圆',
        pie: '扇形统计图',
        triangle: '三角形',
        quad: '底与高',
        solid: '立体模型'
    }[kind];
    const ticks = ref(0);
    const marks = ref([]);
    const emit = defineEmits(['read']);
    const motion = computed(() => {
        const [, , c, d] = values;
        if (kind === 'point' && c && (a !== c || b !== d)) {
            return { count: Math.abs(c - a) + Math.abs(d - b), label: '走一格' };
        }
        if (kind === 'clock' && c) {
            const count = Math.ceil(c / 5);
            const move = Math.min(5, Math.max(1, c - 5 * ticks.value));
            return { count, step: 5, label: '拨' + move + '分' };
        }
        if (kind === 'clock') return { count: 12, step: 5, label: '拨5分' };
        if (kind === 'compass' && b)
            return { count: Math.abs(b) / 45, step: Math.sign(b) * 45, label: '转45°' };
        if (kind === 'axis' && b)
            return {
                count: Math.abs(b),
                step: Math.sign(b),
                label: b > 0 ? '升1度' : '降1度'
            };
        if (kind === 'angle' && b) {
            const count = Math.ceil(b / 10);
            const move = Math.min(10, Math.max(1, b - 10 * ticks.value));
            return { count, step: 10, label: '张开' + move + '°' };
        }
        return null;
    });
    const delta = computed(() => {
        const distance = ticks.value * (motion.value?.step ?? 0);
        if (kind === 'angle') return Math.min(distance, b);
        if (kind === 'clock' && values[2]) return Math.min(distance, values[2]);
        return distance;
    });
    const shift = computed(() => {
        if (!ticks.value) return { x: 0, y: 0 };
        const dx = values[2] - a;
        const horizontal = Math.min(ticks.value, Math.abs(dx));
        return {
            x: horizontal * Math.sign(dx) * 52,
            y: (ticks.value - horizontal) * Math.sign(b - values[3]) * 36
        };
    });
    const pointMove = computed(() => 'translate(' + shift.value.x + 'px,' + shift.value.y + 'px)');
    const progressLabel = computed(() => {
        if (!ticks.value) return '从这里开始';
        if (kind === 'point') return '走了' + ticks.value + '格';
        if (kind === 'clock') return '已走 ' + delta.value + '分钟';
        if (kind === 'axis') return (b > 0 ? '已升' : '已降') + Math.abs(delta.value) + '度';
        return '已转 ' + Math.abs(delta.value) + '°';
    });
    const tiles = computed(() => {
        if (kind === 'grid') return { cols: a, rows: b, total: a * b };
        if (kind !== 'parts') return null;
        let cols = b;
        if (b === 10) cols = 5;
        if (b === 9) cols = 3;
        if (b === 8) cols = 4;
        if (b >= 20) cols = 10;
        return { cols, rows: b / cols, total: b };
    });
    const modelAction = {
        adjust(value) {
            ticks.value = value;
            emit('read', progressLabel.value);
        },

        count(key) {
            if (!marks.value.includes(key)) marks.value.push(key);
            emit('read', String(marks.value.indexOf(key) + 1));
        },

        painted(n) {
            if (kind !== 'parts') return false;
            const initial = n <= a;
            return marks.value.includes(n) ? !initial : initial;
        },

        mark(key) {
            const index = marks.value.indexOf(key);
            if (index < 0) marks.value.push(key);
            else marks.value.splice(index, 1);
        }
    };
</script>
<style scoped lang="scss">
    div.diagram {
        height: 98%;
        width: 98%;
        display: grid;
        place-items: center;
        grid-template: minmax(0, 1fr) / minmax(0, 1fr);
        &.moving {
            grid-template-rows: minmax(0, 1fr) auto;
            gap: 1cqh;
        }
        .motion {
            display: flex;
            gap: 2cqw;
            align-items: center;
            output {
                font-size: clamp(12px, min(4.7cqh, 4.8cqw), 20px);
                font-weight: 800;
                min-width: 5em;
                text-align: center;
            }
            button {
                padding: 2px 6px;
                font-size: clamp(12px, min(5cqh, 4.6cqw), 18px);
                min-height: clamp(23px, 11cqh, 42px);
            }
        }
        @media (prefers-reduced-motion: no-preference) {
            .pointer {
                transition: transform 0.45s ease;
            }
        }
        .model {
            .trail {
                fill: none;
                stroke: #4a857a;
                stroke-width: 4;
                stroke-dasharray: 6 5;
                stroke-linecap: round;
            }
            width: 96%;
            height: 94%;
            max-height: 430px;
            fill: var(--ink);
            font: 800 24px var(--type);
            text-anchor: middle;
        }
    }
    div.orchard {
        display: grid;
        gap: 2cqh;
        justify-items: center;
        .plate {
            display: flex;
            align-items: center;
            justify-content: flex-start;
            --piece: min(calc(76cqw / var(--count)), calc(68cqh / var(--lines)));
            background: #fff4d4;
            border: 3px solid #fff;
            box-shadow:
                0 5px 0 #d78d49,
                0 8px 15px #86522733;
            border-radius: 40px;
            padding: 0 3cqw;
            width: calc(var(--piece) * var(--count) + 7cqw + 6px);
            height: calc(var(--piece) + 2cqh);
            button:enabled {
                position: relative;
                width: var(--piece);
                height: 100%;
                padding: 0;
                min-height: 0;
                border: 0;
                box-shadow: none;
                background: transparent;
                &:hover,
                &[aria-pressed='true'] {
                    background: transparent;
                    box-shadow: none;
                }
                &:hover svg {
                    transform: translateY(-2px);
                }

                display: grid;
                place-items: center;
                svg {
                    width: 96%;
                    max-height: 100%;
                }
                b {
                    position: absolute;
                    bottom: 10%;
                    display: grid;
                    place-items: center;
                    font-size: clamp(12px, calc(var(--piece) * 0.27), 42px);
                    width: 1.55em;
                    aspect-ratio: 1;
                    color: white;
                    background: #196353;
                    border-radius: 100%;
                    border: 2px solid white;
                }
            }
        }
        button.reset {
            position: absolute;
            bottom: 2%;
            right: 2%;
            min-height: 24px;
            font-size: clamp(12px, 4cqh, 16px);
            padding: 3px 6px;
        }
    }
    div.tiles {
        --cell: min(calc(86cqw / var(--cols)), calc(88cqh / var(--rows)), 27cqw);
        display: grid;
        grid-template-columns: repeat(var(--cols), var(--cell));
        grid-auto-rows: var(--cell);
        outline: 2px solid #49867b;
        border-radius: 3px;
        overflow: hidden;
        .restore {
            position: absolute;
            right: 1cqw;
            bottom: 1cqh;
            font-size: clamp(12px, 4cqh, 16px);
            min-height: 23px;
            padding: 2px 5px;
        }
        button:enabled:not(.restore) {
            padding: 0;
            border-radius: 0;
            min-height: 0;
            line-height: 1;
            border: 1px solid #49867b;
            background: #fffdf2;
            box-shadow: none;
            color: #243d5c;
            font-size: min(calc(var(--cell) * 0.65), 32px);
            @media (prefers-reduced-motion: no-preference) {
                transition: background-color 0.23s ease;
            }
            &.paint {
                background: #62d1b2;
                &:hover,
                &[aria-pressed='true'] {
                    background: #62d1b2;
                }
            }
            &:hover,
            &:focus-visible {
                box-shadow: inset 0 0 0 3px #344887;
                outline: none;
            }
            &[aria-pressed='true'] {
                color: #763219;
                box-shadow: none;
            }
            &.changed {
                box-shadow: inset 0 0 0 2px #e78c29;
            }
        }
    }
    .story {
        width: 100%;
        display: grid;
        justify-items: center;
        gap: 3cqh;
        img {
            width: min(27cqw, 37cqh);
            max-height: 37cqh;
        }
        strong {
            font: 800 clamp(14px, min(calc(138cqw / var(--size)), 16cqh), 64px)/1.4 var(--type);
            white-space: pre-wrap;
            max-width: 95%;
            text-align: center;
            text-wrap: balance;
        }
    }
</style>
