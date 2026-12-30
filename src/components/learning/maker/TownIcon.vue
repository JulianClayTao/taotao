<template>
    <!-- 影片场与交通小镇的站点标识 -->
    <g stroke="#414267">
        <g v-if="kind === 'pinhole'">
            <path d="M16 28H37L44 14H74L82 28H104V73H16Z" fill="#9b8de9" />
            <circle cx="60" cy="49" r="25" fill="#eae9ff" /><circle
                cx="60"
                cy="49"
                r="17"
                fill="#4177aa"
            />
            <circle cx="54" cy="42" r="6" fill="white" stroke="none" /><path
                d="M89 37h8"
                stroke="#ffe778"
                stroke-width="6"
            />
        </g>
        <g v-else-if="kind === 'bend'">
            <path d="M18 35Q39 27 60 35T102 35V75H18Z" fill="#7fdaed" />
            <path d="M21 9L60 35L74 66" stroke="#e97642" stroke-width="6" fill="none" />
            <path d="M60 9V75" stroke-dasharray="4 5" stroke-width="2" /><circle
                cx="74"
                cy="66"
                r="8"
                fill="#ffe85e"
            />
        </g>
        <g v-else-if="kind === 'gel'">
            <circle cx="60" cy="32" r="24" fill="#f66079" /><circle
                cx="41"
                cy="56"
                r="24"
                fill="#61d592"
            /><circle cx="79" cy="56" r="24" fill="#5495ff" /><circle
                cx="60"
                cy="47"
                r="9"
                fill="white"
            />
        </g>
        <g v-else-if="kind === 'vista'"
            ><rect x="12" y="15" width="96" height="60" rx="14" fill="#9cdcf6" />
            <path d="M36 69L75 25L101 69Z" fill="#879ad2" /><path d="M40 72V60" /><path
                d="M40 24L20 62H59Z"
                fill="#35b586"
            />
        </g>
        <g v-else-if="kind === 'reel'">
            <path d="M14 14H106V77H14Z" fill="#453d6d" />
            <path d="M21 19H100M21 72H100" stroke-width="5" stroke="white" stroke-dasharray="7 5" />
            <rect x="25" y="25" width="70" height="41" rx="5" fill="#f8b49c" /><path
                d="M50 33L74 45L50 58Z"
                fill="white"
            />
        </g>
        <g v-else-if="kind === 'spokes'">
            <circle cx="60" cy="45" r="34" fill="#8feada" stroke-width="10" />
            <path d="M60 15V75M30 45H90M39 24L81 66M39 66L81 24" />
            <circle cx="60" cy="45" r="8" fill="#ffca54" /><circle
                cx="84"
                cy="69"
                r="7"
                fill="#fd6853"
            />
        </g>
        <g v-else-if="kind === 'rail'">
            <path d="M22 22H57V39H76V24H91V39L103 58V65H22Z" fill="#f48153" />
            <path d="M14 13H65V23H14Z" fill="#ffcf61" /><path d="M30 31H48V48H30Z" fill="#a9ebff" />
            <circle v-for="x in [34, 60, 86]" :key="x" :cx="x" cy="66" r="11" fill="#8faec7" />
        </g>
        <g v-else-if="kind === 'cross'">
            <rect x="38" y="5" width="44" height="76" rx="12" fill="#3c5066" />
            <circle
                v-for="(color, i) in ['#ff6150', '#ffcd63', '#51dfab']"
                :key="color"
                cx="60"
                :cy="20 + i * 23"
                r="10"
                :fill="color"
            />
        </g>
        <g v-else-if="kind === 'bus'">
            <rect x="11" y="19" width="98" height="48" rx="11" fill="#ffb83b" />
            <rect
                v-for="x in [20, 49, 78]"
                :key="x"
                :x="x"
                y="27"
                width="21"
                height="21"
                rx="4"
                fill="#bcecff"
            />
            <circle v-for="x in [31, 87]" :key="x" :cx="x" cy="67" r="11" fill="#74849e" />
        </g>
        <g v-else>
            <path d="M31 78L87 8M29 12L89 80" stroke-width="8" />
            <rect x="25" y="10" width="70" height="57" rx="16" fill="#38bda0" />
            <rect x="34" y="20" width="52" height="23" rx="5" fill="#d0f6ff" />
            <circle v-for="x in [41, 79]" :key="x" :cx="x" cy="55" r="5" fill="#ffe180" />
        </g>
    </g>
</template>
<script setup>
    defineProps({ kind: String });
</script>
