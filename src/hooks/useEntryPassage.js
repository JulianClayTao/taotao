import { ref, onBeforeUnmount } from 'vue';
import { useRouter, loadRouteLocation } from 'vue-router';

import { revealWorkspace, createEntryBurst } from '@/services/revealWorkspace';

// 起点保持在视口坐标中，首页按键与学习卡片都从自己的箭头交接到新页面。
export function useEntryPassage() {
    const router = useRouter();
    const pending = ref('');
    let burst, ring;

    function cancel() {
        pending.value = '';
        ring?.remove();
        ring = null;
        burst?.cancel();
        burst = null;
    }

    async function open(event, path, kind) {
        if (
            event.defaultPrevented ||
            event.button !== 0 ||
            event.metaKey ||
            event.ctrlKey ||
            event.altKey ||
            event.shiftKey
        )
            return;
        if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
        event.preventDefault();
        if (pending.value === path) return;
        cancel();
        pending.value = path;
        const source = event.currentTarget;
        const box = (source.querySelector('[data-entry-point]') ?? source).getBoundingClientRect();
        const point = { x: box.left + box.width / 2, y: box.top + box.height / 2 };
        ring = createEntryBurst(kind, point);
        const animation = ring.animate(
            [
                { scale: '.18', opacity: 0 },
                { scale: '.6', opacity: 1, offset: 0.35 },
                { scale: '1', opacity: 0.95 }
            ],
            { duration: 400, easing: 'cubic-bezier(.2,.75,.3,1)', fill: 'forwards' }
        );
        burst = animation;
        try {
            await Promise.all([
                animation.finished,
                loadRouteLocation(router.resolve(path)).catch(() => {})
            ]);
            if (burst !== animation) return;
            await revealWorkspace(router, path, point, kind, () => burst === animation);
        } catch (error) {
            if (error.name !== 'AbortError') throw error;
        } finally {
            if (burst === animation) cancel();
        }
    }

    onBeforeUnmount(cancel);
    return { pending, open, cancel };
}
