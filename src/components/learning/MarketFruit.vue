<template>
    <!-- 同一种水果在货架、十格框和答案栏共用外形与明暗。 -->
    <svg viewBox="0 0 64 64" aria-hidden="true">
        <defs>
            <radialGradient :id="shade" cx="31%" cy="27%" r="75%">
                <stop :stop-color="colors[0]" />
                <stop offset=".52" :stop-color="colors[1]" />
                <stop offset="1" :stop-color="colors[2]" />
            </radialGradient>
        </defs>
        <ellipse cx="32" cy="58" rx="19" ry="3.2" fill="#673c241f" />
        <path
            d="M32 22Q33 13 26 6"
            fill="none"
            stroke="#815030"
            stroke-linecap="round"
            stroke-width="4"
        />
        <path d="M32 14Q35 0 54 5Q47 18 32 14" fill="#4d993a" />
        <path d="M32 14Q35 0 54 5Q41 8 32 14" fill="#a6cb49" />
        <path :d="shapes[kind]" :fill="'url(#' + shade + ')'" />
        <path
            :d="kind === 1 ? 'M19 35Q20 32 23 29' : 'M17 29Q19 23 24 22'"
            stroke="white"
            opacity=".65"
            stroke-width="4.8"
            stroke-linecap="round"
            fill="none"
        />
        <path
            v-if="kind === 2"
            fill="#d86d19"
            d="M37 45a1.5 1.5 0 1 0 .1 0M45 39a1.5 1.5 0 1 0 .1 0M46 47a1.5 1.5 0 1 0 .1 0"
        />
    </svg>
</template>
<script setup>
    import { useId, computed } from 'vue';

    const props = defineProps({ kind: { type: Number, required: true } });
    const shades = [
        ['#ffa696', '#fa4836', '#c8292c'],
        ['#fffba7', '#ebd648', '#cea122'],
        ['#ffeb8d', '#ffb035', '#ed710f']
    ];
    const shapes = [
        'M32 18C5 3 0 38 16 55Q23 62 32 57Q42 62 49 54C65 30 54 5 32 18',
        'M32 14C20 14 24 23 15 32C-12 69 77 68 49 32C40 21 44 14 32 14',
        'M32 14a22 22 0 1 0 .1 0'
    ];
    const shade = useId();
    const colors = computed(() => shades[props.kind]);
</script>
