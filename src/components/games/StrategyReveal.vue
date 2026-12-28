<template>
    <!-- 只在双方完成暗选的同一帧揭策，牌面来自已公开的最新记录 -->
    <div class="plans" aria-hidden="true">
        <div
            v-for="(name, i) in result.choices"
            :key="i"
            class="slip"
            :class="{ foe: i === 1, dim: result.winner !== null && result.winner !== i }"
        >
            <small>{{ i ? '对手' : '我方' }}</small>
            <MoveEmblem game="kingdoms" :name="name" />
            <b>{{ name }}</b>
        </div>
        <b class="seal">{{
            result.winner === null ? '同策' : ['我方占优', '对手占优'][result.winner]
        }}</b>
    </div>
</template>

<script setup>
    import MoveEmblem from './MoveEmblem.vue';

    defineProps({ result: { type: Object, required: true } });
</script>

<style scoped lang="scss">
    .plans {
        position: absolute;
        top: 31%;
        left: 50%;
        transform: translate(-50%, -50%);
        display: flex;
        gap: 1.8em;
        justify-content: center;
        align-items: center;
        font:
            700 clamp(14px, 2vw, 23px)/1.3 'KaiTi',
            serif;
        perspective: 720px;
        z-index: 3;
        pointer-events: none;
        animation: fade-plans 1.22s ease both;
        .slip {
            --enter: -155%;
            --tilt: -6deg;
            color: #ffdda3;
            display: grid;
            place-items: center;
            gap: 0.12em;
            width: 4.5em;
            padding: 0.48em 0;
            border: 1px solid currentColor;
            background: linear-gradient(155deg, #993421, #391826);
            outline: 1px solid #ffe5ac77;
            outline-offset: -5px;
            box-shadow:
                0 6px 20px #09061799,
                inset 0 0 18px #ffa45258;
            border-radius: 4px;
            animation: flip-slip 0.45s cubic-bezier(0.16, 0.98, 0.54, 1.19) both;
            &.foe {
                --enter: 155%;
                --tilt: 6deg;
                background: linear-gradient(155deg, #214d74, #14182b);
                color: #b4e9ff;
            }
            &.dim {
                animation:
                    flip-slip 0.45s ease-out both,
                    lose-plan 0.23s ease-out 0.48s both;
            }
            small {
                font: 600 0.65em/1.5 sans-serif;
            }
            .move-emblem {
                font-size: 1.4em;
            }
        }
        .seal {
            position: absolute;
            display: grid;
            place-items: center;
            font-size: 0.82em;
            color: #482414;
            background: #ffdb91;
            border: 3px double #683619;
            border-radius: 50%;
            width: 3.65em;
            padding: 0.52em;
            box-sizing: border-box;
            text-align: center;
            line-height: 1.15;
            word-break: break-all;
            aspect-ratio: 1;
            box-shadow: 0 0 14px #ffa74db8;
            animation: award-seal 0.23s ease-out 0.37s both;
        }
    }
    @keyframes flip-slip {
        from {
            transform: translateX(var(--enter)) rotateY(112deg);
            opacity: 0;
        }
        to {
            transform: rotate(var(--tilt));
            opacity: 1;
        }
    }
    @keyframes award-seal {
        from {
            transform: scale(1.7) rotate(34deg);
            opacity: 0;
        }
        to {
            transform: scale(1) rotate(-5deg);
            opacity: 1;
        }
    }
    @keyframes lose-plan {
        to {
            filter: grayscale(0.9) brightness(0.7);
        }
    }
    @keyframes fade-plans {
        0%,
        72% {
            opacity: 1;
        }
        100% {
            opacity: 0;
        }
    }
    @media (prefers-reduced-motion: reduce) {
        .plans {
            display: none;
            animation: none;
        }
    }
</style>
