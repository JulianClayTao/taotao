<template>
    <!-- 每次落笔独立记录，镜像和键盘绘制共享同一格点坐标 -->
    <div class="drawing-board" :class="{ mirror }"
        ><canvas
            ref="board"
            width="32"
            height="20"
            tabindex="0"
            aria-label="像素画布。方向键移动，空格上色。"
            @keydown="paintAction.key"
            @pointerdown="paintAction.start"
            @pointermove="paintAction.move"
            @pointerup="paintAction.finish"
            @pointercancel="paintAction.finish"
            @lostpointercapture="paintAction.finish"
        ></canvas
        ><i aria-hidden="true"></i
    ></div>
</template>
<script setup>
    import { ref, onMounted, onBeforeUnmount } from 'vue';

    import { paper } from '@/config/coloringSheets';
    import { usePaintHistory } from '@/hooks/usePaintHistory';

    const props = defineProps({
        color: { type: String, required: true },
        mirror: Boolean,
        draft: Array
    });
    const board = ref(null);
    const painted = ref(Boolean(props.draft?.length));
    let ctx,
        last,
        before,
        active = null,
        keyX = 0,
        keyY = 0;
    const { history, future, remember, undo, redo } = usePaintHistory((snapshot) => {
        const current = paintAction.capture();
        ctx.putImageData(snapshot, 0, 0);
        paintAction.publish(snapshot);
        return current;
    });
    const emit = defineEmits(['draft']);

    onMounted(() => {
        ctx = board.value.getContext('2d', { willReadFrequently: true });
        if (props.draft?.length)
            ctx.putImageData(new ImageData(new Uint8ClampedArray(props.draft), 32, 20), 0, 0);
        else paintAction.erase();
    });

    onBeforeUnmount(() => {
        if (active !== null) paintAction.commit();
    });

    const paintAction = {
        capture() {
            return ctx.getImageData(0, 0, 32, 20);
        },

        publish(snapshot) {
            const data = snapshot.data;
            const base = Number.parseInt(paper.slice(1), 16);
            painted.value = false;
            for (let i = 0; i < data.length; i += 4) {
                const tint = (data[i] << 16) | (data[i + 1] << 8) | data[i + 2];
                if (tint !== base) {
                    painted.value = true;
                    break;
                }
            }
            emit('draft', painted.value ? Array.from(data) : []);
        },

        commit() {
            const after = paintAction.capture();
            if (after.data.every((value, i) => before.data[i] === value)) return;
            remember(before);
            paintAction.publish(after);
        },

        erase() {
            ctx.fillStyle = paper;
            ctx.fillRect(0, 0, 32, 20);
        },

        clear() {
            if (active !== null || !painted.value) return;
            before = paintAction.capture();
            paintAction.erase();
            paintAction.commit();
        },

        point(event) {
            const b = board.value.getBoundingClientRect();
            return [
                Math.min(31, Math.max(0, Math.floor(((event.clientX - b.left) * 32) / b.width))),
                Math.min(19, Math.max(0, Math.floor(((event.clientY - b.top) * 20) / b.height)))
            ];
        },

        start(event) {
            if (active !== null || event.button !== 0) return;
            active = event.pointerId;
            board.value.setPointerCapture(active);
            before = paintAction.capture();
            last = paintAction.point(event);
            paintAction.move(event);
        },

        move(event) {
            if (event.pointerId !== active) return;
            const [x, y] = paintAction.point(event);
            const steps = Math.max(1, Math.abs(x - last[0]), Math.abs(y - last[1]));
            ctx.fillStyle = props.color;
            for (let i = 0; i <= steps; i++)
                paintAction.dot(
                    Math.round(last[0] + ((x - last[0]) * i) / steps),
                    Math.round(last[1] + ((y - last[1]) * i) / steps)
                );
            last = [x, y];
        },

        dot(x, y) {
            ctx.fillRect(x, y, 1, 1);
            if (props.mirror) ctx.fillRect(31 - x, y, 1, 1);
        },

        finish(event) {
            if (active !== event.pointerId) return;
            active = null;
            paintAction.commit();
        },

        key(event) {
            const moves = {
                ArrowLeft: [-1, 0],
                ArrowRight: [1, 0],
                ArrowUp: [0, -1],
                ArrowDown: [0, 1]
            };
            const d = moves[event.key];
            if (d) {
                event.preventDefault();
                keyX = Math.min(31, Math.max(0, keyX + d[0]));
                keyY = Math.min(19, Math.max(0, keyY + d[1]));
            } else if (event.key === ' ' && active === null) {
                event.preventDefault();
                before = paintAction.capture();
                ctx.fillStyle = props.color;
                paintAction.dot(keyX, keyY);
                paintAction.commit();
            } else return;
            board.value.parentElement.style.setProperty('--x', keyX);
            board.value.parentElement.style.setProperty('--y', keyY);
        },

        image() {
            const out = document.createElement('canvas');
            out.width = 640;
            out.height = 400;
            const target = out.getContext('2d');
            target.imageSmoothingEnabled = false;
            target.drawImage(board.value, 0, 0, 640, 400);
            return out;
        }
    };
    defineExpose({
        history,
        future,
        painted,
        undo,
        redo,
        clear: paintAction.clear,
        image: paintAction.image
    });
</script>
<style scoped lang="scss">
    .drawing-board {
        &.mirror::before {
            content: '';
            position: absolute;
            left: 50%;
            top: 0;
            bottom: 0;
            border-left: 2px dashed #2f584f99;
            pointer-events: none;
        }
        position: relative;
        width: min(100cqw, 160cqh);
        &::after {
            content: '';
            position: absolute;
            inset: 0;
            pointer-events: none;
            background:
                linear-gradient(to right, #607d5c25 1px, transparent 1px) 0 0 / calc(100% / 32) 100%,
                linear-gradient(to bottom, #607d5c25 1px, transparent 1px) 0 0 / 100% 5%;
        }
        &:has(canvas:focus-visible) i {
            position: absolute;
            z-index: 1;
            left: calc(var(--x, 0) * 100% / 32);
            top: calc(var(--y, 0) * 5%);
            width: calc(100% / 32);
            height: 5%;
            box-shadow:
                inset 0 0 0 2px white,
                inset 0 0 0 4px #254f43;
            pointer-events: none;
        }
        canvas {
            width: 100%;
            aspect-ratio: 8/5;
            display: block;
            image-rendering: pixelated;
            touch-action: none;
            cursor: crosshair;
            outline: 1px solid #819384;
            &:focus-visible {
                outline: 3px solid #458a76;
            }
        }
    }
</style>
