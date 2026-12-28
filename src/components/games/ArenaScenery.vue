<template>
    <!-- 画面分为远景、近雾和浮光三层，全部在棋盘下面，避免干扰选点 -->
    <div class="scenery" :class="[game.id, { day, still }]" aria-hidden="true">
        <img :src="game.panorama" alt="" draggable="false" />
        <div class="haze"></div>
        <div class="weather">
            <i v-for="dot in motes" :key="dot.order" :style="dot.style"></i>
        </div>
        <div v-if="pulse && !still" :key="pulse" class="flash"></div>
    </div>
</template>

<script setup>
    const props = defineProps({
        game: { type: Object, required: true },
        day: Boolean,
        still: Boolean,
        pulse: Number
    });
    // 按序号错开速度与初始位置，暂停、回放或窗口缩放都不重新抽取随机数。
    const motes = Array.from({ length: props.game.id === 'gomoku' ? 38 : 23 }, (_, i) => ({
        order: i,
        style: {
            '--start': ((i * 37 + 7) % 108) + '%',
            '--drift': ((i * 13) % 24) - 10 + 'cqw',
            '--size': 2 + ((i * 5) % 4) + 'px',
            '--period': (0.78 + ((i * 7) % 17) / 22).toFixed(2),
            '--wait': -((i * 9.36) % 21).toFixed(2) + 's'
        }
    }));
</script>

<style scoped lang="scss">
    .scenery {
        --fall: 16s;
        --glow: #ffcf76;
        --atmosphere: #aba290;
        position: absolute;
        inset: 0;
        isolation: isolate;
        overflow: hidden;
        pointer-events: none;
        background: #101d26;
        img,
        .haze,
        .weather,
        .flash,
        &::after {
            position: absolute;
            inset: 0;
        }
        img {
            width: 100%;
            height: 100%;
            object-fit: cover;
            object-position: center top;
            transition: filter 1.8s ease-in-out;
        }
        &::after {
            content: '';
            background:
                radial-gradient(ellipse at 50% 59%, #08101996 0%, transparent 67%),
                linear-gradient(
                    180deg,
                    #07142355 0%,
                    transparent 19%,
                    transparent 64%,
                    #060c18a8 100%
                );
        }
        .haze {
            inset: 17% -33% 24%;
            background: radial-gradient(ellipse at 38% 51%, var(--atmosphere), transparent 64%);
            mix-blend-mode: screen;
            opacity: 0.17;
            animation: drift 19s ease-in-out infinite alternate;
        }
        .weather {
            opacity: 0.94;
            i {
                position: absolute;
                left: var(--start);
                width: var(--size);
                height: var(--size);
                background: var(--glow);
                box-shadow: 0 0 9px var(--glow);
                border-radius: 50%;
                opacity: 0;
                animation: float calc(var(--period) * var(--fall)) var(--wait) linear infinite;
                &:nth-child(3n) {
                    filter: blur(1px);
                }
            }
        }
        .flash {
            box-shadow: inset 0 0 65px var(--glow);
            opacity: 0;
            animation: flash 0.9s ease-out;
        }
        &.kingdoms {
            --fall: 5.6s;
            --glow: #ffab48;
            --atmosphere: #ff7845;
            .weather i {
                width: calc(var(--size) * 0.55);
                height: calc(var(--size) * 1.8);
                animation-direction: reverse;
            }
        }
        &.werewolf {
            --glow: #c9b5ff;
            --atmosphere: #b5a9ff;
            --fall: 19s;
            img {
                object-position: 25% 0;
            }
            .haze {
                opacity: 0.28;
            }
            .weather i {
                animation-direction: reverse;
            }
            &.day {
                --glow: #ffe28b;
                --atmosphere: #f7d390;
                img {
                    filter: brightness(1.38) sepia(0.34) saturate(1.2);
                }
            }
        }
        &.go,
        &.xiangqi {
            --glow: #ffaa5c;
            --fall: 13s;
            .weather i {
                width: calc(var(--size) * 2.2);
                border-radius: 95% 0;
                box-shadow: none;
            }
        }
        &.go {
            --glow: #b8d893;
            --atmosphere: #a2fcde;
            --fall: 23s;
        }
        &.chess {
            --glow: #e2faff;
            --atmosphere: #7ceffe;
            --fall: 10s;
        }
        &.junqi {
            --glow: #eda747;
            --atmosphere: #bbe0ad;
            --fall: 15s;
            .weather {
                opacity: 0.7;
                transform: rotate(180deg);
            }
        }
        &.gomoku {
            --atmosphere: #9761ff;
            --glow: #89f7ff;
            --fall: 1.13s;
            .weather {
                opacity: 0.45;
                i {
                    width: 1px;
                    height: calc(var(--size) * 7);
                    background: linear-gradient(0deg, var(--glow), transparent);
                    animation-name: rain;
                    box-shadow: none;
                }
            }
        }
        &.still {
            .weather,
            .haze {
                display: none;
            }
            img {
                transition: none;
            }
        }
        @container (max-aspect-ratio: 1/1) {
            background:
                linear-gradient(#08182940, #081222b0),
                var(--panorama) center / cover;
            img {
                height: 61%;
                mask-image: linear-gradient(black 0% 62%, transparent);
            }
        }
        @media (prefers-reduced-motion: reduce) {
            .weather,
            .haze,
            .flash {
                display: none;
            }
            img {
                transition: none;
            }
        }
    }
    @keyframes float {
        0% {
            transform: translate(0, -2cqh) rotate(15deg);
        }
        20%,
        78% {
            opacity: 0.76;
        }
        50% {
            transform: translate(var(--drift), 49cqh) rotate(86deg);
        }
        100% {
            opacity: 0;
            transform: translate(calc(6cqw + var(--drift)), 102cqh) rotate(245deg);
        }
    }
    @keyframes rain {
        0% {
            transform: translate(0, -6cqh) rotate(12deg);
        }
        20%,
        75% {
            opacity: 0.86;
        }
        100% {
            transform: translate(-23cqh, 106cqh) rotate(12deg);
        }
    }
    @keyframes drift {
        from {
            transform: translateX(-9%);
        }
        to {
            transform: translateX(16%);
        }
    }
    @keyframes flash {
        from {
            opacity: 0.36;
        }
    }
</style>
