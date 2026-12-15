<template>
    <!-- 画布在内容下方，指针事件仍交给插槽内的原生控件。 -->
    <div
        ref="surface"
        class="glow-surface"
        :class="{ warm }"
        @pointermove="lightAction.follow"
        @pointerleave="lightAction.center"
        @click="lightAction.ripple"
    >
        <canvas
            ref="canvas"
            aria-hidden="true"
            :class="{ ready }"
            @webglcontextlost.prevent="renderAction.lost"
            @webglcontextrestored="renderAction.restore"
        ></canvas>
        <slot />
    </div>
</template>

<script setup>
    import { ref, watch, onMounted, onBeforeUnmount } from 'vue';

    import { createGlowScene } from '@/services/glowScene';

    const props = defineProps({ warm: Boolean });
    const surface = ref(null);
    const canvas = ref(null);
    const ready = ref(false);
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    let scene;
    let observer;
    let frame = 0;
    let previous = 0;
    let seconds = 0;
    let targetX = 0;
    let targetY = 0;
    let x = 0;
    let y = 0;
    let waveX = 0.5;
    let waveY = 0.5;
    let waveStart = -10;

    watch(
        () => props.warm,
        () => renderAction.draw()
    );

    onMounted(() => {
        try {
            scene = createGlowScene(canvas.value, true);
        } catch {
            // 未提供 WebGL 时沿用容器上的静态渐变。
            return;
        }
        ready.value = true;
        observer = new ResizeObserver(renderAction.resize);
        observer.observe(surface.value);
        document.addEventListener('visibilitychange', renderAction.resume);
        motion.addEventListener('change', renderAction.resume);
        renderAction.resize();
        renderAction.resume();
    });

    onBeforeUnmount(() => {
        cancelAnimationFrame(frame);
        observer?.disconnect();
        document.removeEventListener('visibilitychange', renderAction.resume);
        motion.removeEventListener('change', renderAction.resume);
        scene?.dispose();
    });

    const lightAction = {
        follow(event) {
            if (event.pointerType === 'touch' || motion.matches) return;
            const rect = surface.value.getBoundingClientRect();
            targetX = (event.clientX - rect.left) / rect.width - 0.5;
            targetY = (event.clientY - rect.top) / rect.height - 0.5;
        },

        center() {
            targetX = 0;
            targetY = 0;
        },

        ripple(event) {
            if (motion.matches || event.target.closest('button, a, input, select, textarea, label'))
                return;
            const rect = surface.value.getBoundingClientRect();
            waveX = (event.clientX - rect.left) / rect.width;
            waveY = (event.clientY - rect.top) / rect.height;
            waveStart = seconds;
        }
    };

    const renderAction = {
        resize() {
            scene.resize(surface.value.clientWidth, surface.value.clientHeight);
            renderAction.draw();
        },

        draw() {
            if (!ready.value) return;
            scene.setInteraction(x, y, waveX, waveY, seconds - waveStart, props.warm);
            scene.draw(seconds);
        },

        tick(now) {
            const elapsed = (now - previous) / 1000;
            if (elapsed >= 1 / 30) {
                const step = Math.min(elapsed, 0.1);
                previous = now;
                seconds += step;
                const easing = 1 - Math.exp(-step * 7);
                x += (targetX - x) * easing;
                y += (targetY - y) * easing;
                renderAction.draw();
            }
            frame = requestAnimationFrame(renderAction.tick);
        },

        resume() {
            cancelAnimationFrame(frame);
            if (!ready.value || document.hidden) return;
            if (motion.matches) {
                x = y = 0;
                lightAction.center();
                waveStart = -10;
                renderAction.draw();
                return;
            }
            previous = performance.now();
            frame = requestAnimationFrame(renderAction.tick);
        },

        lost() {
            ready.value = false;
            cancelAnimationFrame(frame);
        },

        restore() {
            ready.value = true;
            renderAction.resize();
            renderAction.resume();
        }
    };
</script>

<style scoped lang="scss">
    .glow-surface {
        position: relative;
        isolation: isolate;
        overflow: hidden;
        background:
            radial-gradient(ellipse at 28% -8%, #476b46, transparent 46%),
            radial-gradient(ellipse at 55% 0%, #126d79, transparent 58%), #091016;
        &.warm {
            background:
                radial-gradient(ellipse at 32% 0%, #225799, transparent 52%),
                radial-gradient(ellipse at 72% 0%, #8a474c, transparent 55%), #091016;
        }
        canvas {
            position: absolute;
            inset: 0;
            z-index: -1;
            width: 100%;
            height: 100%;
            pointer-events: none;
            opacity: 0;
            &.ready {
                opacity: 1;
            }
        }
    }
</style>
