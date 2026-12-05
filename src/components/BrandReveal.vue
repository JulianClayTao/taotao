<template>
    <!-- 透明交互层只负责绘制，展厅仍可接受键盘、触摸和鼠标输入 -->
    <div
        class="brand-reveal"
        :class="kind"
        :style="palette"
        aria-hidden="true"
        @animationend.self="revealAction.finish"
    >
        <div class="light-field"></div>
        <BrandStage :kind="kind" />
        <div class="aperture"><i></i><i></i><i></i></div>
        <div class="debris"><i v-for="n in 32" :key="n" :style="revealAction.fragment(n)"></i></div>
        <div class="wave"></div>
        <div class="arrival"
            ><div class="traveller"><BrandSeal projected /></div
        ></div>
        <strong class="wordmark">Tao<span>Tao</span></strong>
    </div>
</template>
<script setup>
    import { computed, onMounted, onBeforeUnmount } from 'vue';

    import BrandSeal from './BrandSeal.vue';
    import BrandStage from './BrandStage.vue';

    const props = defineProps({
        origin: { type: Object, required: true },
        kind: { type: String, required: true },
        hue: { type: String, required: true }
    });
    let motion,
        finished = false;
    const emit = defineEmits(['complete']);
    const palette = computed(() => ({
        '--hue': props.hue,
        '--start-x': props.origin.x + 'px',
        '--start-y': props.origin.y + 'px',
        '--start-scale': props.origin.width / Math.min(220, window.innerWidth * 0.31)
    }));
    onMounted(() => {
        motion = window.matchMedia('(prefers-reduced-motion: reduce)');
        motion.addEventListener('change', revealAction.motion);
        window.addEventListener('keydown', revealAction.key);
        if (motion.matches) revealAction.finish();
    });
    onBeforeUnmount(() => {
        motion?.removeEventListener('change', revealAction.motion);
        window.removeEventListener('keydown', revealAction.key);
    });
    const revealAction = {
        fragment(n) {
            return {
                '--bearing': (n * 360) / 32 + (n % 3) * 2 + 'deg',
                '--reach': 29 + ((n * 17) % 36) + 'vmax',
                '--length': 10 + ((n * 19) % 69) + 'px',
                '--delay': (n % 5) * 22 + 'ms'
            };
        },
        motion(event) {
            if (event.matches) revealAction.finish();
        },
        key(event) {
            if (event.key === 'Escape') revealAction.finish();
        },
        finish() {
            if (finished) return;
            finished = true;
            emit('complete');
        }
    };
