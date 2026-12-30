<template>
    <!-- 水力工坊 -->
    <g v-if="kind === 'jet'" stroke="#255373">
        <path d="M10 21V74H54V21" fill="#71caf1" />
        <path d="M11 21H54M10 40H22M10 56H22" fill="none" />
        <path d="M53 39Q91 39 94 72" fill="none" stroke="#219fcb" stroke-width="7" />
        <path d="M73 61H109L105 80H77Z" fill="#fcc252" stroke="#8b5339" />
    </g>
    <g v-else-if="kind === 'vessel'" stroke="#235475">
        <path d="M13 16V72H42V62H65V72H106V16" fill="#fffbe2" />
        <path d="M15 34H42V57H65V34H104V70H67V60H39V70H15Z" fill="#5fc5f3" stroke="none" />
        <path d="M42 16V56H65V16" fill="none" />
        <circle cx="54" cy="59" r="9" fill="#ffbc5b" />
    </g>
    <g v-else-if="kind === 'noria'" stroke="#90502b">
        <circle cx="60" cy="44" r="32" fill="#ffe4ad" />
        <g v-for="i in 8" :key="i" :transform="'rotate(' + 45 * i + ' 60 44)'"
            ><path d="M60 44V16" /><rect x="52" y="6" width="16" height="12" fill="#6cd2ff" rx="3"
        /></g>
        <circle cx="60" cy="44" r="9" fill="#ffa245" />
    </g>
    <g v-else-if="kind === 'dew'" stroke="#1d6c69">
        <path d="M9 73Q9 31 107 27Q99 89 9 73Z" fill="#95cc62" />
        <path d="M56 6Q5 65 59 68Q105 64 56 6" fill="#5ccfee" stroke="#2d6493" />
        <path d="M45 40L51 31" stroke="white" stroke-width="7" />
        <circle cx="54" cy="49" r="2" /><circle cx="67" cy="49" r="2" />
    </g>
    <g v-else-if="kind === 'garden'" stroke="#37764f">
        <path
            d="M58 30V74M58 62Q20 64 19 35Q48 32 58 62M61 70Q58 42 99 44Q97 73 61 70"
            fill="#7acb74"
        />
        <circle
            v-for="i in 6"
            :key="i"
            :transform="'rotate(' + i * 60 + ' 60 29)'"
            cx="60"
            cy="13"
            r="11"
            fill="#ff8887"
            stroke="#a64f4a"
        />
        <circle cx="60" cy="29" r="12" fill="#ffdb64" />
    </g>

    <!-- 建筑工地 -->
    <g v-else-if="kind === 'mason'" stroke="#78462f" fill="#ea8851">
        <rect v-for="i in 3" :key="i" x="12" :y="i * 22 - 9" width="96" height="22" rx="3" />
        <path d="M60 13V35M60 57V79M36 35V57M84 35V57" />
    </g>
    <g v-else-if="kind === 'brace'" stroke="#735335">
        <rect x="22" y="11" width="76" height="66" fill="#ffe7a7" />
        <path d="M22 11L98 77M22 77L98 11" stroke="#cb612a" stroke-width="7" />
        <circle
            v-for="i in 4"
            :key="i"
            :cx="i % 2 ? 22 : 98"
            :cy="i > 2 ? 11 : 77"
            r="5"
            fill="#4878a7"
        />
    </g>
    <g v-else-if="kind === 'awning'" stroke="#9f543a">
        <rect x="29" y="30" width="62" height="47" fill="#8fd3ef" />
        <path d="M60 35V76M29 55H91" />
        <path d="M11 41L28 13H92L109 41Z" fill="#fa8259" />
        <path d="M44 17L36 37M76 17L84 37" stroke="#fff2d9" stroke-width="10" />
    </g>
    <g v-else-if="kind === 'cube'" stroke="#405077">
        <path d="M22 25L61 6L98 25L60 47Z" fill="#ffcd75" />
        <path d="M22 25L60 47V84L22 60Z" fill="#72bce2" />
        <path d="M60 47L98 25V60L60 84Z" fill="#89dbb1" />
    </g>
    <g v-else stroke="#4f5677">
        <g v-for="(h, i) in [43, 68, 31]" :key="i">
            <rect
                :x="14 + 32 * i"
                :y="78 - h"
                width="29"
                :height="h"
                rx="4"
                :fill="['#ffa45d', '#7cb2ea', '#81cab4'][i]"
            />
            <path
                v-for="j in Math.floor(h / 15)"
                :key="j"
                :d="'M' + (22 + i * 32) + ' ' + (85 - j * 15) + 'h13'"
                stroke="#fff9da"
                stroke-width="5"
            />
        </g>
    </g>
</template>
<script setup>
    defineProps({ kind: String });
</script>
