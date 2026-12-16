<template>
    <!-- 固定的经线和逐行穿过的纬线，先画竖带，再按编码盖上横带 -->
    <svg
        v-if="loom"
        viewBox="0 0 420 248"
        :class="{ editable }"
        @click="previewAction.point"
        role="img"
        aria-label="彩带交织的纹样"
    >
        <rect x="14" y="12" width="392" height="224" rx="27" fill="#b5683f" />
        <rect x="14" y="6" width="392" height="224" rx="27" fill="#e6a569" />
        <rect x="37" y="26" width="346" height="184" rx="12" fill="#623937" />
        <circle v-for="x in [30, 390]" :key="x" :cx="x" cy="20" r="5" fill="#ffe1b2" />
        <g v-for="i in size" :key="i" :transform="'translate(' + (43 + (i - 1) * warp) + ' 0)'">
            <rect :x="2" y="3" :width="warp - 4" height="232" rx="5" fill="#237798" />
            <rect :x="4" y="4" :width="warp - 10" height="228" rx="4" fill="#76d0e7" />
            <path
                :d="'M' + warp / 2 + ' 4v227'"
                stroke="#c6f4fa"
                stroke-width="2"
                stroke-dasharray="4 4"
            />
        </g>
        <g v-for="(line, r) in rows" :key="r" :transform="'translate(0 ' + (30 + r * weft) + ')'">
            <g v-if="r < visible">
                <rect
                    x="30"
                    y="0"
                    width="360"
                    :height="weft - 2"
                    rx="5"
                    :fill="r % 2 ? '#f8c766' : '#f68d76'"
                />
                <g
                    v-for="(over, c) in line"
                    :key="c"
                    :transform="'translate(' + (43 + c * warp) + ' 0)'"
                >
                    <path
                        v-if="over"
                        :d="'M0 4h' + warp"
                        stroke="#fff5d2"
                        stroke-width="2"
                        stroke-dasharray="5 4"
                    />
                    <g v-else>
                        <rect x="2" y="-2" :width="warp - 4" :height="weft + 2" fill="#237798" />
                        <rect x="4" y="-2" :width="warp - 10" :height="weft + 2" fill="#76d0e7" />
                        <path
                            :d="'M' + warp / 2 + ' -2v' + weft"
                            stroke="#c6f4fa"
                            stroke-width="2"
                            stroke-dasharray="4 4"
                        />
                    </g>
                </g>
            </g>
        </g>
    </svg>

    <!-- 逐帧换位，虚线展示轨迹，扇动翅膀由当前帧控制 -->
    <svg
        v-else
        viewBox="0 0 420 248"
        :class="{ editable }"
        @click="previewAction.point"
        role="img"
        aria-label="小鸟在山谷里的逐帧飞行"
    >
        <rect width="420" height="248" rx="23" fill="#beecff" />
        <circle cx="349" cy="53" r="31" fill="#ffdc76" />
        <path d="M29 65Q10 40 52 39Q70 6 98 40Q139 40 123 65Z" fill="#fff" opacity=".92" />
        <path
            d="M0 183Q80 120 201 182T420 154V224Q420 248 397 248H23Q0 248 0 225Z"
            fill="#7fc691"
        />
        <path
            d="M0 223Q79 204 164 222Q278 245 420 201V224Q420 248 397 248H23Q0 248 0 225Z"
            fill="#479c81"
        />
        <polyline
            :points="points.map((point) => point.join(',')).join(' ')"
            fill="none"
            stroke="#467098"
            stroke-width="3"
            stroke-dasharray="5 7"
        />
        <circle
            v-for="([x, y], i) in points"
            :key="i"
            :cx="x"
            :cy="y"
            r="7"
            stroke="#36667c"
            stroke-width="2.5"
            fill="white"
        />
        <g :transform="'translate(' + points[current].join(' ') + ')'">
            <path d="M-16 1L-37 -12L-31 9L-10 12" fill="#256099" />
            <ellipse rx="25" ry="22" fill="#178bcb" />
            <ellipse cx="6" cy="7" rx="18" ry="14" fill="#fffbdf" />
            <path d="M21 -7L35 -1L22 4Z" fill="#f18a30" />
            <circle cx="12" cy="-8" r="4.7" fill="#14334b" />
            <circle cx="13" cy="-9" r="1.6" fill="white" />
            <path
                d="M-4 2Q-13 -16 -33 -16Q-29 11 -4 10Z"
                :transform="'rotate(' + (current % 2 ? -55 : 26) + ')'"
                fill="#54c8eb"
                stroke="#1d6798"
                stroke-width="2"
            />
        </g>
    </svg>
</template>
<script setup>
    import { computed } from 'vue';

    import { weaveRows } from '@/utils/learning/hobbies';

    const props = defineProps({
        code: { type: String, required: true },
        kind: { type: String, required: true },
        grade: { type: Number, required: true },
        progress: { type: Number, default: 1 },
        editable: Boolean
    });
    const emit = defineEmits(['edit']);
    const loom = computed(() => props.kind === 'loom');
    const size = computed(() => props.code.length);
    const warp = computed(() => 334 / size.value);
    const weft = computed(() => 178 / size.value);
    const rows = computed(() => weaveRows(props.code, props.grade));
    const current = computed(() =>
        Math.min(size.value - 1, Math.floor(props.progress * size.value))
    );
    const visible = computed(() => current.value + 1);
    const points = computed(() =>
        [...props.code].map((n, i) => [42 + (i * 336) / (size.value - 1), 201 - Number(n) * 38])
    );
    const previewAction = {
        point(event) {
            if (!props.editable) return;
            const matrix = event.currentTarget.getScreenCTM();
            if (!matrix) return;
            const p = new DOMPoint(event.clientX, event.clientY).matrixTransform(matrix.inverse());
            if (p.x < 0 || p.x > 420 || p.y < 0 || p.y > 248) return;
            if (loom.value) {
                const index = Math.floor((p.x - 43) / warp.value);
                if (index >= 0 && index < size.value) emit('edit', index);
                return;
            }
            const at = Math.round(((p.x - 42) * (size.value - 1)) / 336);
            const level = Math.round((201 - p.y) / 38);
            emit(
                'edit',
                Math.max(0, Math.min(size.value - 1, at)),
                Math.max(0, Math.min(4, level))
            );
        }
    };
</script>
<style scoped lang="scss">
    .editable {
        cursor: crosshair;
        touch-action: manipulation;
    }
</style>
