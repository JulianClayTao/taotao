<template>
    <!-- 各展区共用本地时间，工具目录采用紧凑表盘。 -->
    <button
        v-panel-press
        type="button"
        class="clock panel-control"
        :class="variant"
        :aria-label="`本地时间 ${time}，点亮表盘`"
        title="点亮表盘"
    >
        <time :datetime="time">
            <StudyClockFace v-if="variant === 'learn'" :time="time" />
            <span v-else-if="variant === 'catalog'" class="local-time">
                <svg viewBox="0 0 24 24" aria-hidden="true">
                    <circle cx="12" cy="12" r="9" />
                    <path d="M12 6v6l4 2" /></svg
                >{{ time }}
            </span>
            <svg v-else viewBox="0 0 280 78" aria-hidden="true" focusable="false">
                <!-- 有厚度的卡壳、玻璃内窗与底部金手指 -->
                <path class="shell" d="M10 2H263L278 17V65L268 75H12L2 65V10Z" />
                <path class="rim" d="M4 12L12 4H262L273 15M4 14V57" />
                <path class="lip" d="M4 61L14 71H266L276 61V65L267 74H13L4 65Z" />
                <path
                    id="clock-main-glass"
                    class="glass"
                    d="M19 9H193L200 16V60L194 66H19L12 59V16Z"
                />
                <path
                    id="clock-second-glass"
                    class="glass"
                    d="M211 12H257L266 21V55L257 64H211L205 58V18Z"
                />
                <path class="pins" d="M31 72H84" stroke-dasharray="4 3" />

                <!-- 发光段随本地时间点亮，未通电的段保留暗纹 -->
                <g
                    v-for="(slot, index) in DIGIT_SLOTS"
                    :key="slot.position"
                    :transform="slot.transform"
                    :class="index < 4 ? 'main-digit' : 'second-digit'"
                >
                    <path
                        v-for="(shape, segment) in SEGMENTS"
                        :key="segment"
                        :d="shape"
                        :class="{ lit: DIGITS[time[slot.position]].includes(segment) }"
                    />
                </g>
                <path class="colon" d="M101 24H107V30H101ZM99 45H105V51H99Z" />
                <text class="unit" x="236" y="24" text-anchor="middle">SEC</text>
                <defs>
                    <clipPath id="clock-glass-clip">
                        <use href="#clock-main-glass" />
                        <use href="#clock-second-glass" />
                    </clipPath>
                </defs>
                <g clip-path="url(#clock-glass-clip)">
                    <path class="scan" d="M0 8H16L-8 66H-24Z" />
                </g>
            </svg>
        </time>
    </button>
</template>

<script setup>
    import { ref, onMounted, onBeforeUnmount } from 'vue';

    import StudyClockFace from './StudyClockFace.vue';

    import { vPanelPress } from '@/utils/panelPress';

    defineProps({ variant: { type: String, default: 'games' } });

    // 七段按顶部开始顺时针排列，中横为 g。
    const SEGMENTS = {
        a: 'M4 0H22L25 3L21 7H5L1 3Z',
        b: 'M26 4V19L23 22L20 19V9Z',
        c: 'M23 24L26 27V42L20 37V27Z',
        d: 'M5 39H21L25 43L22 46H4L1 43Z',
        e: 'M3 24L6 27V37L0 42V27Z',
        f: 'M0 4L6 9V19L3 22L0 19Z',
        g: 'M6 20H20L23 23L20 26H6L3 23Z'
    };
    const DIGITS = [
        'abcdef',
        'bc',
        'abdeg',
        'abcdg',
        'bcfg',
        'acdfg',
        'acdefg',
        'abc',
        'abcdefg',
        'abcdfg'
    ];
    const DIGIT_SLOTS = [
        { position: 0, transform: 'translate(27 12) skewX(-5) scale(1.12)' },
        { position: 1, transform: 'translate(65 12) skewX(-5) scale(1.12)' },
        { position: 3, transform: 'translate(119 12) skewX(-5) scale(1.12)' },
        { position: 4, transform: 'translate(157 12) skewX(-5) scale(1.12)' },
        { position: 6, transform: 'translate(219 30) skewX(-5) scale(.58)' },
        { position: 7, transform: 'translate(240 30) skewX(-5) scale(.58)' }
    ];
    const FORMAT = new Intl.DateTimeFormat('en-GB', {
        hourCycle: 'h23',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit'
    });
    const time = ref(FORMAT.format(new Date()));
    let timer;

    onMounted(() => {
        clockAction.tick();
    });

    onBeforeUnmount(() => {
        clearTimeout(timer);
    });

    const clockAction = {
        tick() {
            const now = new Date();
            time.value = FORMAT.format(now);
            timer = setTimeout(clockAction.tick, 1000 - now.getMilliseconds());
        }
    };
</script>

<style lang="scss" scoped>
    .clock {
        display: block;
        width: clamp(168px, 45vw, 320px);
        min-width: 0;
        padding: 0;
        border: 0;
        border-radius: 6px;
        background: transparent;
        cursor: pointer;
        &.tools {
            --ui-base: #0a1a23;
            --ui-raised: #18313d;
            --ui-line: #46727c;
            --ui-accent: #b1cbd3;
            --ui-contact: #91f3df;
            .rim {
                stroke-dasharray: 35 3 4 3;
            }
        }

        &.catalog {
            .local-time {
                display: flex;
                align-items: center;
                justify-content: center;
                gap: 8px;
                padding: 7px;
                border-radius: 7px;
                background: #f2f5fa;
                color: #304667;
                font:
                    600 16px/1.4 Consolas,
                    monospace;
                svg {
                    width: 17px;
                    stroke: currentColor;
                    stroke-width: 1.8;
                    fill: none;
                }
            }
            &:hover .local-time,
            &:focus-visible .local-time {
                color: #215bc1;
                background: #e3edff;
            }
        }
        &:focus-visible {
            outline: 2px solid var(--ui-accent);
            outline-offset: 2px;
        }

        time {
            display: block;
        }

        svg {
            display: block;
            width: 100%;
            height: auto;
        }

        .shell {
            fill: var(--ui-raised);
            stroke: var(--ui-line);
            stroke-width: 2;
        }

        .rim {
            fill: none;
            stroke: var(--ui-accent);
            stroke-width: 2;
            filter: drop-shadow(0 0 calc(var(--panel-light) * 3px) var(--ui-accent));
        }

        .lip {
            fill: var(--ui-line);
        }

        .glass {
            fill: var(--ui-base);
            stroke: var(--ui-line);
        }

        .pins {
            stroke: var(--ui-contact);
            stroke-width: 3;
        }

        .main-digit,
        .colon {
            color: var(--ui-contact);
        }

        .second-digit,
        .unit {
            color: var(--ui-accent);
        }

        .main-digit,
        .second-digit {
            fill: color-mix(in srgb, currentColor 9%, var(--ui-base));
        }

        .lit,
        .colon {
            fill: currentColor;
            filter: drop-shadow(
                0 0 calc(1.6px + var(--panel-hover) * 1.1px + var(--panel-charge) * 2px)
                    currentColor
            );
        }

        .scan {
            fill: var(--ui-text);
            opacity: min(0.38, var(--panel-motion) * 4);
            transform: translateX(calc((1 - var(--panel-motion)) * 295px));
        }

        .unit {
            fill: currentColor;
            font: 700 10px/1 var(--arcade-mono);
            letter-spacing: 2px;
        }
    }
</style>
