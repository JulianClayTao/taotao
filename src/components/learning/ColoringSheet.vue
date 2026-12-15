<template>
    <!-- 线稿独立于填色；鼠标、触屏和键盘都按封闭区域上色 -->
    <svg
        ref="drawing"
        class="coloring-sheet"
        :viewBox="`0 0 ${sheet.width} ${sheet.height}`"
        role="group"
        :aria-label="sheet.name"
        :stroke-linecap="pixel ? 'butt' : 'round'"
        :stroke-linejoin="pixel ? 'miter' : 'round'"
        :shape-rendering="pixel ? 'crispEdges' : 'auto'"
    >
        <defs data-guide>
            <pattern
                :id="patternId"
                patternUnits="userSpaceOnUse"
                :width="spacing"
                :height="spacing"
            >
                <rect
                    :x="spacing * 0.4"
                    :y="spacing * 0.4"
                    :width="spacing * 0.2"
                    :height="spacing * 0.2"
                    fill="#527966"
                    opacity="0.32"
                />
            </pattern>
        </defs>
        <rect width="100%" height="100%" :fill="paper" />
        <g v-for="([label, path, base], index) in sheet.regions" :key="index">
            <path
                :d="path"
                :fill="reference ? base : fills[index] || paper"
                :stroke="sheet.colors ? 'none' : ink"
                :stroke-width="pixel ? 1 : 1.22"
                :role="reference ? undefined : 'button'"
                :tabindex="reference ? undefined : 0"
                :aria-label="`给${label}上色`"
                @pointerenter="guideAction.hover($event, index)"
                @pointerleave="hovered = null"
                @pointerdown="guideAction.press($event, index)"
                @pointercancel="guideAction.clear"
                @click="paintAction.fill(index)"
                @keydown.enter.prevent="paintAction.fill(index)"
                @keydown.space.prevent="paintAction.fill(index)"
            />
            <path
                v-if="!reference && !fills[index]"
                data-guide
                pointer-events="none"
                aria-hidden="true"
                :d="path"
                :fill="`url(#${patternId})`"
            />
            <path
                v-if="!reference && hovered === index"
                data-guide
                :d="path"
                :fill="color"
                fill-opacity="0.4"
                pointer-events="none"
            />
            <path
                v-if="!reference && touched === index"
                data-guide
                :d="path"
                fill="none"
                stroke="#ae4a22"
                stroke-width="4"
                vector-effect="non-scaling-stroke"
                pointer-events="none"
            />
        </g>
        <path v-if="sheet.ink" :d="sheet.ink" :fill="ink" pointer-events="none" />
        <path v-if="sheet.glints" :d="sheet.glints" fill="#fffbea" pointer-events="none" />
        <path
            v-if="sheet.detail"
            :d="sheet.detail"
            fill="none"
            :stroke="ink"
            :stroke-width="sheet.colors ? Math.max(sheet.width, sheet.height) * 0.004 : 0.8"
            pointer-events="none"
        />
    </svg>
</template>
<script setup>
    import { ref, useId, watch, computed, onDeactivated, onBeforeUnmount } from 'vue';

    import { paper } from '@/config/coloringSheets';
    import { usePaintHistory } from '@/hooks/usePaintHistory';

    const props = defineProps({
        sheet: { type: Object, required: true },
        color: { type: String, required: true },
        draft: Array,
        pixel: Boolean,
        reference: Boolean
    });
    const ink = '#38534f';
    const drawing = ref(null);
    const patternId = useId();
    const hovered = ref(null);
    const touched = ref(null);
    let timer;
    const fills = ref(props.draft?.slice() || []);
    const { history, future, remember, reset, undo, redo } = usePaintHistory((entry) => {
        if (entry.all) {
            const all = fills.value;
            fills.value = entry.all;
            paintAction.publish();
            return { all };
        }
        const previous = fills.value[entry.index] ?? null;
        fills.value[entry.index] = entry.previous;
        paintAction.publish();
        return { index: entry.index, previous };
    });
    const emit = defineEmits(['draft']);
    const painted = computed(() => fills.value.filter(Boolean).length);
    const spacing = computed(() => Math.max(props.sheet.width, props.sheet.height) / 84);
    watch(
        () => (props.sheet.colors ? props.sheet : props.sheet.id),
        () => {
            fills.value = [];
            reset();
        }
    );
    watch(
        () => [props.reference, props.sheet],
        () => guideAction.clear()
    );
    onDeactivated(() => guideAction.clear());
    onBeforeUnmount(() => guideAction.clear());

    const guideAction = {
        hover(event, index) {
            if (event.pointerType === 'mouse' && !props.reference) hovered.value = index;
        },

        press(event, index) {
            if (event.pointerType === 'mouse' || props.reference) return;
            guideAction.clear();
            touched.value = index;
            timer = setTimeout(() => {
                touched.value = null;
            }, 750);
        },

        clear() {
            clearTimeout(timer);
            hovered.value = null;
            touched.value = null;
        }
    };

    const paintAction = {
        fill(index) {
            if (props.reference) return;
            const tint = props.color === paper ? null : props.color;
            const previous = fills.value[index] ?? null;
            if (previous === tint) return;
            remember({ index, previous });
            fills.value[index] = tint;
            paintAction.publish();
        },

        publish() {
            if (props.sheet.colors) return;
            emit('draft', painted.value ? Array.from(fills.value, (tint) => tint || null) : []);
        },

        clear() {
            if (props.reference || !painted.value) return;
            remember({ all: fills.value });
            fills.value = [];
            paintAction.publish();
        },

        async image() {
            const { width, height } = props.sheet;
            const scale = 1280 / Math.max(width, height);
            const canvas = document.createElement('canvas');
            canvas.width = Math.max(1, Math.round(width * scale));
            canvas.height = Math.max(1, Math.round(height * scale));
            const copy = drawing.value.cloneNode(true);
            copy.querySelectorAll('[data-guide]').forEach((node) => node.remove());
            copy.setAttribute('width', canvas.width);
            copy.setAttribute('height', canvas.height);
            const content = new XMLSerializer().serializeToString(copy);
            const url = URL.createObjectURL(new Blob([content], { type: 'image/svg+xml' }));
            try {
                const image = new Image();
                image.src = url;
                await image.decode();
                canvas.getContext('2d').drawImage(image, 0, 0);
                return canvas;
            } finally {
                URL.revokeObjectURL(url);
            }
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
    .coloring-sheet {
        display: block;
        width: 100%;
        height: 100%;
        max-width: calc(100cqh * v-bind('sheet.width') / v-bind('sheet.height'));
        max-height: calc(100cqw * v-bind('sheet.height') / v-bind('sheet.width'));
        background: #fffbea;
        touch-action: manipulation;
        -webkit-tap-highlight-color: transparent;
        path[role='button'] {
            cursor: pointer;
            outline: none;
            &:focus-visible {
                outline: none;
                stroke: #bd542f;
                stroke-width: 3px;
                vector-effect: non-scaling-stroke;
            }
        }
    }
</style>
