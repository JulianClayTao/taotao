<template>
    <!-- 标题按键与当前展品联动 -->
    <h2 class="exhibit-title" :class="kind"
        ><button
            type="button"
            :title="label"
            :aria-label="title + '，' + label"
            @click="emit('activate')"
            >{{ title
            }}<i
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
    defineProps({
        kind: { type: String, required: true },
        title: { type: String, required: true },
        cue: { type: Object, default: null }
    });
    const label = '点亮展品';
    const emit = defineEmits(['activate']);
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
                outline: 2px solid var(--accent);
                outline-offset: 4px;
            }
            &:hover,
            &:focus-visible {
                color: var(--accent);
            }
        }
        .imprint {
            pointer-events: none;
            position: absolute;
            inset: 0;
            color: var(--accent);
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
            text-shadow: 0 0 12px var(--accent);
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
