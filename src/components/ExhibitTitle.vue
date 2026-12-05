<template>
    <!-- 原生按钮承接输入，凸字仍由展台的三维铭牌绘制 -->
    <h2 class="exhibit-title" :class="kind"
        ><button
            type="button"
            :title="label"
            :aria-label="title + '，' + label"
            @click="emit('activate')"
            >{{ title }}<i class="indicator" aria-hidden="true"></i
            ><i
                v-if="cue?.kind === kind"
                :key="cue.at"
                class="imprint"
                :class="{ delayed: cue.source === 'projection' }"
                :data-ink="title"
                aria-hidden="true"
            ></i></button
    ></h2>
</template>
<script setup>
    import { computed } from 'vue';

    const props = defineProps({
        kind: { type: String, required: true },
        title: { type: String, required: true },
        cue: { type: Object, default: null }
    });
    const emit = defineEmits(['activate']);
    const label = computed(
        () => ({ tools: '启动测绘扫描', learn: '放飞纸鸢', games: '启动街机连击' })[props.kind]
    );
</script>
<style scoped lang="scss">
    .exhibit-title {
        button {
            position: relative;
            display: block;
            background: transparent;
            color: inherit;
            border: 0;
            padding: 0;
            font: inherit;
            letter-spacing: inherit;
            cursor: pointer;
            &:focus-visible {
                outline: 2px solid var(--hue);
                outline-offset: 4px;
            }
            &:hover .indicator,
            &:focus-visible .indicator {
                opacity: 1;
                filter: drop-shadow(0 0 4px var(--hue));
            }
        }
        .indicator {
            position: absolute;
            left: calc(100% + 7px);
            top: 16%;
            width: 0.19em;
            height: 0.19em;
            background: var(--hue);
            opacity: 0.68;
            pointer-events: none;
        }
        &.tools .indicator {
            background: radial-gradient(
                circle,
                var(--hue) 0 18%,
                transparent 20% 45%,
                var(--hue) 48% 60%,
                transparent 62%
            );
        }
        &.learn .indicator {
            clip-path: polygon(50% 0, 100% 35%, 50% 100%, 0 35%);
        }
        &.games .indicator {
            clip-path: polygon(54% 0, 95% 0, 64% 39%, 92% 39%, 19% 100%, 38% 54%, 9% 54%);
        }
        .imprint {
            pointer-events: none;
            position: absolute;
            inset: 0;
            color: var(--hue);
            font-style: normal;
            &::before {
                content: attr(data-ink);
            }
            animation: trace-type 760ms ease-out both;
            &.delayed {
                animation-delay: 690ms;
            }
        }
        &.learn .imprint {
            animation-name: page-type;
            transform-origin: bottom left;
        }
        &.games .imprint {
            animation-name: arcade-type;
            animation-duration: 640ms;
            animation-timing-function: steps(6, end);
        }
        @media (prefers-reduced-motion: reduce) {
            & .imprint,
            &.learn .imprint,
            &.games .imprint {
                animation: quiet-type 680ms linear both;
            }
        }
    }
    @keyframes trace-type {
        0% {
            opacity: 0;
            clip-path: inset(0 98% 0 0);
        }
        24% {
            opacity: 1;
        }
        62% {
            clip-path: inset(0 0 0 12%);
            text-shadow: 0 0 12px var(--hue);
        }
        100% {
            opacity: 0;
            clip-path: inset(0 0 0 100%);
        }
    }
    @keyframes page-type {
        0% {
            opacity: 0;
            transform: perspective(240px) rotateX(-45deg);
        }
        35% {
            opacity: 0.9;
        }
        100% {
            opacity: 0;
            transform: translateY(-0.14em) rotate(-2deg);
        }
    }
    @keyframes arcade-type {
        0%,
        100% {
            opacity: 0;
        }
        25% {
            opacity: 1;
            text-shadow:
                -3px 0 #71f3e7,
                3px 0 #ff82c2;
        }
        60% {
            transform: translateY(-3px);
            text-shadow:
                3px 0 #71f3e7,
                -3px 0 #ff82c2;
        }
    }
    @keyframes quiet-type {
        0%,
        85% {
            opacity: 0.9;
        }
        100% {
            opacity: 0;
        }
    }
</style>
