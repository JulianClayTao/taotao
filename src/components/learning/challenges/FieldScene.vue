<template>
    <!-- 手绘四格的每个状态都有静态关键帧，减少动态效果时仍可比较 -->
    <svg
        viewBox="0 0 256 128"
        role="img"
        :aria-label="story.name + ' · 第' + (step + 1) + '步'"
        stroke-linejoin="round"
        stroke-linecap="round"
    >
        <StoryScene v-if="!story.illustrated" :key="story.id" :story="story" :step="step" />
        <template v-else>
            <rect width="256" height="128" rx="11" :fill="sky" />
            <path d="M0 93Q56 78 120 96T256 91V128H0Z" fill="#a4cf78" />
            <g v-if="story.id === 'day'">
                <NatureSprite
                    v-if="step !== 3"
                    :x="[16, 112, 208][step]"
                    :y="step === 1 ? 2 : 39"
                    kind="sun"
                    width="32"
                    height="32"
                    class="sun"
                />
                <g v-else fill="#fff7b6">
                    <circle
                        v-for="i in 19"
                        :key="i"
                        :cx="(i * 53) % 247"
                        :cy="(i * 31) % 82"
                        r="1.4"
                    />
                </g>
                <ellipse
                    v-if="step < 3"
                    cy="107"
                    :cx="[177, 128, 79][step]"
                    :rx="step === 1 ? 13 : 58"
                    ry="6"
                    fill="#3d623bc9"
                    class="shadow"
                />
                <path d="M128 105V71" stroke="#825034" stroke-width="10" />
                <path
                    d="M114 80C88 76 95 56 108 56C106 29 142 29 144 53C168 54 164 80 145 81Z"
                    fill="#278869"
                    stroke="#317055"
                    stroke-width="2"
                />
            </g>
            <g v-else-if="story.id === 'ice'">
                <ellipse cx="128" cy="111" rx="68" ry="8" fill="#7c9e8966" />
                <path
                    d="M63 28H193L179 110H77Z"
                    fill="#fefefccc"
                    stroke="#5794aa"
                    stroke-width="3"
                />
                <path
                    v-if="step === 1 || step === 2"
                    :d="step === 1 ? 'M76 95H180L178 108H78Z' : 'M70 60H186L178 108H78Z'"
                    fill="#52c5ec"
                />
                <g class="ice" :style="{ transform: ice }">
                    <path
                        d="M94 50L116 38L163 41V89L144 103H94Z"
                        fill="#8cd5eb"
                        stroke="#4c9abd"
                        stroke-width="2"
                    />
                    <path d="M94 50L116 38L163 41L144 55Z" fill="#e8fcff" />
                    <path d="M94 50L144 55V103H94Z" fill="#b0eef8" />
                    <path d="M101 70L113 58M102 83L122 63" stroke="white" stroke-width="4" />
                </g>
                <text v-if="step === 3" x="23" y="36" fill="#4789c6" font-size="26">❄</text>
                <NatureSprite v-else-if="step" x="22" y="15" kind="sun" width="36" height="36" />
            </g>
            <g v-else-if="story.id === 'rain'">
                <NatureSprite v-if="step !== 1" kind="sun" x="19" y="9" width="36" height="36" />
                <NatureSprite kind="sprout" x="98" y="6" width="60" height="66" />
                <path d="M88 62H168L157 103H99Z" fill="#de8150" stroke="#b76046" stroke-width="2" />
                <ellipse
                    cx="128"
                    cy="62"
                    rx="40"
                    ry="6"
                    :fill="step === 0 || step === 3 ? '#bf8962' : '#75432b'"
                />
                <g v-if="step === 1">
                    <path
                        d="M63 20Q59 6 84 9Q94 -5 116 6Q134 -3 151 10Q185 -2 193 20Z"
                        fill="#87a6bd"
                    />
                    <path
                        v-for="i in 13"
                        :key="i"
                        :d="'M' + (67 + i * 9) + ' ' + (23 + ((i * 11) % 23)) + 'l-2 7'"
                        class="drop"
                        stroke="#3286db"
                        stroke-width="3"
                        :style="{ animationDelay: -i * 0.21 + 's' }"
                    />
                </g>
                <g v-if="step === 2">
                    <ellipse cx="130" cy="120" rx="39" ry="4" fill="#57b7cc" />
                    <path d="M114 106v6m27-5v7" class="drop" stroke="#3286db" stroke-width="4" />
                </g>
            </g>
            <g v-else-if="story.id === 'seed'">
                <path
                    d="M83 114Q74 78 92 42M83 106Q76 85 57 88Q62 104 83 106M82 100Q93 78 111 82Q101 100 82 100"
                    stroke="#368651"
                    stroke-width="5"
                    fill="#68b444"
                />
                <circle cx="92" cy="39" r="8" fill="#dfa33d" />
                <g v-for="n in 16" :key="n" :transform="'rotate(' + n * 22.5 + ' 92 39)'">
                    <ellipse
                        v-if="step === 0"
                        cx="92"
                        cy="22"
                        rx="5"
                        ry="14"
                        fill="#ffce30"
                        stroke="#e6a62c"
                    />
                    <path
                        v-else-if="step === 1 || n % 4 === 0"
                        d="M92 36V14M82 10Q92 18 102 10"
                        stroke="white"
                        stroke-width="2"
                        fill="none"
                    />
                </g>
                <g class="parachute" :style="{ transform: seed }">
                    <path
                        d="M0 0V20M-15 -6Q0 5 15 -6M-8 -9L0 0L8 -9"
                        stroke="#fff"
                        stroke-width="2.5"
                        fill="none"
                    />
                    <ellipse cy="22" rx="2.5" ry="5" fill="#926237" />
                </g>
            </g>
            <g v-else>
                <path d="M0 64Q47 37 117 55T256 61V128H0Z" fill="#f8d88f" />
                <path
                    d="M22 115Q31 47 76 104L87 117M88 113Q97 60 114 58Q135 54 149 111M160 110Q174 20 201 32Q224 35 235 112"
                    fill="#797988"
                    stroke="#605e70"
                    stroke-width="3"
                />
                <g
                    class="sea"
                    :style="{ transform: 'translateY(' + [117, 69, 24, 44][step] + 'px)' }"
                >
                    <path d="M0 0Q26 9 55 0T109 0T162 0T213 0T270 0V128H0Z" fill="#459ec4" />
                    <path d="M51 14h26m33 12h50m39 -12h12" stroke="white" stroke-width="3" />
                </g>
            </g>
        </template>
    </svg>
