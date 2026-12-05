<template>
    <!-- 顶栏和全屏开场共同使用的双 T 折面 -->
    <span class="seal" :class="{ struck, projected }" aria-hidden="true">
        <i class="halo"></i>
        <i class="fold first"></i><i class="fold second"></i>
        <i class="spark"></i>
    </span>
</template>
<script setup>
    defineProps({ struck: Boolean, projected: Boolean });
</script>
<style scoped lang="scss">
    .seal {
        display: block;
        width: var(--seal-size, 54px);
        aspect-ratio: 54 / 50;
        position: relative;
        isolation: isolate;
        background: radial-gradient(
            ellipse at center,
            color-mix(in srgb, var(--hue) 22%, transparent),
            transparent 70%
        );
        .fold {
            position: absolute;
            width: 62%;
            height: 77%;
            top: 6%;
            left: 2%;
            clip-path: polygon(
                0 25%,
                72% 0,
                100% 15%,
                72% 26%,
                72% 78%,
                44% 94%,
                44% 36%,
                21% 46%,
                0 34%
            );
            background: linear-gradient(
                151deg,
                #f3fffd 0 27%,
                var(--hue) 39% 63%,
                color-mix(in srgb, var(--hue) 58%, #12304c) 63%
            );
            &.second {
                left: 38%;
                top: 22%;
                background: linear-gradient(151deg, #fff3c3 0 27%, #f0c181 39% 63%, #ac805a 63%);
            }
        }
        .halo {
            position: absolute;
            inset: 14% 0 4%;
            border: 1px solid color-mix(in srgb, var(--hue) 43%, transparent);
            border-top-color: transparent;
            border-radius: 50%;
            transform: rotate(-28deg) scaleY(0.68);
        }
        .spark {
            position: absolute;
            right: 4%;
            top: 1%;
            width: 9px;
            height: 9px;
            background: #fff3cf;
            clip-path: polygon(
                50% 0,
                63% 36%,
                100% 50%,
                63% 62%,
                50% 100%,
                38% 62%,
                0 50%,
                38% 38%
            );
        }
    }
    @media (prefers-reduced-motion: no-preference) {
        .seal.struck {
            .first {
                animation: unfold-left 570ms both;
            }
            .second {
                animation: unfold-right 570ms both;
            }
            .halo {
                animation: seal-wave 620ms ease-out both;
            }
            .spark {
                animation: spark-turn 620ms both;
            }
        }
    }
    @keyframes unfold-left {
        24% {
            transform: translate(-4px, -3px) rotate(-13deg);
        }
        48% {
            transform: translate(1px, 1px);
            filter: brightness(1.4);
        }
    }
    @keyframes unfold-right {
        24% {
            transform: translate(4px, 3px) rotate(13deg);
        }
        48% {
            transform: translate(-1px, -1px);
            filter: brightness(1.4);
        }
    }
    @keyframes seal-wave {
        28% {
            transform: rotate(-28deg) scale(0.8, 0.52);
        }
        63% {
            transform: rotate(-28deg) scale(1.35, 0.94);
            border-color: var(--hue);
        }
    }
    @keyframes spark-turn {
        45% {
            transform: rotate(90deg) scale(1.65);
        }
        to {
            transform: rotate(180deg);
        }
    }
    .seal.projected {
        filter: drop-shadow(0 9px 12px #0009);
        .first {
            animation: gather-first 1620ms both;
        }
        .second {
            animation: gather-second 1620ms both;
        }
        .spark {
            width: 14%;
            height: 15%;
        }
    }
    @keyframes gather-first {
        0%,
        100% {
            transform: none;
        }
        25% {
            transform: translate(-30%, -9%) rotate(-22deg);
        }
        48% {
            transform: translate(2%, 1%) rotate(2deg);
            filter: brightness(1.32);
        }
        56% {
            transform: none;
        }
    }
    @keyframes gather-second {
        0%,
        100% {
            transform: none;
        }
        25% {
            transform: translate(30%, 9%) rotate(22deg);
        }
        48% {
            transform: translate(-2%, -1%) rotate(-2deg);
            filter: brightness(1.32);
        }
        56% {
            transform: none;
        }
    }
</style>
