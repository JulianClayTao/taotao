<template>
    <!-- 武将演出位于将名上方，随当前结算挂载并从第一帧开始播放 -->
    <svg
        class="skill-emblem"
        :data-skill="cue.name"
        :style="{ color: TONES[cue.name] || skillShows[cue.name]?.color }"
        viewBox="0 0 240 126"
        aria-hidden="true"
    >
        <defs>
            <linearGradient id="kingdom-skill-metal" x2="0.8" y2="1">
                <stop stop-color="#fff2c8" />
                <stop offset=".42" stop-color="currentColor" />
                <stop offset=".52" stop-color="#fff2c8" />
                <stop offset=".58" stop-color="currentColor" />
                <stop offset="1" stop-color="#604555" />
            </linearGradient>
        </defs>

        <!-- 关羽挥刀，张飞的吼声从虎面向外震开 -->
        <g v-if="cue.name === '武圣'" class="blade">
            <path class="trail" d="M14 100Q64 5 215 16Q103 20 48 85Q115 36 229 30Q88 55 28 118Z" />
            <g class="stroke">
                <path d="M48 116L141 49" fill="none" stroke-width="6" />
                <path d="M128 52Q152 24 183 27L176 34Q201 34 220 10Q212 56 158 64L148 58L133 65Z" />
                <path d="M136 55Q177 52 203 33" class="detail" />
            </g>
        </g>
        <g v-else-if="cue.name === '咆哮'" class="roar">
            <g class="waves" fill="none" stroke-width="4">
                <path
                    d="M77 35Q40 62 77 96M60 23Q6 61 60 109M163 35Q200 62 163 96M180 23Q234 61 180 109"
                />
            </g>
            <path
                d="M80 20L103 32L120 26L137 32L160 20L156 55L162 72L146 90L137 110L120 119L103 110L94 90L78 72L84 55Z"
            />
            <path
                class="detail"
                d="M90 47L110 54L104 60ZM150 47L130 54L136 60ZM111 72L129 72L120 80ZM105 84L110 98L115 89L125 89L130 98L135 84M110 35L120 43L130 35"
            />
        </g>

        <!-- 赵云转牌时显示本次真实的转换方向；马超以骑影跨越距离 -->
        <g v-else-if="cue.name === '龙胆'" class="conversion">
            <g class="source-card">
                <rect x="45" y="36" width="56" height="76" rx="5" />
                <text x="73" y="86">{{ cue.convertedTo === '闪' ? '杀' : '闪' }}</text>
            </g>
            <path class="spear" d="M27 99L155 44L142 41L207 17L169 58L166 49Z" />
            <g class="result-card">
                <rect x="141" y="23" width="56" height="76" rx="5" />
                <text x="169" y="73">{{ cue.convertedTo }}</text>
            </g>
        </g>
        <g v-else-if="cue.name === '马术'" class="charge">
            <path
                class="dust"
                d="M19 80H77M6 90H66M26 104H94M41 54H76"
                fill="none"
                stroke-width="3"
            />
            <g class="steed">
                <path
                    d="M47 67Q62 46 83 54Q103 43 127 51L145 35L151 17L161 22L168 13L173 29L191 42L184 51L165 45L152 66L170 69L182 89L177 96L162 79L145 79L136 88L155 107L147 111L123 89L127 76L104 77L86 94L64 100L60 95L79 85L88 69Q72 60 65 69L49 80L33 80Z"
                />
                <path class="detail" d="M142 41L125 44L138 31L125 32L144 23M165 32L170 34" />
            </g>
        </g>

        <!-- 黄月英推演星图，黄盖的将印从体力裂痕处分开 -->
        <g v-else-if="cue.name === '集智'" class="stars">
            <circle
                class="dial"
                cx="120"
                cy="64"
                r="49"
                fill="none"
                stroke-dasharray="1 6"
                stroke-width="4"
            />
            <path
                class="chart"
                pathLength="1"
                d="M40 83L69 42L96 55L122 26L143 61L171 48L201 79L143 61L112 103L96 55"
                fill="none"
                stroke-width="2"
            />
            <path
                v-for="[x, y] in STARS"
                :key="x"
                :transform="'translate(' + x + ' ' + y + ')'"
                d="M0 -6L2 -2L6 0L2 2L0 6L-2 2L-6 0L-2 -2Z"
            />
        </g>
        <g v-else-if="cue.name === '苦肉'" class="fracture">
            <path
                class="shard left"
                d="M119 13L129 40L113 57L123 68L102 98L74 75L66 54L75 37L96 32Z"
            />
            <path
                class="shard right"
                d="M133 20L161 31L174 47L169 67L137 105L113 118L130 70L120 58L139 40Z"
            />
            <path
                class="spark"
                d="M86 21L74 8M65 34L42 26M160 91L178 105M174 80L201 85"
                fill="none"
                stroke-width="3"
            />
        </g>

        <!-- 华佗合瓣成桃，周瑜展羽扇，孙尚香张弓脱弦 -->
        <g v-else-if="cue.name === '急救'" class="peach">
            <path
                class="leaf"
                d="M119 48Q103 10 69 17Q76 45 119 48ZM123 44Q128 15 159 14Q155 34 123 44Z"
            />
            <path
                class="fruit"
                d="M120 49Q136 33 151 42Q179 53 156 84Q141 102 120 112Q99 101 84 83Q64 53 88 43Q103 36 120 49Z"
            />
            <path class="vein" d="M128 52Q145 63 125 88M52 55V71M44 63H60M184 36V48M178 42H190" />
        </g>
        <g v-else-if="cue.name === '英姿'" class="fan">
            <g
                v-for="angle in FAN_ANGLES"
                :key="angle"
                class="feather"
                :style="{ '--spread': angle + 'deg' }"
            >
                <path d="M120 102Q100 63 119 10Q140 41 130 69L126 68L126 81Z" />
                <path class="detail" d="M120 99L121 29M121 64L114 53M121 52L129 40" />
            </g>
            <circle cx="120" cy="102" r="5" />
        </g>
        <g v-else-if="cue.name === '枭姬'" class="bow">
            <path
                d="M83 8Q92 19 110 28Q132 39 131 63Q132 87 110 98Q92 106 83 118Q91 97 105 87Q122 77 119 63Q122 49 105 39Q91 28 83 8Z"
            />
            <path class="string" d="M83 10L63 63L83 116" fill="none" />
            <path
                class="arrow"
                d="M51 62L39 52L57 55L69 61H155L149 56L172 63L149 70L155 65H69L57 71L39 74Z"
            />
        </g>
        <g v-else class="skill-seal">
            <path d="M72 20H168L180 32V98L168 110H72L60 98V32Z" fill="#492e29" />
            <path
                class="engraving"
                :d="skillMarks[cue.name]"
                pathLength="1"
                transform="translate(84 26) scale(3)"
            />
        </g>
    </svg>
