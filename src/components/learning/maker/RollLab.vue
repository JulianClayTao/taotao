<template>
    <!-- 用固定比例的滚动轨迹配放大的轮盘，标出轮心和轮缘的不同路径 -->
    <svg viewBox="0 0 480 300" role="img" aria-label="轮心沿直线走，红色轮缘点画出拱形">
        <circle cx="93" cy="80" r="67" fill="#fff8e9" />
        <g :transform="'translate(93 80) rotate(' + turn + ')'">
            <circle r="51" fill="#96dede" stroke="#315270" stroke-width="11" />
            <path
                d="M0 -47V47M-47 0H47M-33 -33L33 33M33 -33L-33 33"
                stroke="#fff8de"
                stroke-width="7"
            />
            <circle r="11" fill="#31597e" />
            <circle cy="51" r="10" stroke="#fff" stroke-width="3" fill="#ef4936" />
        </g>
        <rect x="177" y="22" width="282" height="118" rx="16" fill="#fffdf1" />
        <g text-anchor="middle" font-size="20" fill="#154764">
            <text x="318" y="54">直径 {{ v[0] }} 格　转 {{ v[1] / 2 }} 圈</text>
            <text x="318" y="88">蓝心 {{ pos.distance.toFixed(1) }} 格</text>
            <text x="318" y="120" fill="#af4025">红点离地 {{ pos.y.toFixed(1) }} 格</text>
        </g>
        <g transform="translate(33 255)">
            <path d="M-24 0H437" stroke="#2a6a69" stroke-width="5" />
            <g v-for="n in marks" :key="n">
                <path :d="'M' + n * scale + ' 0v9'" stroke="#2a6a69" stroke-width="3" />
                <text :x="n * scale" y="32" font-size="17" fill="#215261" text-anchor="middle">
                    {{ n }}
                </text>
            </g>
            <g :transform="'translate(' + goal * scale + ' 0)'">
                <path d="M0 0V-90" stroke="#aa5f36" stroke-width="4" />
                <path d="M0 -90H-35L-26 -79L-35 -68H0" fill="#e76840" />
            </g>
            <path
                :d="'M0 ' + -radius + 'H' + pos.distance * scale"
                stroke="#2c6aad"
                stroke-dasharray="6 3"
                stroke-width="2.5"
            />
            <polyline :points="trace" stroke="#e25432" stroke-width="3" fill="none" />
            <circle
                :cx="pos.distance * scale"
                :cy="-radius"
                :r="radius"
                fill="#9bdadd66"
                stroke="#1d5572"
                stroke-width="3"
            />
            <circle :cx="pos.distance * scale" :cy="-radius" r="4.5" fill="#185693" />
            <circle :cx="pos.x * scale" :cy="-pos.y * scale" r="5" fill="#e7432b" />
        </g>
    </svg>
</template>
<script setup>
    import { computed } from 'vue';

    import { wheelPoint } from '@/utils/learning/maker/transit';

    const props = defineProps({
        kind: String,
        data: Object,
        state: Object,
        frame: Object,
        cursor: Number
    });
    const goal = wheelPoint([props.data.diameter, props.data.half]).distance;
    const v = computed(() => props.state.values);
    const pos = computed(() => props.frame || wheelPoint(v.value, 0));
    const turn = computed(() => (pos.value.angle * 180) / Math.PI);
    const scale = computed(() => Math.min(16, 408 / Math.max(goal, wheelPoint(v.value).distance)));
    const marks = computed(() =>
        Array.from({ length: 1 + Math.floor(408 / scale.value / 5) }, (_, i) => 5 * i)
    );
    const radius = computed(() => (v.value[0] * scale.value) / 2);
    const trace = computed(() => {
        const pieces = props.cursor * 5;
        const points = [];
        for (let i = 0; i <= pieces; i++) {
            const pt = wheelPoint(v.value, i / (v.value[1] * 20));
            points.push(pt.x * scale.value + ',' + -pt.y * scale.value);
        }
        return points.join(' ');
    });
</script>
