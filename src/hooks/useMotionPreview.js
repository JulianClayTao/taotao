import { ref, onBeforeUnmount } from 'vue';

// 两个实验与逐帧预览共用一次播放的进度，暂停后保留位置，拖动可逐格观察。
export function useMotionPreview() {
    const progress = ref(0);
    const playing = ref(false);
    let frame = 0;

    function pause() {
        cancelAnimationFrame(frame);
        playing.value = false;
    }

    function seek(value = 0) {
        pause();
        progress.value = Math.max(0, Math.min(1, value));
    }

    function play(seconds) {
        if (playing.value) return pause();
        if (progress.value >= 1) progress.value = 0;
        const duration = seconds * 1000;
        const start = performance.now() - progress.value * duration;
        playing.value = true;
        function tick(now) {
            progress.value = Math.min(1, Math.max(0, (now - start) / duration));
            if (progress.value === 1) playing.value = false;
            else frame = requestAnimationFrame(tick);
        }
        frame = requestAnimationFrame(tick);
    }

    onBeforeUnmount(pause);
    return { progress, playing, seek, play };
}