</template>

<script setup>
    import { skillMarks } from '@/config/skillMarks';
    import { skillShows } from '@/config/skillShows';

    defineProps({ cue: { type: Object, required: true } });

    const TONES = {
        武圣: '#48b087',
        咆哮: '#df9955',
        龙胆: '#86c9ee',
        马术: '#c78d4c',
        集智: '#a1c6ff',
        苦肉: '#d15655',
        急救: '#89dbaa',
        英姿: '#94c7c8',
        枭姬: '#d889aa'
    };
    const STARS = [
        [40, 83],
        [69, 42],
        [96, 55],
        [122, 26],
        [143, 61],
        [171, 48],
        [201, 79],
        [112, 103]
    ];
    const FAN_ANGLES = [-61, -40, -20, 0, 20, 40, 61];
</script>

<style scoped lang="scss">
    .skill-emblem {
        position: absolute;
        bottom: calc(55% + clamp(24px, 9cqmin, 64px));
        left: 50%;
        width: min(76cqw, 43cqmin, 400px);
        transform: translateX(-50%);
        overflow: visible;
        fill: url(#kingdom-skill-metal);
        stroke: #fff1c7;
        stroke-width: 1.5;
        stroke-linejoin: round;
        filter: drop-shadow(0 2px 3px #070c15) drop-shadow(0 0 5px var(--glow));
        .detail {
            fill: none;
            stroke: #31271f;
            stroke-width: 3;
        }
        .blade {
            .trail {
                fill: #8ae2c365;
                stroke: none;
                animation: cut var(--duration) ease-out both;
            }
            .stroke {
                transform-origin: 48px 116px;
                animation: swing var(--duration) ease-out both;
            }
        }
        .skill-seal {
            transform-origin: center;
            animation: bloom var(--duration) ease-out both;
            .engraving {
                fill: none;
                stroke: #ffe8b5;
                stroke-width: 1;
                stroke-linecap: round;
                stroke-dasharray: 1;
                animation: trace var(--duration) ease-out both;
            }
        }
        .roar {
            .waves {
                transform-origin: 120px 64px;
                animation: roar-wave var(--duration) ease-out both;
            }
        }
        .conversion {
            rect {
                fill: #22485c;
                stroke: #b9efff;
            }
            text {
                stroke: none;
                text-anchor: middle;
                font: bold 28px serif;
            }
            .source-card {
                animation: turn-away var(--duration) ease-in-out both;
                transform-origin: 73px 70px;
            }
            .result-card {
                animation: reveal-card var(--duration) ease-out both;
                transform-origin: 169px 60px;
            }
            .spear {
                animation: loose var(--duration) ease-out both;
            }
        }
        .charge {
            .steed {
                animation: gallop var(--duration) ease-out both;
            }
            .dust {
                animation: cut var(--duration) ease-out both;
            }
        }
        .stars {
            .dial {
                transform-origin: 120px 64px;
                animation: dial-turn var(--duration) linear both;
            }
            .chart {
                stroke: #bdd9ff;
                stroke-dasharray: 1;
                animation: trace var(--duration) ease-out both;
            }
        }
        .fracture {
            .left {
                --split: -13px;
                --tilt: -9deg;
            }
            .right {
                --split: 13px;
                --tilt: 9deg;
            }
            .shard {
                transform-origin: center;
                animation: shatter var(--duration) ease-out both;
            }
            .spark {
                animation: roar-wave var(--duration) ease-out both;
                transform-origin: center;
            }
        }
        .peach {
            .leaf {
                fill: #92e4aa;
                transform-origin: 120px 48px;
                animation: bloom var(--duration) ease-out both;
            }
            .fruit {
                fill: #f4a8a7;
                animation: gather var(--duration) ease-out both;
            }
            .vein {
                fill: none;
                stroke: #fff5cb;
                stroke-width: 3;
                animation: gather var(--duration) ease-out both;
            }
        }
        .fan {
            .feather {
                transform-origin: 120px 102px;
                transform: rotate(var(--spread));
                animation: unfold var(--duration) ease-out both;
            }
        }
        .bow {
            .string {
                transform-origin: 83px 63px;
                animation: bowstring var(--duration) ease-out both;
            }
            .arrow {
                animation: loose var(--duration) ease-out both;
            }
        }
        @media (prefers-reduced-motion: reduce) {
            * {
                animation: none !important;
            }
            .fracture .shard {
                transform: translateX(var(--split));
            }
        }
    }
    @keyframes cut {
        from {
            clip-path: inset(0 100% 0 0);
        }
        48%,
        to {
            clip-path: inset(0);
        }
    }
    @keyframes swing {
        from {
            transform: rotate(-48deg);
        }
        42% {
            transform: rotate(6deg);
        }
        65%,
        to {
            transform: none;
        }
    }
    @keyframes roar-wave {
        from {
            transform: scale(0.48);
            opacity: 0;
        }
        32% {
            opacity: 1;
        }
        to {
            transform: scale(1.3);
            opacity: 0.2;
        }
    }
    @keyframes turn-away {
        0%,
        24% {
            transform: none;
        }
        72%,
        to {
            transform: scaleX(0.16) translateY(-8px);
            opacity: 0.45;
        }
    }
    @keyframes reveal-card {
        0%,
        20% {
            transform: scaleX(0.05);
            opacity: 0;
        }
        65%,
        to {
            transform: none;
            opacity: 1;
        }
    }
    @keyframes gallop {
        from {
            transform: translate(-55px, 8px);
        }
        32% {
            transform: translate(-22px, -6px) rotate(-2deg);
        }
        56% {
            transform: translate(0, 3px);
        }
        to {
            transform: translate(17px, -4px);
        }
    }
    @keyframes dial-turn {
        from {
            transform: rotate(-50deg);
        }
        to {
            transform: rotate(12deg);
        }
    }
    @keyframes trace {
        from {
            stroke-dashoffset: 1;
        }
        75%,
        to {
            stroke-dashoffset: 0;
        }
    }
    @keyframes shatter {
        0%,
        24% {
            transform: none;
        }
        48% {
            transform: translateX(var(--split)) rotate(var(--tilt));
        }
        to {
            transform: translateX(var(--split));
        }
    }
    @keyframes bloom {
        from {
            transform: scale(0.35);
        }
        65%,
        to {
            transform: none;
        }
    }
    @keyframes gather {
        from {
            transform: translateY(18px);
            opacity: 0.1;
        }
        64%,
        to {
            transform: none;
            opacity: 1;
        }
    }
    @keyframes unfold {
        from {
            transform: rotate(0deg);
        }
        68%,
        to {
            transform: rotate(var(--spread));
        }
    }
    @keyframes bowstring {
        0%,
        32% {
            transform: scaleX(1.5);
        }
        48% {
            transform: scaleX(-0.28);
        }
        70%,
        to {
            transform: scaleX(0.1);
        }
    }
    @keyframes loose {
        0%,
        32% {
            transform: translateX(-15px);
        }
        58%,
        to {
            transform: translateX(42px);
        }
    }
</style>