</script>
<style scoped lang="scss">
    .brand-reveal {
        --seal-size: min(31vw, 220px);
        --dial: min(69vmin, 570px);
        position: fixed;
        inset: 0;
        z-index: 1000;
        isolation: isolate;
        overflow: hidden;
        pointer-events: none;
        animation: reveal-life 1620ms linear both;
        .light-field {
            position: absolute;
            inset: 0;
            background: radial-gradient(
                ellipse at 50% 45%,
                color-mix(in srgb, var(--hue) 23%, #071924) 0%,
                #071421df 39%,
                #040813ec 85%
            );
            animation: dim-hall 1620ms both;
        }
        .arrival,
        .aperture,
        .wave,
        .debris {
            position: absolute;
            left: 50%;
            top: 45%;
        }
        .arrival {
            transform: translate(-50%, -50%);
        }
        .traveller {
            animation: travel 1620ms cubic-bezier(0.22, 0.72, 0.2, 1) both;
        }
        .aperture {
            width: var(--dial);
            aspect-ratio: 1;
            transform: translate(-50%, -50%);
            animation: dial-in 1620ms both;
            i {
                position: absolute;
                inset: 0;
                border-radius: 50%;
                border: 1px solid color-mix(in srgb, var(--hue) 32%, transparent);
            }
            i:nth-child(1) {
                inset: 4%;
                background: repeating-conic-gradient(
                    from 3deg,
                    var(--hue) 0 0.65deg,
                    transparent 0.65deg 6deg
                );
                mask-image: radial-gradient(closest-side, transparent 96%, black 97%);
            }
            i:nth-child(2) {
                inset: 9%;
                border: 2px solid transparent;
                border-top-color: var(--hue);
                border-bottom-color: #ebc593;
                transform: rotate(-24deg);
            }
            i:nth-child(3) {
                inset: 15%;
                border-style: dashed;
                opacity: 0.65;
            }
        }
        .debris i {
            position: absolute;
            left: 0;
            top: 0;
            width: var(--length);
            height: 2px;
            background: linear-gradient(90deg, transparent, var(--hue));
            transform-origin: left center;
            animation: scatter 700ms cubic-bezier(0.12, 0.68, 0.27, 1) calc(670ms + var(--delay))
                both;
            &:nth-child(3n) {
                background: linear-gradient(90deg, transparent, #ffcf91);
            }
        }
        .wave {
            width: var(--dial);
            aspect-ratio: 1;
            border-radius: 50%;
            border: 2px solid var(--hue);
            box-shadow:
                0 0 30px color-mix(in srgb, var(--hue) 26%, transparent),
                inset 0 0 12px color-mix(in srgb, var(--hue) 24%, transparent);
            animation: release-wave 830ms cubic-bezier(0.18, 0.57, 0.24, 1) 740ms both;
        }
        .wordmark {
            position: absolute;
            top: calc(45% + var(--seal-size) * 0.44);
            width: 100%;
            text-align: center;
            color: #fffaf1;
            letter-spacing: -0.07em;
            font:
                italic 900 clamp(32px, 4vw, 62px)/1 Georgia,
                serif;
            animation: sign 1620ms both;
            span {
                color: var(--hue);
            }
        }
        &.learn {
            .wordmark {
                left: 50%;
                translate: -50% 0;
                width: auto;
                padding: 0 0.26em 0.06em;
                color: #42332b;
                background: #fbe2af;
                box-shadow: 0 2px 0 #aa805b;
                span {
                    color: #875131;
                }
            }
            .aperture,
            .wave {
                display: none;
            }
            .traveller {
                animation-name: rise-from-page;
            }
            .debris i {
                &:nth-child(even) {
                    display: none;
                }
                width: 8px;
                height: 8px;
                background: #f3b892;
                box-shadow:
                    8px 0 #ffdf9c,
                    0 8px #84b793;
            }
        }
        &.games {
            .aperture {
                display: none;
            }
            .debris i {
                height: 5px;
                background: linear-gradient(90deg, transparent, #b991f0 60%, #ffe79a);
            }
            .wave {
                border-color: #d4a2ff;
                box-shadow:
                    0 0 19px #cd7ee88a,
                    inset 0 0 16px #7de9eb79;
            }
        }
    }
    @keyframes rise-from-page {
        0%,
        100% {
            opacity: 0;
            transform: translate(calc(var(--start-x) - 50vw), calc(var(--start-y) - 45vh))
                scale(var(--start-scale));
        }
        25% {
            opacity: 0.9;
            transform: translateY(10vmin) perspective(480px) rotateX(68deg) scale(0.5);
        }
        49%,
        73% {
            opacity: 1;
            transform: translateY(0) perspective(480px) rotateX(0) scale(1);
        }
    }
    @keyframes reveal-life {
        from,
        99% {
            opacity: 1;
        }
        to {
            opacity: 0;
        }
    }
    @keyframes dim-hall {
        0%,
        100% {
            opacity: 0;
        }
        22%,
        70% {
            opacity: 0.96;
        }
    }
    @keyframes travel {
        0%,
        100% {
            transform: translate(calc(var(--start-x) - 50vw), calc(var(--start-y) - 45vh))
                scale(var(--start-scale));
            opacity: 0;
        }
        7% {
            opacity: 1;
        }
        39%,
        68% {
            transform: translate(0, 0) scale(1);
            opacity: 1;
        }
        52% {
            transform: scale(1.07);
        }
        94% {
            opacity: 1;
        }
    }
    @keyframes dial-in {
        0%,
        100% {
            opacity: 0;
            transform: translate(-50%, -50%) scale(0.62) rotate(-18deg);
        }
        35%,
        68% {
            opacity: 0.9;
            transform: translate(-50%, -50%) scale(1) rotate(0);
        }
        92% {
            opacity: 0;
            transform: translate(-50%, -50%) scale(1.25) rotate(9deg);
        }
    }
    @keyframes scatter {
        0% {
            transform: rotate(var(--bearing)) translateX(7vmin) scaleX(0.3);
            opacity: 0;
        }
        18% {
            opacity: 0.95;
        }
        100% {
            transform: rotate(var(--bearing)) translateX(var(--reach)) scaleX(1.6);
            opacity: 0;
        }
    }
    @keyframes release-wave {
        0% {
            transform: translate(-50%, -50%) scale(0.36);
            opacity: 0;
        }
        12% {
            opacity: 0.9;
        }
        100% {
            transform: translate(-50%, -50%) scale(3.6);
            opacity: 0;
        }
    }
    @keyframes sign {
        0%,
        32%,
        85%,
        100% {
            opacity: 0;
            transform: translateY(8px);
        }
        46%,
        68% {
            opacity: 1;
            transform: translateY(0);
        }
    }
</style>
