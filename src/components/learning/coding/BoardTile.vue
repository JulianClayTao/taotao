<template>
    <!-- 地图机关只读当前帧，木箱和灯光在复位时回到初态 -->
    <svg v-if="box" viewBox="0 0 80 80" aria-hidden="true">
        <rect
            x="6"
            y="6"
            width="68"
            height="68"
            rx="10"
            fill="#bc632b"
            stroke="#783815"
            stroke-width="4"
        />
        <rect
            x="13"
            y="13"
            width="54"
            height="54"
            rx="4"
            fill="#faaf4c"
            stroke="#ffdd91"
            stroke-width="5"
        />
        <path d="m16 16 48 48m0-48L16 64" stroke="#a55521" stroke-width="11" />
        <path d="m16 14 48 48m0-48L16 62" stroke="#ffd686" stroke-width="7" />
        <path
            v-if="tile === 'T'"
            d="M19 41 34 55 62 22"
            stroke="#006346"
            stroke-width="11"
            stroke-linecap="round"
            stroke-linejoin="round"
            fill="none"
        />
    </svg>
    <svg v-else-if="tile === 'I'" viewBox="0 0 80 80" aria-hidden="true">
        <path
            d="M40 10v60M14 25l52 30M14 55l52-30M30 17l10 10 10-10M30 63l10-10 10 10M14 37l14-4-3-13M55 60l-3-13 14-4M14 43l14 4-3 13M55 20l-3 13 14 4"
            stroke="#fff"
            stroke-width="5"
            fill="none"
            stroke-linecap="round"
        />
    </svg>
    <svg v-else-if="tile === 'P'" viewBox="0 0 80 80" aria-hidden="true">
        <circle cx="40" cy="40" r="36" fill="#6245b7" stroke="#f5e8ff" stroke-width="4" />
        <path
            d="M67 51C75 20 41 7 23 24S13 70 44 64 67 22 41 28 31 54 43 43"
            stroke="#ddacff"
            stroke-linecap="round"
            fill="none"
            stroke-width="7"
        />
        <path d="M60 8v16m-8-8h16" stroke="#fff" stroke-width="5" stroke-linecap="round" />
    </svg>
    <svg v-else-if="tile === '*'" viewBox="0 0 80 80" aria-hidden="true">
        <path
            d="M40 6 51 28 74 32 57 49 61 73 40 61 18 73 23 49 6 32 29 28Z"
            :fill="lit ? '#ffda44' : '#47577e'"
            :stroke="lit ? '#fff4a8' : '#c7f5ff'"
            stroke-width="5"
            stroke-linejoin="round"
        />
        <path
            v-if="lit"
            d="M26 35l7-1 6-12"
            stroke="white"
            stroke-width="5"
            stroke-linecap="round"
            fill="none"
        />
    </svg>
    <svg v-else-if="tile === 'T'" viewBox="0 0 80 80" aria-hidden="true">
        <circle cx="40" cy="40" r="31" fill="#fff" stroke="#ce4837" stroke-width="9" />
        <circle cx="40" cy="40" r="16" fill="#ce4837" />
    </svg>
    <svg v-else-if="tile === 'K' && !unlocked" viewBox="0 0 80 80" aria-hidden="true">
        <path
            d="M29 33 10 53v17h15v-9h10v-9h9L52 43A20 20 0 1 0 32 29L29 33ZM51 21a7 7 0 1 0 14 0 7 7 0 1 0-14 0"
            fill-rule="evenodd"
            fill="#ffd95e"
            stroke="#ad6022"
            stroke-width="4"
        />
    </svg>
    <svg v-else-if="tile === 'D'" viewBox="0 0 80 80" aria-hidden="true">
        <path
            d="M10 73V21L16 8 23 21V73M57 73V21L64 8 70 21V73"
            stroke="#773e1b"
            stroke-width="4"
            fill="#da9056"
        />
        <g v-if="!unlocked">
            <path d="M6 35h68M6 59h68" stroke="#884221" stroke-width="12" />
            <path d="M29 41V28a11 11 0 1 1 22 0V41" fill="none" stroke="#504551" stroke-width="6" />
            <rect
                x="22"
                y="34"
                width="36"
                height="28"
                rx="7"
                fill="#ffcb3b"
                stroke="#a35822"
                stroke-width="3"
            />
            <path d="M40 43v10" stroke="#79461d" stroke-width="6" stroke-linecap="round" />
        </g>
    </svg>
</template>
<script setup>
    defineProps({
        tile: { type: String, required: true },
        box: Boolean,
        lit: Boolean,
        unlocked: Boolean
    });
</script>
