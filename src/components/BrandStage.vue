<template>
    <!-- 工坊的扫描台、学园的立体书和街机的赛道共用字标落点 -->
    <div v-if="kind === 'tools'" class="stage scanner">
        <div class="blueprint"></div><i class="head"></i>
    </div>
    <div v-else-if="kind === 'learn'" class="stage story">
        <div class="book"
            ><i class="page left"></i><i class="page right"></i><i class="leaf"></i
        ></div>
        <i v-for="n in 3" :key="n" class="bird" :style="{ '--n': n }"></i>
    </div>
    <div v-else class="stage race">
        <i v-for="n in 4" :key="n" class="gate" :style="{ '--n': n }"></i>
        <div class="racer"><i></i></div>
    </div>
</template>
<script setup>
    defineProps({ kind: { type: String, required: true } });
</script>
<style scoped lang="scss">
    .stage {
        position: absolute;
        top: 45%;
        left: 50%;
        width: min(86vw, 660px);
        aspect-ratio: 1.65;
        transform: translate(-50%, -50%);
        animation: set-life 1620ms both;
    }
    .scanner {
        .blueprint,
        .head {
            position: absolute;
            inset: 8% 4%;
        }
        .blueprint {
            background:
                linear-gradient(#69d9cd2c 1px, transparent 1px),
                linear-gradient(90deg, #69d9cd2c 1px, transparent 1px);
            background-size: 7.14% 12.5%;
            border: 1px solid #7de4d98a;
            clip-path: polygon(0 0, 21% 0, 21% 1%, 79% 1%, 79% 0, 100% 0, 100% 100%, 0 100%);
            animation: plot-grid 1150ms ease-out both;
        }
        .head {
            left: 0;
            right: 0;
            height: 13%;
            border-bottom: 2px solid #d6fff3;
            background: linear-gradient(transparent, #60ffe948);
            filter: drop-shadow(0 1px 6px #70f4df);
            animation: scan 1250ms ease-in-out both;
            &::before,
            &::after {
                content: '';
                position: absolute;
                bottom: -4px;
                width: 12px;
                height: 8px;
                background: #f1cc83;
            }
            &::after {
                right: 0;
            }
        }
    }
    .story {
        .book {
            position: absolute;
            inset: 64% 11% 2%;
            perspective: 580px;
            transform: rotate(-3deg);
        }
        .page,
        .leaf {
            position: absolute;
            inset: 0 0 0 50%;
            transform-origin: left center;
            background:
                repeating-linear-gradient(
                    0deg,
                    transparent 0 12%,
                    #98735755 13% 14%,
                    transparent 15% 21%
                ),
                linear-gradient(90deg, #ae875c, #ffdfa4 18%, #f4cc8c);
            clip-path: polygon(0 12%, 84% 0, 100% 74%, 5% 100%, 0 94%);
            animation: open-page 1150ms cubic-bezier(0.2, 0.75, 0.2, 1) both;
            &.left {
                scale: -1 1;
                left: 0;
                right: 50%;
                transform-origin: center;
            }
        }
        .leaf {
            animation: turn-page 1250ms ease-in-out both;
            background: linear-gradient(90deg, #caa574, #fff0c5);
        }
        .bird {
            position: absolute;
            left: 50%;
            top: 73%;
            width: clamp(16px, 4vw, 46px);
            aspect-ratio: 1.6;
            background: linear-gradient(145deg, #fff1be 42%, #8ac6b1 43% 68%, #dcb07b 69%);
            clip-path: polygon(
                0 8%,
                32% 20%,
                52% 52%,
                75% 26%,
                100% 0,
                82% 60%,
                61% 70%,
                47% 100%,
                45% 75%,
                20% 62%
            );
            animation: lift-bird 920ms ease-out calc(250ms + var(--n) * 85ms) both;
        }
    }
    .race {
        perspective: 440px;
        .gate {
            position: absolute;
            inset: 12% 15%;
            border: 3px solid #bc8bf4;
            border-inline-color: #77ece1;
            box-shadow:
                0 0 11px #b171f3,
                inset 0 0 9px #ac87df;
            border-radius: 15% / 30%;
            animation: warp 780ms cubic-bezier(0.48, 0.12, 0.78, 0.46) calc(var(--n) * 125ms) both;
        }
        .racer {
            position: absolute;
            left: 50%;
            top: 50%;
            width: clamp(34px, 6vw, 72px);
            aspect-ratio: 1.55;
            animation: flyby 1280ms cubic-bezier(0.34, 0.05, 0.62, 0.96) both;
            i,
            &::before {
                position: absolute;
                inset: 0;
            }
            i {
                background: linear-gradient(
                    160deg,
                    #e8d2ff 30%,
                    #9672df 31% 47%,
                    #a7fff0 48% 58%,
                    #65528c 59%
                );
                clip-path: polygon(
                    0 0,
                    36% 21%,
                    49% 19%,
                    100% 50%,
                    47% 79%,
                    34% 79%,
                    0 100%,
                    16% 55%
                );
            }
            &::before {
                content: '';
                transform: translateX(-86%) scaleX(1.8);
                background: linear-gradient(90deg, transparent, #fa8f99 56%, #fff4ab);
                clip-path: polygon(0 50%, 100% 34%, 100% 66%);
            }
        }
    }
    @keyframes set-life {
        0%,
        100% {
            opacity: 0;
        }
        18%,
        76% {
            opacity: 1;
        }
    }
    @keyframes plot-grid {
        from {
            clip-path: inset(49% 0);
        }
        45%,
        to {
            clip-path: inset(0);
        }
    }
    @keyframes scan {
        0% {
            top: 6%;
            opacity: 0;
        }
        18% {
            opacity: 1;
        }
        66% {
            top: 80%;
            opacity: 1;
        }
        100% {
            top: 73%;
            opacity: 0;
        }
    }
    @keyframes open-page {
        from {
            transform: rotateX(70deg) scaleX(0.15);
        }
        55%,
        to {
            transform: rotateX(20deg) scaleX(1);
        }
    }
    @keyframes turn-page {
        0%,
        18% {
            transform: rotateY(0);
        }
        85%,
        100% {
            transform: rotateY(-172deg);
            opacity: 0.72;
        }
    }
    @keyframes lift-bird {
        from {
            opacity: 0;
            transform: scale(0.35);
        }
        18% {
            opacity: 1;
        }
        to {
            opacity: 0;
            transform: translate(calc((var(--n) - 2) * 26vmin), -34vmin) rotate(-18deg) scale(1.2);
        }
    }
    @keyframes warp {
        from {
            opacity: 0;
            transform: translateZ(-540px) rotate(-9deg);
        }
        20%,
        70% {
            opacity: 0.85;
        }
        to {
            opacity: 0;
            transform: translateZ(270px) rotate(5deg);
        }
    }
    @keyframes flyby {
        from {
            opacity: 0;
            transform: translate(-52vw, 17vmin) rotate(-14deg) scale(0.6);
        }
        30% {
            opacity: 1;
        }
        60% {
            transform: translate(-10vmin, 12vmin) rotate(-16deg) scale(1.25);
        }
        to {
            opacity: 0;
            transform: translate(58vw, -19vmin) rotate(-26deg) scale(0.8);
        }
    }
</style>
