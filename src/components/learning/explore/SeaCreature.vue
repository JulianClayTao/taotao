<template>
    <!-- 用鳍、触腕和体纹区分标本，图鉴与海底观察共用 -->
    <svg
        viewBox="-95 -68 190 136"
        class="specimen"
        :aria-label="animal.name"
        stroke-linecap="round"
        stroke-linejoin="round"
    >
        <defs>
            <linearGradient :id="uid" x2=".2" y2="1">
                <stop stop-color="white" stop-opacity=".57" />
                <stop offset=".45" stop-color="white" stop-opacity="0" />
                <stop offset="1" stop-color="#162459" stop-opacity=".39" />
            </linearGradient>
        </defs>
        <g :fill="tone" stroke="#143f5d" stroke-width="3">
            <g v-if="shape === 'turtle'" transform="rotate(-12)">
                <path
                    d="M-35-17Q-42-60-16-52L18-22M6-21Q42-70 54-47L37-14M-38 13Q-62 57-30 43L-10 25M0 20Q45 62 51 42L29 12"
                    fill="#5abf83"
                />
                <ellipse cx="-10" rx="53" ry="35" fill="#72ba4e" />
                <path
                    d="M-44 0L-23-24L1-21L18 0L-4 19L-26 19ZM-25-24L-36-30M18 0H44M-42 0H-62M-5 19L3 33"
                    fill="#98d64c"
                    stroke="#417442"
                    stroke-width="5"
                />
                <ellipse cx="56" cy="1" rx="26" ry="21" fill="#86dc81" />
            </g>
            <g v-else-if="['star', 'brittle'].includes(shape)">
                <path
                    v-for="i in 5"
                    :key="i"
                    :transform="'rotate(' + i * 72 + ')'"
                    :d="
                        shape === 'star'
                            ? 'M-23 0L-6-54Q0-73 6-54L23 0Z'
                            : 'M-9 0Q-35-32-8-63L1-64Q-12-37 10 0Z'
                    "
                />
                <circle :r="shape === 'star' ? 24 : 14" stroke="none" />
            </g>
            <g
                v-else-if="['coral', 'sponge'].includes(shape)"
                stroke="#ff9167"
                stroke-width="15"
                fill="none"
            >
                <path
                    v-if="shape === 'coral'"
                    d="M0 55V-56M0-32L23-46V-56M0 8L-34-22V-43M-32-12H-54V-38M0 26L39-5V-25M39-9H56V-28M-25 50H31"
                />
                <g v-else fill="#b9e7fe" stroke="#559cc6" stroke-width="5">
                    <path d="M-34 54L-40-39H41L23 54Z" />
                    <ellipse cy="-39" rx="40" ry="13" fill="#467eaa" />
                    <path d="M-39-12H34M-34 14H31M-30 38H25M-14-26V53M12-27V53" />
                </g>
            </g>
            <g v-else-if="['jelly', 'crown', 'octo', 'dumbo', 'vamp', 'squid'].includes(shape)">
                <path
                    v-if="shape === 'crown'"
                    d="M-39-20L-38-60L-16-37L0-66L17-37L38-60L41-18Z"
                    fill="#ef738a"
                />
                <path
                    v-if="shape === 'dumbo'"
                    d="M-21-21Q-90-70-74-22Q-53 13-29-3M21-21Q90-70 74-22Q53 13 29-3Z"
                />
                <path
                    v-if="shape === 'squid'"
                    d="M-9 21Q-66 91-83 19M10 22Q61 88 81 19"
                    fill="none"
                    stroke="#ffa671"
                    stroke-width="6"
                />
                <path v-if="shape === 'vamp'" d="M-36-11L-68 48L-26 29L2 58L25 33L62 50L37-9Z" />
                <path
                    v-for="i in 8"
                    :key="i"
                    :d="'M' + (i - 4.5) * 9 + ' 4q-12 26 ' + (i - 4) * 6 + ' ' + (37 + (i % 3) * 7)"
                    fill="none"
                    :stroke="tone"
                    :stroke-width="thin ? 5 : 12"
                />
                <path
                    :d="
                        thin
                            ? 'M-56 5Q-55-55 0-55Q56-55 56 5Q42 18 28 5Q15 18 0 5Q-12 18-28 5Q-42 18-56 5Z'
                            : 'M-39 1Q-43-48 0-57Q46-51 39 1Q32 32 0 29Q-39 29-39 1Z'
                    "
                />
                <path
                    d="M-26-23Q-22-37-7-40"
                    fill="none"
                    stroke="#fff"
                    opacity=".61"
                    stroke-width="7"
                />
            </g>
            <g v-else-if="shape === 'ray'">
                <path
                    d="M3-12Q-49-99-27-19L-89 3L-24 11Q-35 91 16 24L69 14L81 29L73 3L81-22L61-9Z"
                />
            </g>
            <g v-else-if="shape === 'horse'">
                <path
                    d="M-9 17C-73 10-43 72 0 55Q38 35 0-9Q11-24 40-11L60-18V-30L31-37Q15-71-18-39Q-44-20-13 9L1 33Q-34 55-9 17Z"
                    fill="#ffbc4c"
                />
            </g>
            <g v-else-if="['pig', 'cuke', 'shrimp', 'isopod'].includes(shape)">
                <path
                    v-for="i in 6"
                    :key="i"
                    :d="'M' + (i * 15 - 52) + ' 6q-18 40 1 33'"
                    fill="none"
                    :stroke="tone"
                    stroke-width="10"
                />
                <ellipse rx="66" ry="27" />
                <path
                    v-if="shape === 'shrimp'"
                    d="M39-18Q77-69 92-31M53-11Q83-24 86-1"
                    fill="none"
                    stroke="#ffca89"
                />
                <path
                    v-if="shape === 'cuke'"
                    d="M47 0L81-21M53-1L89-1M52 5L83 24"
                    stroke="#ffa985"
                    stroke-width="8"
                />
                <path
                    v-for="n in 5"
                    :key="'r' + n"
                    :d="'M' + (n * 16 - 63) + '-19q13 23 0 41'"
                    fill="none"
                    stroke="#fff"
                    opacity=".45"
                />
            </g>
            <g v-else>
                <path
                    v-if="shape === 'tripod'"
                    d="M-49 6L-69 62M15 14L-14 63M24 12L60 62"
                    stroke="#f4c381"
                    stroke-width="4"
                />
                <path
                    v-if="shape === 'angler'"
                    d="M-4-21Q-14-66 41-51Q55-50 61-38"
                    stroke="#8be7dd"
                    stroke-width="5"
                    fill="none"
                />
                <circle
                    v-if="shape === 'angler'"
                    cx="62"
                    cy="-42"
                    r="11"
                    stroke="#fff"
                    fill="#eeff75"
                />
                <path
                    v-if="shape === 'dragon'"
                    d="M32 14Q60 53 81 30"
                    stroke="#ebff99"
                    fill="none"
                    stroke-width="5"
                />
                <path v-if="whale" d="M-51 6Q-97 5-93-14Q-69-17-54-4Q-67-20-40-22L-36-8Z" />
                <path
                    v-else-if="shape !== 'eel' && shape !== 'snail'"
                    d="M-46 0Q-90-46-84-13L-77 1Q-90 46-59 19L-44 13ZM-31-16Q-48-61-21-39L10-15"
                />
                <path :d="profile" />
                <path :d="profile" :fill="'url(#' + uid + ')'" stroke="none" />
                <path
                    v-if="shape === 'clown'"
                    d="M-36-19Q-26-1-37 18M-7-31Q8-1-4 29M29-29Q16 0 28 27"
                    fill="none"
                    stroke="white"
                    stroke-width="13"
                />
                <path
                    v-if="whale"
                    d="M-34 16Q32 30 71 6Q64 38-8 31Z"
                    fill="#e6f7ff"
                    stroke="none"
                />
                <path
                    v-if="shape === 'glass'"
                    d="M-10-20Q20-80 73-29L64-13Z"
                    fill="#69f8c9"
                    opacity=".85"
                />
                <g v-if="shape === 'glass'" stroke-width="2" fill="#a6fa4d">
                    <rect x="20" y="-37" width="13" height="22" rx="6" />
                    <rect x="38" y="-37" width="13" height="22" rx="6" />
                </g>
                <path d="M-9 4Q-42 31-29 35Q-2 34 7 14" />
                <g v-if="shape === 'lights' || shape === 'dragon'">
                    <circle
                        v-for="i in 6"
                        :key="i"
                        :cx="i * 11 - 50"
                        cy="6"
                        r="3.8"
                        fill="#ffff90"
                        stroke="none"
                    />
                </g>
                <path
                    v-if="shape !== 'eel' && shape !== 'angler'"
                    d="M48 6Q56 14 66 6"
                    fill="none"
                    stroke-width="3"
                />
            </g>
        </g>
        <g v-if="eye" :transform="'translate(' + eye + ')'">
            <circle r="9" fill="#fff" />
            <circle cx="2" cy="1" r="6.7" fill="#163247" />
            <circle cx="4" cy="-2" r="2.6" fill="white" />
        </g>
    </svg>