</template>
<script setup>
    import { computed } from 'vue';

    import StoryScene from '../StoryScene.vue';
    import NatureSprite from '../NatureSprite.vue';

    const props = defineProps({
        story: { type: Object, required: true },
        step: { type: Number, required: true }
    });
    const sky = computed(() =>
        props.story.id === 'day'
            ? ['#ffe3ae', '#b2e9ff', '#f8bd9c', '#394b78'][props.step]
            : '#bde7fb'
    );
    const ice = computed(() => ['scale(1)', 'scale(.65)', 'scale(0)', 'scale(1.15)'][props.step]);
    const seed = computed(
        () =>
            [
                'translate(92px,32px) scale(0)',
                'translate(102px,20px) scale(.55)',
                'translate(166px,26px) rotate(24deg)',
                'translate(203px,87px)'
            ][props.step]
    );
</script>
<style scoped lang="scss">
    svg {
        overflow: hidden;
        .ice {
            transform-origin: 128px 102px;
        }
        @media (prefers-reduced-motion: no-preference) {
            .parachute,
            .ice,
            .sea {
                transition: transform 0.6s ease-in-out;
            }
            .shadow {
                transition:
                    cx 0.6s,
                    rx 0.6s;
            }
            .sun {
                transition:
                    x 0.6s,
                    y 0.6s;
            }
            .drop {
                animation: rainfall 1.2s infinite;
            }
            @keyframes rainfall {
                from {
                    transform: translateY(-5px);
                    opacity: 0;
                }
                50% {
                    opacity: 1;
                }
                to {
                    transform: translateY(8px);
                    opacity: 0;
                }
            }
        }
    }
</style>
