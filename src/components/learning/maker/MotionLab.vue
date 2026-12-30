<template>
    <!-- 偏心圆的最高点托住水平板。两根轴固定，只有右边的偏心距和相位可调 -->
    <svg
        v-if="kind === 'cam'"
        class="mechanism"
        viewBox="0 0 500 347"
        role="img"
        :aria-label="'左兔偏心一格，右兔偏心' + a + '格'"
    >
        <rect x="16" y="12" width="468" height="324" rx="34" fill="#fff5d6" />
        <path
            d="M20 16 Q115 77 250 20 Q370 77 480 16"
            fill="none"
            stroke="#c8966b"
            stroke-width="2"
        />
        <path d="M17 14L48 27L17 102ZM483 14L452 27L483 102Z" fill="#ee755a" />
        <path d="M42 302H458" stroke="#995536" stroke-width="12" stroke-linecap="round" />
        <g v-for="(r, i) in [1, a]" :key="i" :transform="'translate(' + (134 + 232 * i) + ' 217)'">
            <g v-for="n in 7" :key="n" :transform="'translate(0 ' + (-24 - n * 8) + ')'">
                <path d="M-90 0h15" stroke="#b17053" stroke-width="2" />
                <path d="M-75 0H75" stroke="#e9d4b2" stroke-dasharray="4 6" />
            </g>
            <g
                class="lift"
                :style="{
                    '--y':
                        -60 +
                        8 *
                            r *
                            Math.cos(
                                (angle * Math.PI) / 180 + (motionAction.phase(i) * Math.PI) / 180
                            ) +
                        'px'
                }"
            >
                <g stroke="#74432b" stroke-width="3">
                    <ellipse
                        cx="-15"
                        cy="-58"
                        rx="10"
                        ry="23"
                        transform="rotate(-9 -15 -58)"
                        fill="#fffdf7"
                    />
                    <ellipse
                        cx="15"
                        cy="-58"
                        rx="10"
                        ry="23"
                        transform="rotate(9 15 -58)"
                        fill="#fffdf7"
                    />
                    <rect x="-33" y="-51" width="66" height="48" rx="22" fill="#fffdf7" />
                    <path d="M-6 -21Q0 -13 6 -21" fill="none" />
                    <circle v-for="x in [-13, 13]" :key="x" :cx="x" cy="-29" r="2.5" />
                    <rect
                        x="-57"
                        y="-6"
                        width="114"
                        height="12"
                        rx="6"
                        :fill="i ? '#ff8460' : '#55c3bc'"
                    />
                </g>
                <ellipse
                    v-for="x in [-22, 22]"
                    :key="x"
                    :cx="x"
                    cy="-21"
                    rx="6"
                    ry="4"
                    fill="#ffb69b"
                />
            </g>
            <g class="rotor" :style="{ '--turn': angle + motionAction.phase(i) + 'deg' }">
                <circle
                    :cy="r * 8"
                    r="54"
                    :fill="i ? '#ee7552' : '#31adae'"
                    stroke="#74432b"
                    stroke-width="3"
                />
                <circle
                    :cy="r * 8"
                    r="41"
                    stroke="#ffeaba"
                    fill="none"
                    stroke-width="4"
                    stroke-dasharray="10 5"
                />
                <path :d="'M0 0v' + r * 8" stroke="#684234" stroke-width="4" />
                <circle :cy="r * 8" r="6" fill="#ffdb56" />
            </g>
            <circle r="5" fill="#fff" stroke="#623929" stroke-width="3" />
            <text y="107">{{ i ? '右轮 · 偏 ' + a + ' 格' : '左轮 · 偏 1 格' }}</text>
        </g>
        <text x="250" y="78" font-size="15">白点是轴</text>
        <text x="250" y="100" font-size="15">黄点是圆心</text>
    </svg>

    <!-- 皮带两段取两圆的公切线。圈数按无滑动传动比换算 -->
    <svg
        v-else-if="kind === 'belt'"
        class="mechanism"
        viewBox="0 0 500 294"
        role="img"
        :aria-label="c ? '交叉皮带' : '平行皮带'"
    >
        <rect x="12" y="10" width="476" height="274" rx="36" fill="#fffbdf" />
        <text x="250" y="40">{{ c ? '交叉带 · 反向' : '平行带 · 同向' }}</text>
        <g fill="none" stroke-linecap="round">
            <path
                v-for="(path, i) in tangents"
                :key="i"
                :d="path"
                stroke="#463d4d"
                stroke-width="11"
            />
            <path
                v-for="(path, i) in tangents"
                :key="'line' + i"
                :d="path"
                stroke="#d4ad87"
                stroke-width="3"
                stroke-dasharray="8 10"
            />
        </g>
        <g v-for="(r, i) in [a, b]" :key="i" :transform="'translate(' + (113 + 274 * i) + ' 146)'">
            <circle
                :r="42 * r"
                stroke="#473748"
                stroke-width="10"
                :fill="i ? '#ffa64b' : '#44bbb7'"
            />
            <g
                class="rotor"
                :style="{ '--turn': (i ? ((angle * a) / b) * (c ? -1 : 1) : angle) + 'deg' }"
            >
                <path
                    v-for="n in 6"
                    :key="n"
                    :transform="'rotate(' + n * 60 + ')'"
                    :d="'M0 0v-' + (42 * r - 12)"
                    stroke="#fff9d9"
                    stroke-linecap="round"
                    stroke-width="9"
                />
                <circle :cy="-42 * r + 12" r="10" fill="#d53234" stroke="#fff" stroke-width="3" />
            </g>
            <circle r="11" fill="#fffbe1" stroke="#664933" stroke-width="4" />
            <text y="118">{{ i ? '右轮' : '左轮' }} · 半径 {{ r }}</text>
        </g>
        <text x="250" y="264" font-size="16">{{ angle }}°</text>
    </svg>

    <!-- 曲柄销的横坐标决定推杆位置，纵向自由滑动 -->
    <svg
        v-else
        class="mechanism"
        viewBox="0 0 500 310"
        role="img"
        :aria-label="'转过' + angle + '度'"
    >
        <rect x="8" y="8" width="484" height="294" rx="32" fill="#fff9df" />
        <text x="250" y="40">顺时针 {{ angle }}° · 红点离轴 {{ a }} 格</text>
        <g transform="translate(172 160)" stroke-width="4" stroke="#624635">
            <circle r="99" fill="#269eaa" />
            <circle
                v-for="i in 3"
                :key="i"
                :r="i * 27"
                fill="none"
                stroke="#ffffff7a"
                stroke-dasharray="4 8"
            />
            <g class="rotor" :style="{ '--turn': angle + 'deg' }">
                <path
                    :d="'M0 0H' + a * 27"
                    stroke-linecap="round"
                    stroke="#f9dd99"
                    stroke-width="12"
                />
            </g>
            <g
                class="shuttle"
                :style="{ '--x': 27 * a * Math.cos((angle * Math.PI) / 180) + 'px' }"
            >
                <rect x="11" y="-10" width="187" height="20" fill="#ffb45b" />
                <rect x="177" y="-40" width="23" height="80" rx="7" fill="#ee7252" />
                <rect x="-16" y="-100" width="32" height="200" rx="16" fill="#ffbd60" />
                <rect x="-9" y="-93" width="18" height="186" rx="9" fill="#593624" />
                <circle
                    class="pin"
                    :style="{ '--y': 27 * a * Math.sin((angle * Math.PI) / 180) + 'px' }"
                    r="9"
                    fill="#ed433c"
                    stroke="white"
                    stroke-width="3"
                />
            </g>
        </g>
        <path
            d="M286 106H458M286 214H458"
            stroke="#864f35"
            stroke-width="7"
            stroke-linecap="round"
        />
        <g v-for="x in 7" :key="x" :transform="'translate(' + (360 + (x - 4) * 27) + ' 213)'">
            <path d="M0 0v14" stroke="#744533" stroke-width="3" />
            <text y="36" font-size="16">{{ x === 4 ? '中' : Math.abs(x - 4) }}</text>
        </g>
        <path
            v-if="!state.free"
            :transform="'translate(' + (360 + 27 * target) + ' 260)'"
            d="M0 0l-10 15h20Z"
            fill="#df472c"
        />
        <text x="172" y="289" font-size="16">看橙色挡板的中心</text>
    </svg>