</template>

<script setup>
    import { useId, computed } from 'vue';

    const props = defineProps({ animal: Object });
    const palette = [
        '#ff8933',
        '#7cca58',
        '#4f9ed5',
        '#ffc14f',
        '#ff7756',
        '#dfb7ff',
        '#66aeea',
        '#ff8564',
        '#fc876c',
        '#6b83c7',
        '#5487c9',
        '#d73a58',
        '#449bb5',
        '#ce3958',
        '#b1dfec',
        '#6587ad',
        '#e88357',
        '#6d70bf',
        '#a064d0',
        '#ac94a6',
        '#f3b08c',
        '#635eae',
        '#9ad4f8',
        '#fdad6a',
        '#faa4ac',
        '#ff9e78',
        '#ffc173',
        '#ff9058',
        '#f6c6ce',
        '#bc8cdd'
    ];
    const uid = useId();
    const shape = computed(() => props.animal.shape);
    const tone = computed(() => palette[props.animal.id]);
    const thin = computed(() => ['jelly', 'crown'].includes(shape.value));
    const whale = computed(() => ['whale', 'dolphin', 'sperm'].includes(shape.value));
    const profile = computed(() => {
        if (shape.value === 'dolphin') return 'M-62 3Q26-52 58-8L93-5L90 5L61 9Q37 47-62 3Z';
        if (shape.value === 'sperm') return 'M-62 4Q86-73 78-14V13Q48 58-62 4Z';
        if (shape.value === 'silver') return 'M-57 0L-13-9L16-32L57-23L72-4L45 45L-12 28L-19 11Z';
        if (shape.value === 'snail')
            return 'M-78 12Q-26-5 11-30C72-67 91 30 42 33Q11 38-11 18L-77 19Z';
        if (shape.value === 'eel')
            return 'M-87 13Q-17 3 7-23Q48-44 81-12L28 0L87 11Q58 61 5 12L-80 22Z';
        if (['dragon', 'tripod'].includes(shape.value))
            return 'M-71 4Q57-48 79 2Q67 37 16 14L-71 11Z';
        if (shape.value === 'angler') return 'M-66 4Q0-65 67-7L72-1L47 10L82 13Q20 73-66 4Z';
        return 'M-64 0Q-16-52 52-24Q92 1 59 23Q0 53-64 0Z';
    });
    const eye = computed(() => {
        if (
            ['sponge', 'coral', 'star', 'brittle', 'cuke', 'pig', 'jelly', 'crown'].includes(
                shape.value
            )
        )
            return '';
        if (shape.value === 'eel') return '23 -19';
        if (shape.value === 'angler') return '32 -15';
        if (shape.value === 'horse') return '12 -34';
        if (['dumbo', 'octo', 'squid', 'vamp'].includes(shape.value)) return '17 -8';
        if (shape.value === 'turtle') return '61 -2';
        return '43 -5';
    });
</script>
