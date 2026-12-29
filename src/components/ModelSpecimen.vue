<template>
    <!-- 模型缩略图与整张工具卡共享预览热区 -->
    <div class="specimen" aria-hidden="true"
        ><canvas ref="canvas"></canvas><i class="axes"></i
    ></div>
</template>
<script setup>
    import { ref, watch, onMounted, onBeforeUnmount } from 'vue';

    import { drawSpecimen, createSpecimen } from '@/services/modelSpecimen';

    const props = defineProps({ kind: { type: String, default: '' } });
    const SCAN_MS = 840;
    const canvas = ref(null);
    let faces = createSpecimen(props.kind);
    let observer;
    let events;
    let motion;
    let frame = 0;
    let lastTime = 0;
    let scanStart = null;
    let yaw = 0,
        pitch = 0;
    let targetYaw = 0,
        targetPitch = 0;

    watch(
        () => props.kind,
        (kind) => {
            faces = createSpecimen(kind);
            renderAction.paint();
        }
    );
    onMounted(() => {
        const card = canvas.value.closest('.model-item');
        observer = new ResizeObserver(renderAction.paint);
        observer.observe(canvas.value);
        if (!card) return;
        events = new AbortController();
        const options = { signal: events.signal };
        motion = window.matchMedia('(prefers-reduced-motion: reduce)');
        motion.addEventListener('change', renderAction.reset, options);
        card.addEventListener('pointerenter', previewAction.enter, options);
        card.addEventListener('pointermove', previewAction.aim, options);
        card.addEventListener('pointerleave', previewAction.leave, options);
        card.addEventListener('focus', previewAction.focus, options);
        card.addEventListener('blur', previewAction.leave, options);
    });
    onBeforeUnmount(() => {
        events?.abort();
        observer.disconnect();
        cancelAnimationFrame(frame);
    });

    const previewAction = {
        enter(event) {
            if (event.pointerType === 'touch' || motion.matches) return;
            scanStart = performance.now();
            previewAction.aim(event);
        },
        aim(event) {
            if (event.pointerType === 'touch' || motion.matches) return;
            const box = event.currentTarget.getBoundingClientRect();
            targetYaw = ((event.clientX - box.left) / box.width - 0.5) * 0.95 + 0.18;
            targetPitch = (0.5 - (event.clientY - box.top) / box.height) * 0.42;
            renderAction.schedule();
        },
        focus(event) {
            if (motion.matches || !event.currentTarget.matches(':focus-visible')) return;
            targetYaw = 0.32;
            targetPitch = 0.09;
            scanStart = performance.now();
            renderAction.schedule();
        },
        leave(event) {
            if (event.type === 'pointerleave' && event.currentTarget.matches(':focus-visible'))
                return;
            scanStart = null;
            targetYaw = targetPitch = 0;
            if (!motion.matches) renderAction.schedule();
        }
    };

    const renderAction = {
        paint() {
            const progress = scanStart === null ? null : (performance.now() - scanStart) / SCAN_MS;
            const height = progress === null ? null : progress * 2.4 - 1.2;
            if (canvas.value) drawSpecimen(canvas.value, faces, props.kind, yaw, pitch, height);
        },
        schedule() {
            if (!frame) frame = requestAnimationFrame(renderAction.step);
        },
        step(time) {
            frame = 0;
            const blend = 1 - Math.exp(-Math.min(time - lastTime, 48) / 85);
            lastTime = time;
            yaw += (targetYaw - yaw) * blend;
            pitch += (targetPitch - pitch) * blend;
            const moving = Math.abs(targetYaw - yaw) + Math.abs(targetPitch - pitch) > 0.002;
            if (!moving) {
                yaw = targetYaw;
                pitch = targetPitch;
            }
            if (scanStart !== null && time - scanStart >= SCAN_MS) scanStart = null;
            renderAction.paint();
            if (moving || scanStart !== null) renderAction.schedule();
        },
        reset() {
            cancelAnimationFrame(frame);
            frame = yaw = pitch = targetYaw = targetPitch = 0;
            scanStart = null;
            renderAction.paint();
        }
    };
</script>
<style scoped lang="scss">
    .specimen {
        position: relative;
        overflow: hidden;
        isolation: isolate;
        color: var(--tone, var(--ui-accent));
        &::before {
            content: '';
            position: absolute;
            inset: 36% -40% -80%;
            opacity: 0.11;
            transform: perspective(220px) rotateX(53deg);
            background:
                linear-gradient(currentColor 1px, transparent 1px),
                linear-gradient(90deg, currentColor 1px, transparent 1px);
            background-size: 23px 23px;
            mask-image: linear-gradient(transparent, black 40%);
        }
        canvas {
            position: absolute;
            inset: 0;
            display: block;
            width: 100%;
            height: 100%;
        }
        .axes {
            position: absolute;
            bottom: 13px;
            left: 16px;
            width: 13px;
            height: 12px;
            border-left: 1px solid #71809a;
            transform: skewY(-25deg);
            border-bottom: 1px solid #498d83;
            &::after {
                content: '';
                position: absolute;
                bottom: 0;
                left: 0;
                width: 9px;
                height: 1px;
                background: #ba9485;
                transform-origin: 0 0;
                transform: rotate(65deg);
            }
        }
    }
</style>
