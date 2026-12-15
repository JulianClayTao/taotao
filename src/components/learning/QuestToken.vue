<template>
    <!-- 图集和时钟在地图、答题区共用，天体大小及色彩为示意。 -->
    <div class="token" aria-hidden="true">
        <svg v-if="kind === 'a'" :viewBox="animalView" class="animal">
            <image :href="zoo" width="1536" height="1024" />
        </svg>
        <WordPicture v-else-if="kind === 'w'" :index="index" />
        <PoemScene v-else-if="kind === 'p'" :scene="poems[index].scene" thumb />
        <MarketFruit v-else-if="code === 'fruit'" :kind="0" />
        <svg v-else-if="code === 'clock'" viewBox="0 0 120 120">
            <circle cx="60" cy="62" r="57" fill="#216393" />
            <circle cx="60" cy="58" r="57" fill="#52bdd8" />
            <circle cx="60" cy="58" r="51" fill="#fffbea" />
            <path
                v-for="n in 60"
                :key="n"
                :d="n % 5 ? 'M60 8v2' : 'M60 8v4'"
                stroke="#427798"
                :stroke-width="n % 5 ? 0.6 : 1.3"
                :transform="`rotate(${n * 6} 60 58)`"
            />
            <text
                v-for="n in 12"
                :key="n"
                :x="60 + 38 * Math.sin((n * Math.PI) / 6)"
                :y="62 - 38 * Math.cos((n * Math.PI) / 6)"
                font-size="12"
                font-weight="800"
                fill="#214b65"
                text-anchor="middle"
            >
                {{ n }}
            </text>
            <g stroke-linecap="round">
                <path
                    d="M60 58V36"
                    stroke="#284b6e"
                    stroke-width="5"
                    :transform="`rotate(${time / 2} 60 58)`"
                />
                <path
                    d="M60 62V26"
                    stroke="#f06a44"
                    stroke-width="3"
                    :transform="`rotate(${time * 6} 60 58)`"
                />
                <circle cx="60" cy="58" r="4" fill="#ecaa38" />
            </g>
        </svg>
        <svg v-else-if="code === 'lamp'" viewBox="0 0 100 100">
            <path fill="#35607b" d="M34 64H66V80Q66 97 50 97T34 80" />
            <path stroke="#77b5d1" stroke-width="6" stroke-linecap="round" d="M34 76h32M35 85h30" />
            <path
                fill="#ffbc28"
                d="M35 70C34 60 16 58 16 35A34 34 0 1 1 84 35C84 58 66 60 65 70Z"
            />
            <circle cx="50" cy="34" r="29" fill="#ffe261" />
            <path
                d="M27 33Q30 15 48 13M43 66L36 41Q36 36 41 39L50 46L59 39Q64 36 64 41L57 66"
                stroke="#fff"
                stroke-width="5"
                stroke-linecap="round"
                fill="none"
            />
        </svg>
        <svg v-else-if="kind === 's'" viewBox="0 0 120 110">
            <defs>
                <radialGradient :id="shade" cx="28%" cy="23%" r="80%">
                    <stop stop-color="white" stop-opacity=".53" />
                    <stop offset=".45" stop-color="white" stop-opacity="0" />
                    <stop offset=".84" stop-color="#152554" stop-opacity=".16" />
                    <stop offset="1" stop-color="#0c174a" stop-opacity=".53" />
                </radialGradient>
                <clipPath :id="clip"><circle cx="60" cy="55" :r="radius" /></clipPath>
            </defs>
            <g v-if="index === 0" stroke="#ffbf32" stroke-width="4" stroke-linecap="round">
                <path
                    v-for="ray in 16"
                    :key="ray"
                    :transform="`rotate(${ray * 22.5} 60 55)`"
                    d="M60 4V12"
                />
            </g>
            <g v-if="index >= 10">
                <g v-if="index === 11">
                    <path d="M14 67Q38 19 112 8Q66 29 54 90Z" fill="#65c8f6" />
                    <path d="M19 72Q40 31 105 13Q56 38 48 88Z" fill="#c4f9ff" />
                    <circle cx="33" cy="77" r="24" fill="#daf4ff" />
                    <circle cx="33" cy="77" r="18" fill="white" />
                </g>
                <path
                    v-else
                    d="M23 42L42 21 69 17 97 31 102 63 88 88 58 96 24 76Z"
                    fill="#b0937e"
                    stroke="#76635d"
                    stroke-width="4"
                />
            </g>
            <g v-else>
                <circle cx="60" cy="55" :r="radius" :fill="colors[index]" />
                <g :clip-path="'url(#' + clip + ')'">
                    <path
                        v-if="index === 1"
                        d="M10 20L46 12 61 24 49 38 38 39 41 48 58 55 55 70 40 87 38 63 28 60 22 39ZM83 19L98 24 103 62 83 77 70 68 66 46 80 43 71 36Z"
                        fill="#85cf6c"
                    />
                    <path
                        v-if="index === 5"
                        d="M19 64L45 45 64 58 73 41 110 46 95 70 63 65 48 87Z"
                        fill="#a33826"
                        opacity=".45"
                    />
                    <g v-if="[4, 6, 7, 9].includes(index)" transform="rotate(-12 60 55)">
                        <path
                            d="M10 31Q48 42 108 32M13 50Q67 63 109 49M13 71Q44 85 108 71"
                            fill="none"
                            stroke="#fff5d4"
                            :stroke-width="index === 9 ? 2 : 7"
                            opacity=".51"
                        />
                        <ellipse v-if="index === 6" cx="74" cy="67" rx="13" ry="6" fill="#d25d38" />
                    </g>
                    <circle cx="60" cy="55" :r="radius" :fill="'url(#' + shade + ')'" />
                </g>
            </g>
            <g v-if="[2, 3, 10].includes(index)" fill="#583c3f" opacity=".3">
                <circle cx="49" cy="43" r="8" />
                <circle cx="63" cy="69" r="7" />
                <circle cx="76" cy="48" r="4" />
            </g>
            <g
                v-if="index === 7 || index === 8"
                :transform="`rotate(${index === 7 ? -19 : 77} 60 55)`"
            >
                <path
                    d="M26 46C-41 69 161 78 94 46"
                    fill="none"
                    :stroke="index === 7 ? '#eab35f' : '#98eced'"
                    :stroke-width="index === 7 ? 10 : 3"
                />
                <path
                    d="M25 46C-46 70 166 80 95 46"
                    fill="none"
                    stroke="#fff6d8"
                    stroke-width="2"
                />
            </g>
        </svg>
    </div>
