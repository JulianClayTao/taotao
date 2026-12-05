import { nextTick } from 'vue';

export function createEntryBurst(kind, point) {
    const ring = document.createElement('i');
    ring.className = 'entry-burst';
    ring.dataset.entryZone = kind;
    ring.setAttribute('aria-hidden', 'true');
    ring.style.left = point.x + 'px';
    ring.style.top = point.y + 'px';
    document.body.append(ring);
    return ring;
}

function setSlotGeometry(root, point) {
    const x = Math.max(0, Math.min(window.innerWidth, point.x));
    const y = Math.max(0, Math.min(window.innerHeight, point.y));
    const radius =
        Math.ceil(
            Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y))
        ) + 6;
    root.style.setProperty('--slot-center', `${x}px ${y}px`);
    root.style.setProperty('--slot-extent', `${radius}px`);
}

// update 在快照之间切换页面，随后用当前布局中的卡槽位置计算光环。
export async function playSlotTransition(path, update, onCleanup, zone) {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        await update();
        return;
    }

    const root = document.documentElement;
    let transition;
    let fallback;
    let cancelled = false;

    function clearGeometry() {
        if (root.dataset.workspaceReveal !== path) return;
        delete root.dataset.workspaceReveal;
        delete root.dataset.entryZone;
        root.style.removeProperty('--slot-center');
        root.style.removeProperty('--slot-extent');
    }

    onCleanup(() => {
        if (cancelled) return;
        cancelled = true;
        transition?.skipTransition();
        fallback?.cancel();
        clearGeometry();
    });

    async function changeView() {
        if (cancelled) return false;
        const point = await update();
        if (!point || cancelled) return false;
        setSlotGeometry(root, point);
        return true;
    }

    root.dataset.workspaceReveal = path;
    if (zone) root.dataset.entryZone = zone;
    try {
        if (document.startViewTransition) {
            transition = document.startViewTransition(async () => {
                if (!(await changeView())) transition.skipTransition();
            });
            await transition.finished;
        } else if (await changeView()) {
            const shell = document.querySelector('.app-container');
            const clip = 'circle(var(--slot-radius) at var(--slot-center))';
            const mask =
                'radial-gradient(circle at var(--slot-center), transparent var(--slot-radius), black calc(var(--slot-radius) + 2px))';
            const frames =
                path === '/'
                    ? { maskImage: [mask, mask], '--slot-radius': ['var(--slot-extent)', '0px'] }
                    : { clipPath: [clip, clip], '--slot-radius': ['32px', 'var(--slot-extent)'] };
            fallback = shell.animate(frames, {
                duration: 420,
                easing: 'cubic-bezier(.3, 0, .2, 1)'
            });
            await fallback.finished.catch((error) => {
                if (error.name !== 'AbortError') throw error;
            });
        }
    } finally {
        if (!cancelled) clearGeometry();
        cancelled = true;
    }
}

export async function revealWorkspace(router, path, point, zone, canStart) {
    const from = router.currentRoute.value;
    let stop, reached, arrival;
    try {
        await playSlotTransition(
            path,
            async () => {
                if (router.currentRoute.value !== from || (canStart && !canStart())) return null;
                const failure = await router.push(path);
                await nextTick();
                if (failure || router.currentRoute.value.path !== path) return null;
                reached = router.currentRoute.value;
                return point;
            },
            (cancel) => {
                stop = router.afterEach((to, previous, failure) => {
                    if (!failure && to.path !== path) {
                        cancel();
                        arrival?.cancel();
                    }
                });
            },
            zone
        );
        if (
            reached !== router.currentRoute.value ||
            window.matchMedia('(prefers-reduced-motion: reduce)').matches
        )
            return;
        const receiver = document.querySelector('[data-entry-receiver]');
        if (!receiver) return;
        const light = document.createElement('i');
        light.className = 'entry-echo';
        light.dataset.entryZone = zone;
        light.setAttribute('aria-hidden', 'true');
        receiver.append(light);
        try {
            arrival = light.animate(
                [
                    { transform: 'scaleX(.04)', opacity: 0.8 },
                    { transform: 'scaleX(1)', opacity: 1, offset: 0.55 },
                    { transform: 'scaleX(1)', opacity: 0 }
                ],
                { duration: 540, easing: 'ease-out' }
            );
            await arrival.finished.catch((error) => {
                if (error.name !== 'AbortError') throw error;
            });
        } finally {
            light.remove();
        }
    } finally {
        stop?.();
    }
}
