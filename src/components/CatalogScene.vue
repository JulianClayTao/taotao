<template>
    <!-- 纯装饰画布，指针事件穿透到工具目录 -->
    <canvas ref="canvas" class="catalog-scene" aria-hidden="true"></canvas>
</template>

<script setup>
    import { ref, watch, onMounted, onBeforeUnmount } from 'vue';

    const props = defineProps({
        anchor: { type: HTMLElement, default: null },
        covers: { type: Array, required: true },
        insertPath: { type: String, default: '' }
    });

    const FRAME_INTERVAL = 1000 / 30;
    const canvas = ref(null);
    let scene;
    let observer;
    let staticView;
    let frame = 0;
    let lastTime = 0;
    let elapsed = 0;
    let targetX = 0;
    let targetY = 0;
    let offsetX = 0;
    let offsetY = 0;
    let contextLost = false;

    const emit = defineEmits(['settled']);

    watch(
        () => props.covers,
        (covers) => scene?.setCovers(covers)
    );
    watch(
        () => props.insertPath,
        (path) => scene?.setInsertion(path)
    );

    onMounted(async () => {
        const element = canvas.value;
        try {
            const { createCatalogScene } = await import('@/services/catalogScene');
            if (canvas.value !== element) return;
            scene = createCatalogScene(element, renderAction.refreshStatic, (path) =>
                emit('settled', path)
            );
            scene.setCovers(props.covers);
            scene.setInsertion(props.insertPath);
        } catch {
            // 无 WebGL 的设备继续显示首页的渐变背景。
            return;
        }
        staticView = window.matchMedia(
            '(prefers-reduced-motion: reduce), (max-width: 720px), (pointer: coarse)'
        );
        observer = new ResizeObserver(renderAction.resize);
        observer.observe(element);
        if (props.anchor) observer.observe(props.anchor);
        staticView.addEventListener('change', renderAction.sync);
        document.addEventListener('visibilitychange', renderAction.sync);
        window.addEventListener('pointermove', renderAction.point, { passive: true });
        element.addEventListener('webglcontextlost', renderAction.lost);
        element.addEventListener('webglcontextrestored', renderAction.restored);
        renderAction.resize();
    });

    onBeforeUnmount(() => {
        cancelAnimationFrame(frame);
        observer?.disconnect();
        staticView?.removeEventListener('change', renderAction.sync);
        document.removeEventListener('visibilitychange', renderAction.sync);
        window.removeEventListener('pointermove', renderAction.point);
        canvas.value?.removeEventListener('webglcontextlost', renderAction.lost);
        canvas.value?.removeEventListener('webglcontextrestored', renderAction.restored);
        scene?.dispose();
    });

    const renderAction = {
        getLaunchPoint() {
            return contextLost ? null : scene?.getLaunchPoint();
        },

        resize() {
            const { clientWidth, clientHeight } = canvas.value;
            if (!clientWidth || !clientHeight || contextLost) return;
            scene.resize(clientWidth, clientHeight);
            renderAction.align();
            renderAction.sync();
        },

        align() {
            if (!props.anchor || contextLost) return;
            const slot = props.anchor.getBoundingClientRect();
            const surface = canvas.value.getBoundingClientRect();
            scene.placeCartridges(
                slot.left - surface.left,
                slot.top - surface.top,
                slot.width,
                slot.height
            );
            renderAction.refreshStatic();
        },

        refreshStatic() {
            if (staticView?.matches && !document.hidden && !contextLost)
                scene.render(elapsed, 0, 0);
        },

        sync() {
            cancelAnimationFrame(frame);
            lastTime = 0;
            scene.setMotion(!staticView.matches);
            if (document.hidden || contextLost) return;
            scene.render(elapsed, 0, 0);
            if (!staticView.matches) frame = requestAnimationFrame(renderAction.tick);
        },

        tick(now) {
            const delta = now - lastTime;
            if (delta >= FRAME_INTERVAL) {
                if (lastTime) elapsed += Math.min(delta, 100) / 1000;
                lastTime = now;
                offsetX += (targetX - offsetX) * 0.12;
                offsetY += (targetY - offsetY) * 0.12;
                scene.render(elapsed, offsetX, offsetY);
            }
            frame = requestAnimationFrame(renderAction.tick);
        },

        point(event) {
            if (staticView.matches) return;
            targetX = (event.clientX / window.innerWidth) * 2 - 1;
            targetY = 1 - (event.clientY / window.innerHeight) * 2;
        },

        lost() {
            contextLost = true;
            cancelAnimationFrame(frame);
        },

        restored() {
            contextLost = false;
            renderAction.resize();
        }
    };

    defineExpose({ getLaunchPoint: renderAction.getLaunchPoint });
</script>

<style scoped>
    .catalog-scene {
        position: absolute;
        inset: 0;
        width: 100%;
        height: 100%;
        pointer-events: none;
    }
</style>
