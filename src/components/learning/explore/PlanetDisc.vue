<template>
    <!-- 行星都使用同一组光照，环的前后两段分层绘制 -->
    <svg viewBox="-76 -76 152 152" aria-hidden="true" class="planet">
        <defs>
            <clipPath :id="uid + 'cut'"><circle r="49" /></clipPath>
            <radialGradient :id="uid + 'light'" cx=".27" cy=".24" r=".78">
                <stop stop-color="#fff" stop-opacity=".62" />
                <stop offset=".49" stop-color="white" stop-opacity="0" />
                <stop offset=".8" stop-color="#190e49" stop-opacity=".27" />
                <stop offset=".96" stop-color="#130c37" stop-opacity=".68" />
                <stop offset="1" stop-color="#dab4ff" stop-opacity=".35" />
            </radialGradient>
        </defs>
        <g :transform="'rotate(' + tilt + ')'">
            <ellipse
                v-if="ring"
                rx="72"
                ry="15"
                fill="none"
                :stroke="planet.stripe"
                :stroke-width="ring"
            />
            <g :clip-path="'url(#' + uid + 'cut)'">
                <circle r="50" :fill="planet.base" />
                <template v-if="planet.id === 2">
                    <image :href="earth" x="-146" y="-54" width="216" height="108" />
                    <path
                        d="M-52 -16Q-26 -32 5 -17T53 -22M-45 15Q-17 5 18 24"
                        stroke="white"
                        opacity=".46"
                        stroke-width="4"
                        fill="none"
                    />
                </template>
                <g v-else-if="planet.id === 0 || planet.id === 3" :fill="planet.stripe">
                    <path
                        v-if="planet.id === 3"
                        d="M-55 -28Q-22 -24 -9 -6T43 0L52 20Q9 0 -11 22T-52 21Z"
                    />
                    <circle
                        v-for="i in 17"
                        :key="i"
                        :cx="((i * 31) % 87) - 43"
                        :cy="((i * 61) % 85) - 42"
                        :r="(i % 7) + 1"
                        opacity=".62"
                    />
                    <ellipse v-if="planet.id === 3" cy="-47" rx="24" ry="5" fill="#ffe8cf" />
                </g>
                <g v-else>
                    <path
                        v-for="i in 11"
                        :key="i"
                        :transform="'translate(0 ' + (i * 9 - 56) + ')'"
                        d="M-54 -2 Q-33 5 -2 0T54 1L54 7Q20 3 -5 7T-54 4Z"
                        :fill="i % 3 === 0 ? '#fffbdf' : planet.stripe"
                        :opacity="i % 2 ? 0.36 : 0.75"
                    />
                    <ellipse
                        v-if="planet.id === 4"
                        cx="12"
                        cy="14"
                        rx="13"
                        ry="7"
                        fill="#bd5434"
                        stroke="#ffe2b5"
                        stroke-width="3"
                    />
                </g>
                <circle r="50" :fill="'url(#' + uid + 'light)'" />
            </g>
            <path
                v-if="ring"
                d="M-72 0A72 15 0 0 0 72 0"
                fill="none"
                :stroke="planet.base"
                :stroke-width="ring"
            />
            <path
                v-if="ring"
                d="M-74 0A74 18 0 0 0 74 0"
                fill="none"
                stroke="#fff7ca"
                stroke-width="1.7"
            />
        </g>
    </svg>
</template>
<script setup>
    import { useId, computed } from 'vue';

    import earth from '@/assets/learning/earth.webp';

    const props = defineProps({ planet: Object });
    const uid = useId();
    const tilt = computed(() => (props.planet.id === 6 ? 72 : -14));
    const ring = computed(() => {
        if (props.planet.id === 5) return 8;
        if (props.planet.id === 6) return 2;
        return 0;
    });
</script>