</template>
<script setup>
    import { useId, computed } from 'vue';

    import PoemScene from './PoemScene.vue';
    import MarketFruit from './MarketFruit.vue';
    import WordPicture from './WordPicture.vue';

    import { collections } from '@/config/poetry';
    import zoo from '@/assets/learning/wildlife.webp';

    const props = defineProps({
        code: { type: String, required: true },
        time: { type: Number, default: 610 }
    });
    const colors = [
        '#ffcd26',
        '#339be0',
        '#babcc6',
        '#b28f77',
        '#e8b34a',
        '#e16a42',
        '#d09b7c',
        '#f8d794',
        '#65d9db',
        '#376ddb'
    ];
    const poems = collections.flatMap((book) => book.poems);
    const shade = useId();
    const clip = useId();
    const kind = computed(() => props.code[0]);
    const index = computed(() => Number(props.code.slice(1)));
    const animalView = computed(() =>
        [(index.value % 4) * 384, Math.floor(index.value / 4) * 341, 384, 341].join(' ')
    );
    const radius = computed(() => [38, 40, 38, 30, 40, 37, 46, 36, 34, 38][index.value]);
</script>
<style scoped lang="scss">
    .token {
        display: grid;
        place-items: center;
        aspect-ratio: 1;
        overflow: hidden;
        pointer-events: none;
        > svg {
            width: 100%;
            height: 100%;
            display: block;
            overflow: hidden;
            // 图集每格为 384 × 341，去掉等比居中时露出的邻行。
            &.animal {
                clip-path: inset(5.6% 0);
            }
        }
    }
</style>