</template>
<script setup>
    import { computed } from 'vue';

    const props = defineProps({
        kind: String,
        data: Object,
        state: Object,
        frame: Object,
        cursor: Number
    });
    const a = computed(() => props.state.values[0]);
    const b = computed(() => props.state.values[1]);
    const c = computed(() => props.state.values[2]);
    const target = computed(
        () => props.data.goals[Math.min(props.state.index, props.data.goals.length - 1)]
    );
    const angle = computed(() => {
        if (props.frame) return props.frame.angle;
        if (props.kind === 'slider') return 90 * (b.value || 4);
        return 0;
    });
    const tangents = computed(() => {
        const r1 = a.value * 42;
        const r2 = b.value * 42 * (c.value ? -1 : 1);
        const x = (r1 - r2) / 274;
        const y = Math.sqrt(1 - x * x);
        return [-y, y].map(
            (s) =>
                'M' +
                (113 + r1 * x) +
                ' ' +
                (146 + r1 * s) +
                'L' +
                (387 + r2 * x) +
                ' ' +
                (146 + r2 * s)
        );
    });
    const motionAction = {
        phase(i) {
            return i && b.value ? 180 : 0;
        }
    };
</script>
<style lang="scss" scoped>
    .mechanism {
        text {
            text-anchor: middle;
            fill: #633827;
            font-weight: 800;
        }
        .rotor {
            transform: rotate(var(--turn));
        }
        .lift,
        .pin {
            transform: translateY(var(--y));
        }
        .shuttle {
            transform: translateX(var(--x));
        }
        @media (prefers-reduced-motion: no-preference) {
            .rotor,
            .lift,
            .shuttle,
            .pin {
                transition: transform 0.44s linear;
            }
        }
    }
</style>
