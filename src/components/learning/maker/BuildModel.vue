<template>
    <!-- 纸梁挠度为示意，屏幕载荷不写入实测记录 -->
    <g v-if="kind === 'bridge'">
        <circle cx="79" cy="55" r="30" fill="#ffc757" />
        <path d="M0 127Q100 55 212 129T500 98V239H0Z" fill="#93d5ae" />
        <path d="M0 176Q85 117 188 170T500 156V219H0Z" fill="#56b08e" />
        <path d="M359 61Q353 39 376 37Q400 4 421 36Q459 36 452 61Z" fill="#fffefa" />
        <path d="M0 207Q64 191 144 212T302 211T500 206V280H0" fill="#67c6d7" />
        <path d="M157 235h72m55 9h41m-92 17h35" stroke="#d1fbfa" stroke-width="6" />
        <g v-for="x in [10, 374]" :key="x" :transform="'translate(' + x + ' 0)'">
            <path d="M0 232Q63 200 97 221L130 280H0" fill="#87b654" />
            <rect
                x="3"
                y="135"
                width="112"
                height="90"
                rx="8"
                :fill="x === 10 ? '#287983' : '#dd733f'"
            />
            <path d="M13 145H105V215H13Z" fill="#fff1cc" />
            <path d="M20 157h72m-48 13h54m-78 15h73m-50 14h54" stroke="#d9b77e" stroke-width="3" />
        </g>
        <path
            :d="'M54 133Q250 ' + (133 + 2 * bend) + ' 446 133'"
            stroke="#a46a37"
            stroke-width="12"
            fill="none"
        />
        <path
            :d="'M54 131Q250 ' + (131 + 2 * bend) + ' 446 131'"
            stroke="#ffdd80"
            stroke-width="7"
            fill="none"
        />
        <g :transform="'translate(250 ' + (126 + bend) + ')'">
            <g v-for="n in 5" :key="n" :opacity="Math.min(1, Math.max(0, p * 5 - n + 1))">
                <rect
                    x="-37"
                    :y="-22 * n"
                    width="74"
                    height="22"
                    rx="5"
                    :fill="n % 2 ? '#ec8053' : '#faaf3c'"
                    stroke="#ac482e"
                    stroke-width="3"
                />
                <path :d="'M-24 ' + (8 - n * 22) + 'h26'" stroke="#ffd8a6" stroke-width="5" />
            </g>
        </g>
        <path
            v-if="mode"
            :d="
                'M54 134Q250 ' +
                (134 + 2 * bend) +
                ' 446 134V110Q250 ' +
                (110 + 2 * bend) +
                ' 54 110Z'
            "
            fill="#ffda7d"
            stroke="#b7772b"
            stroke-width="3"
        />
    </g>
    <g v-else-if="kind === 'ramp'">
        <path
            :d="'M31 233V' + (233 - rise) + 'L306 233Z'"
            fill="#ffcf78"
            stroke="#af683a"
            stroke-width="5"
        />
        <path d="M26 235H481" stroke="#599d78" stroke-width="9" />
        <g :transform="'translate(' + car.x + ' ' + car.y + ') rotate(' + car.angle + ')'">
            <path
                d="M-36-21L-22-27L-12-47H9L29-28L41-23V-8H-35Z"
                fill="#e96648"
                stroke="#9d432e"
                stroke-width="3"
            />
            <path d="M-16-29L-9-43H7L20-29Z" fill="#c3f4ff" />
            <g v-for="x in [-20, 23]" :key="x"
                ><circle :cx="x" cy="-10" r="11" fill="#253e58" /><circle
                    :cx="x"
                    cy="-10"
                    r="5"
                    fill="#a5c8c7"
            /></g>
        </g>
        <path d="M309 249h124m-15-9l17 9-17 9" fill="none" stroke="#327779" stroke-width="4" />
    </g>
    <g v-else-if="kind === 'tower'">
        <rect x="53" y="237" width="398" height="17" rx="7" fill="#b07647" />
        <g
            v-for="n in 4"
            :key="n"
            :transform="
                'translate(' + (mode ? 130 + (n - 1) * 37 : 185) + ' ' + (237 - n * 52) + ')'
            "
            :opacity="Math.max(0.13, Math.min(1, p * 4 - n + 1))"
        >
            <rect
                width="130"
                height="51"
                rx="8"
                :fill="['#e57d49', '#47878f', '#f6b63e', '#e35f71'][n - 1]"
                stroke="#724934"
                stroke-width="3"
            />
            <path d="M14 12H62" stroke="#fff" stroke-width="5" opacity=".55" />
        </g>
        <!-- 等质量积木逐层错开，虚线指向各层中心的平均位置 -->
        <path
            :d="'M' + (mode ? 195 + 18.5 * Math.max(0, p * 4 - 1) : 250) + ' 18v228'"
            stroke="#643631"
            stroke-width="4"
            stroke-dasharray="6 9"
        />
    </g>
    <g v-else-if="kind === 'lever'">
        <path
            :d="'M' + (pivot - 48) + ' 234l48-85 48 85Z'"
            fill="#fdac43"
            stroke="#ad5a2b"
            stroke-width="4"
        />
        <g :transform="'rotate(' + (p * 17 - 7) + ' ' + pivot + ' 151)'">
            <rect x="37" y="130" width="426" height="21" rx="5" fill="#478e91" />
            <rect
                x="56"
                y="57"
                width="73"
                height="73"
                rx="8"
                fill="#f98159"
                stroke="#ba5534"
                stroke-width="4"
            />
            <path d="M67 68L116 118M116 68L67 118" stroke="#ffca73" stroke-width="8" />
            <path
                d="M430 51V110M411 92L430 112L449 92"
                stroke="#c64d38"
                stroke-width="10"
                fill="none"
            />
        </g>
        <circle :cx="pivot" cy="151" r="12" fill="#ffecae" stroke="#864e31" stroke-width="4" />
    </g>
    <g v-else>
        <path d="M62 37H438M62 239H438" stroke="#5698a8" stroke-width="3" stroke-dasharray="7 9" />
        <rect x="46" y="243" width="408" height="16" fill="#499c8f" rx="8" />
        <g
            :opacity="mode ? 0.52 : 1"
            :transform="
                'translate(' +
                (145 + Math.sin(p * 11) * 48) +
                ' ' +
                (34 + p * 188) +
                ') rotate(' +
                Math.cos(p * 11) * 13 +
                ')'
            "
        >
            <path d="M-57 6L-34-22L61-14L32 10Z" fill="#fffdf3" stroke="#285d89" stroke-width="4" />
            <path d="M-34-11L32-7M-37-3L15 1" stroke="#68b4cd" stroke-width="3" />
        </g>
        <g
            :opacity="mode ? 1 : 0.52"
            :transform="
                'translate(355 ' +
                (32 + Math.min(p * p * 2.9, 1) * 185) +
                ') rotate(' +
                p * 155 +
                ')'
            "
        >
            <path
                d="M-21-4L-7-21L17-18L24 4L4 23L-18 15Z"
                stroke="#975e27"
                stroke-width="4"
                fill="#ffd27c"
            />
            <path
                d="M-16 2L0-5L17 8M-4 15L0-5L12-19"
                fill="none"
                stroke="#d48947"
                stroke-width="4"
            />
        </g>
    </g>
</template>

<script setup>
    import { computed } from 'vue';

    const props = defineProps({ kind: String, mode: Number, p: Number });

    const bend = computed(() => props.p * (props.mode ? 9 : 54));
    const rise = computed(() => (props.mode ? 136 : 74));
    const pivot = computed(() => (props.mode ? 163 : 250));
    const car = computed(() => {
        const d = Math.min(1, props.p * props.p * (props.mode ? 2.7 : 1.7));
        const run = Math.max(0, props.p - Math.sqrt(1 / (props.mode ? 2.7 : 1.7)));
        return {
            x: 67 + 239 * d + run * 325,
            y: 231 - (rise.value * (1 - d) * 239) / 275,
            angle: d < 1 ? (Math.atan(rise.value / 275) * 180) / Math.PI : 0
        };
    });
</script>
