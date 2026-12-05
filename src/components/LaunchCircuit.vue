<template>
    <!-- 电路使用视口坐标，跨过独立滚动的目录直到固定卡槽 -->
    <Teleport to="body">
        <svg
            class="launch-circuit"
            :class="{ 'model-circuit': model }"
            :viewBox="`0 0 ${viewport.width} ${viewport.height}`"
            preserveAspectRatio="none"
            aria-hidden="true"
            focusable="false"
        >
            <g class="wire" fill="none">
                <path class="track" :d="wire" />
                <path ref="trail" class="trail" :d="wire" pathLength="1" />
                <path ref="pulse" class="pulse" :d="wire" pathLength="1" />
            </g>
            <g :transform="`translate(${end.x} ${end.y})`">
                <image
                    v-if="cover"
                    :href="cover"
                    x="-34"
                    y="-21"
                    width="68"
                    height="42"
                    preserveAspectRatio="xMidYMid slice"
                />
                <circle ref="receiver" class="receiver" r="21" />
            </g>
        </svg>
    </Teleport>
</template>

<script setup>
    import { ref, computed, onMounted, onBeforeUnmount } from 'vue';

    import { TOOL_INSERT_MS, TOOL_TRAVEL_MS } from '@/config/tools';

    const props = defineProps({
        model: Boolean,
        start: { type: Object, required: true },
        end: { type: Object, required: true },
        rail: { type: Number, required: true },
        viewport: { type: Object, required: true },
        cover: { type: String, default: '' }
    });

    const animations = [];
    const trail = ref(null);
    const pulse = ref(null);
    const receiver = ref(null);
    const emit = defineEmits(['arrived', 'complete']);

    const wire = computed(() => {
        const { start, end, rail } = props;
        const bend = Math.min(28, (rail - start.x) / 2, (rail - end.x) / 2, (start.y - end.y) / 2);
        return `M ${start.x} ${start.y} H ${rail - bend}
            Q ${rail} ${start.y} ${rail} ${start.y - bend} V ${end.y + bend}
            Q ${rail} ${end.y} ${rail - bend} ${end.y} H ${end.x}`;
    });

    onMounted(async () => {
        const travel = { duration: TOOL_TRAVEL_MS, easing: 'ease-in-out', fill: 'forwards' };
        const head = pulse.value.animate({ strokeDashoffset: ['0.05', '-1'] }, travel);
        animations.push(head, trail.value.animate({ strokeDashoffset: ['1', '0'] }, travel));
        try {
            await head.finished;
            emit('arrived');
            const flash = receiver.value.animate(
                [
                    { opacity: 1, transform: 'scale(.35)' },
                    { opacity: 0.85, offset: 0.45 },
                    { opacity: 0.95, transform: 'scale(1.52)' }
                ],
                { duration: TOOL_INSERT_MS, easing: 'ease-out', fill: 'forwards' }
            );
            animations.push(flash);
            await flash.finished;
            emit('complete');
        } catch (error) {
            // 离开工具库会取消在途动画，不再触发导航。
            if (error.name !== 'AbortError') throw error;
        }
    });

    onBeforeUnmount(() => {
        animations.forEach((animation) => animation.cancel());
    });
</script>

<style lang="scss" scoped>
    .launch-circuit {
        &.model-circuit {
            --ui-contact: #99e6cd;
        }
        position: fixed;
        inset: 0;
        z-index: 10;
        width: 100%;
        height: 100%;
        pointer-events: none;

        .wire {
            stroke-linecap: round;
            stroke-linejoin: round;
        }

        .track {
            stroke: var(--ui-accent);
            stroke-width: 1.5;
            opacity: 0.22;
        }

        .trail {
            stroke: var(--ui-accent);
            stroke-width: 3;
            stroke-dasharray: 1;
            stroke-dashoffset: 1;
            filter: drop-shadow(0 0 3px var(--ui-accent));
        }

        .pulse {
            stroke: var(--ui-contact);
            stroke-width: 5;
            stroke-dasharray: 0.05 1.1;
            stroke-dashoffset: 0.05;
            filter: drop-shadow(0 0 4px var(--ui-contact));
        }

        .receiver {
            opacity: 0;
            fill: none;
            stroke: var(--ui-contact);
            stroke-width: 3;
            transform-box: fill-box;
            transform-origin: center;
            filter: drop-shadow(0 0 4px var(--ui-contact));
        }
    }
</style>
