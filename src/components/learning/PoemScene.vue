<template>
    <!-- 插图裁切在独立坐标系内，缩略图与正文共用画面坐标。 -->
    <svg
        :viewBox="view"
        preserveAspectRatio="xMidYMid slice"
        aria-hidden="true"
        class="painting-scene"
    >
        <image :href="page.image" width="1254" :height="page.rows.length * 313.5" />
        <g v-if="!thumb" :key="line" :transform="'translate(' + left + ' ' + top + ')'">
            <g v-if="scene === 'snow' || scene === 'plum'" fill="white">
                <circle
                    v-for="i in 36"
                    :key="i"
                    class="snow"
                    :style="{ animationDelay: -i * 0.4 + 's' }"
                    :cx="(i * 73) % 307"
                    :cy="(i * 41) % 300"
                    :r="0.8 + (i % 3) * 0.55"
                />
            </g>
            <g
                v-else-if="
                    [
                        'goose',
                        'lotus',
                        'boat',
                        'river',
                        'tower',
                        'dawn',
                        'island',
                        'sail',
                        'angler',
                        'crane',
                        'moonBridge'
                    ].includes(scene)
                "
                fill="none"
                stroke="#fffff0"
                stroke-width="1.8"
            >
                <ellipse
                    v-for="i in 3"
                    :key="i"
                    class="ring"
                    :style="{ animationDelay: -i * 1.3 + 's' }"
                    :cx="100 + i * 23"
                    :cy="219 + i * 11"
                    rx="43"
                    ry="6"
                />
            </g>
            <g
                v-else-if="
                    [
                        'bird',
                        'kite',
                        'wind',
                        'mist',
                        'willow',
                        'oriole',
                        'farewell',
                        'maple',
                        'chase',
                        'rain',
                        'mum',
                        'inn'
                    ].includes(scene)
                "
                fill="#ed8b83"
            >
                <path
                    v-for="i in 7"
                    :key="i"
                    class="petal"
                    :style="{ animationDelay: -i * 1.21 + 's' }"
                    :d="'M' + i * 39 + ' ' + i * 21 + 'q-4 -8 6 -6q3 7 -6 6'"
                />
            </g>
            <g v-else fill="#fff5b3">
                <circle
                    v-for="i in 20"
                    :key="i"
                    class="glow"
                    :style="{ animationDelay: -i * 0.33 + 's' }"
                    :cx="(i * 47) % 305"
                    :cy="(i * 29) % 248"
                    :r="(i % 3) * 0.7 + 0.8"
                />
            </g>
        </g>
    </svg>
</template>
<script setup>
    import { computed } from 'vue';

    import art from '@/assets/learning/poems.webp';
    import landscape from '@/assets/learning/morePoems.webp';
    import garden from '@/assets/learning/verseGarden.webp';

    const props = defineProps({
        scene: { type: String, required: true },
        line: { type: Number, default: 0 },
        thumb: Boolean
    });
    const pages = [
        {
            image: art,
            rows: [
                ['goose', 'bird', 'lotus', 'boat'],
                ['tower', 'falls', 'snow', 'woods'],
                ['moon', 'river', 'temple', 'mist'],
                ['farm', 'harvest', 'wind', 'kite']
            ]
        },
        {
            image: landscape,
            rows: [
                ['willow', 'swallow', 'oriole', 'maple'],
                ['dawn', 'farewell', 'island', 'sail']
            ]
        },
        {
            image: garden,
            rows: [
                ['herd', 'angler', 'chase', 'garden'],
                ['newYear', 'rain', 'climb', 'stars'],
                ['plum', 'mum', 'bamboo', 'nectar'],
                ['home', 'crane', 'inn', 'moonBridge']
            ]
        }
    ];
    const page = computed(() =>
        pages.find(({ rows }) => rows.some((row) => row.includes(props.scene)))
    );
    const row = computed(() => page.value.rows.findIndex((items) => items.includes(props.scene)));
    const left = computed(() => page.value.rows[row.value].indexOf(props.scene) * 313.5 + 3);
    const top = computed(() => row.value * 313.5 + 3);
    const view = computed(() => [left.value, top.value, 307, 307].join(' '));
</script>
<style scoped lang="scss">
    .painting-scene {
        width: 100%;
        height: 100%;
        display: block;
        overflow: hidden;
        g {
            pointer-events: none;
            opacity: 0;
        }
        @media (prefers-reduced-motion: no-preference) {
            g {
                opacity: 1;
            }
            .snow {
                animation: snow 5s infinite linear;
            }
            .ring {
                transform-box: fill-box;
                transform-origin: center;
                animation: circles 4s infinite ease-out;
            }
            .petal {
                animation: fall 7s infinite ease-in-out;
            }
            .glow {
                animation: glimmer 3s infinite alternate;
            }
        }
    }
    @keyframes snow {
        from {
            transform: translate(-10px, -90px);
            opacity: 0;
        }
        45% {
            opacity: 0.9;
        }
        to {
            transform: translate(24px, 120px);
            opacity: 0;
        }
    }
    @keyframes circles {
        from {
            transform: scale(0.3);
            opacity: 0;
        }
        20% {
            opacity: 0.85;
        }
        to {
            transform: scale(1.65);
            opacity: 0;
        }
    }
    @keyframes fall {
        0% {
            opacity: 0;
        }
        30% {
            opacity: 1;
            transform: translate(-25px, 30px);
        }
        to {
            opacity: 0;
            transform: translate(15px, 140px);
        }
    }
    @keyframes glimmer {
        from {
            opacity: 0.04;
        }
        to {
            opacity: 1;
            transform: translateY(-5px);
        }
    }
</style>
