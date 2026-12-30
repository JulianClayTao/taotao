<template>
    <!-- 花顶与根部的两条光路在孔中心相交，按物距屏距等比例投影 -->
    <svg
        v-if="kind === 'pinhole'"
        class="camera"
        viewBox="0 0 480 300"
        role="img"
        aria-label="小孔左侧的花和右侧的倒像"
    >
        <rect x="10" y="12" width="460" height="272" rx="22" fill="#303865" />
        <g stroke="#48517d">
            <path v-for="n in 11" :key="n" :d="'M' + (240 + (n - 6) * 36) + ' 54V253'" />
            <path v-for="n in 5" :key="n" :d="'M24 ' + (44 + n * 36) + 'H456'" />
        </g>
        <path d="M24 150H456" stroke="#b7badd" stroke-dasharray="4 6" />
        <rect :x="screen - 4" y="49" width="8" height="202" rx="4" fill="#d6eaff" />
        <path
            d="M240 48V142M240 158V252"
            stroke="#afc9e7"
            stroke-width="12"
            stroke-linecap="round"
        />
        <g
            v-for="(x, i) in [flower, screen]"
            :key="i"
            :transform="'translate(' + x + ' 150) scale(' + (i ? -scale : 1) + ')'"
            :opacity="i && step < 3 ? 0.24 : 1"
        >
            <path d="M0 36V-24" stroke="#7ada93" stroke-width="6" />
            <path d="M0 18Q-24 17 -23 -2Q-3 0 0 18M0 9Q22 8 23 -9Q4 -8 0 9" fill="#a0e694" />
            <g v-for="n in 6" :key="n" :transform="'rotate(' + 60 * n + ' 0 -22)'">
                <circle cx="0" cy="-31" r="6" fill="#ff8189" />
            </g>
            <circle cy="-22" r="7" fill="#ffdb62" />
            <circle cy="36" r="5" fill="#6cdfff" />
        </g>
        <g v-for="(sign, i) in [-1, 1]" :key="sign">
            <path
                v-if="step > i"
                :d="
                    'M' +
                    flower +
                    ' ' +
                    (150 + sign * 36) +
                    ' L' +
                    screen +
                    ' ' +
                    (150 - sign * 36 * scale)
                "
                :stroke="i ? '#5be5ff' : '#ff919b'"
                stroke-width="3"
                fill="none"
                pathLength="1"
                stroke-dasharray="1 1"
                :stroke-dashoffset="step === i + 1 ? 1 - v[0] / (v[0] + v[1]) : 0"
            />
        </g>
        <circle cx="240" cy="150" r="5" fill="#ffd36f" />
        <text x="100" y="41">物距 {{ v[0] }}</text>
        <text x="240" y="39">小孔</text>
        <text x="380" y="41">屏距 {{ v[1] }}</text>
        <text x="240" y="274" fill="#ffde86">
            {{ step >= 3 ? '倒像 ' + Number(scale.toFixed(2)) + ' 倍' : '虚影预览 · 试着移动幕布' }}
        </text>
    </svg>

    <!-- 透明层深度和横向刻度等比例，落点与判题使用同一条折射光 -->
    <svg v-else class="pool" viewBox="0 0 480 300" role="img" :aria-label="'光从空气射入' + medium">
        <rect x="12" y="8" width="456" height="284" rx="20" fill="#fffbdd" />
        <path
            d="M12 95H468V273Q468 292 449 292H32Q12 292 12 273Z"
            :fill="v[2] ? '#c7c6f8' : '#8bdaee'"
        />
        <path d="M12 95H468" stroke="#368fb7" stroke-width="4" />
        <path d="M165 10V270" stroke="#294f79" stroke-width="2.5" stroke-dasharray="5 4" />
        <path
            v-if="!v[2]"
            d="M27 137a11 11 0 1 0 22 0a11 11 0 1 0 -22 0M57 175a6 6 0 1 0 12 0a6 6 0 1 0 -12 0"
            fill="none"
            stroke="#fff"
            stroke-width="4"
        />
        <text x="61" y="35">空气</text>
        <text x="362" y="34">入射 {{ ray.degrees }}°</text>
        <text x="367" y="72">{{ medium }}深 {{ v[1] }} 格</text>
        <text v-if="step >= 2" x="387" y="131">折射 {{ ray.angle }}°</text>
        <g :transform="'translate(165 ' + bottom + ')'">
            <path d="M-12 1H221" stroke="#225379" stroke-width="4" stroke-linecap="round" />
            <g v-for="n in 7" :key="n" :transform="'translate(' + (n - 1) * 32 + ' 0)'">
                <path d="M0 0V8" stroke="#254865" stroke-width="3" />
                <text y="29" font-size="16">{{ n - 1 }}</text>
            </g>
            <path
                :transform="'translate(' + goal * 32 + ' 0)'"
                d="M0 -16L5 -6L16 -4L8 4L10 15L0 10L-10 15L-8 4L-16 -4L-5 -6Z"
                fill="#ffdb4c"
                stroke="#a76118"
                stroke-width="2"
            />
        </g>
        <g :transform="'translate(165 95) rotate(' + -ray.degrees + ')'">
            <path
                d="M0 -64V0"
                :stroke="step ? '#ea6732' : '#be9c79'"
                stroke-width="5"
                :stroke-dasharray="step ? null : '4 5'"
            />
            <rect x="-10" y="-82" width="20" height="28" rx="6" fill="#416b86" />
            <path d="M-10 -55H10" stroke="#ffbf3f" stroke-width="6" />
        </g>
        <path
            v-if="step >= 2"
            :d="'M165 95L' + (165 + ray.offset * 32) + ' ' + bottom"
            pathLength="1"
            stroke-dasharray="1 1"
            :stroke-dashoffset="step === 2 ? 0.55 : 0"
            stroke="#e65024"
            stroke-width="5"
        />
        <circle
            v-if="step === 3"
            :cx="165 + ray.offset * 32"
            :cy="bottom"
            r="6"
            fill="#fff"
            stroke="#cb491d"
            stroke-width="3"
        />
        <text x="84" y="268" font-size="17">目标 {{ goal.toFixed(1) }}</text>
    </svg>
</template>
<script setup>
    import { computed } from 'vue';

    import { beam, imageScale } from '@/utils/learning/maker/optics';

    const props = defineProps({
        kind: String,
        data: Object,
        state: Object,
        frame: Object,
        cursor: Number
    });
    const goal =
        props.kind === 'bend'
            ? beam([props.data.angle, props.data.depth, props.data.glass]).offset
            : 0;
    const v = computed(() => props.state.values);
    const step = computed(() => props.frame?.step || 0);
    const flower = computed(() => 240 - v.value[0] * 36);
    const screen = computed(() => 240 + v.value[1] * 36);
    const scale = computed(() => imageScale(v.value));
    const ray = computed(() => beam(v.value));
    const bottom = computed(() => 95 + v.value[1] * 32);
    const medium = computed(() => (v.value[2] ? '玻璃' : '水'));
</script>
<style scoped lang="scss">
    .camera,
    .pool {
        text-anchor: middle;
        font-size: 20px;
        fill: #193455;
        @media (prefers-reduced-motion: no-preference) {
            path {
                transition: stroke-dashoffset 0.42s;
            }
            g {
                transition: opacity 0.24s;
            }
        }
    }
    .camera {
        fill: #fff;
    }
</style>
