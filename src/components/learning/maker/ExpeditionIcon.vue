<template>
    <!-- 探索岛与操作台共用的图标，在彩色背景上保留轮廓 -->
    <svg
        viewBox="0 0 120 90"
        aria-hidden="true"
        fill="none"
        stroke-linecap="round"
        stroke-linejoin="round"
        stroke="#293d62"
        stroke-width="3"
    >
        <g v-if="kind === 'rover'">
            <path d="M68 39V18H48M40 62L60 46L84 62" stroke-width="7" />
            <rect x="28" y="8" width="51" height="24" rx="9" fill="#fff4c7" />
            <circle v-for="x in [40, 64]" :key="x" :cx="x" cy="20" r="7" fill="#3e8ac1" />
            <path d="M81 49L95 25" stroke-width="5" />
            <circle cx="96" cy="22" r="6" fill="#ff6f58" />
            <path d="M17 38H99L92 64H28Z" fill="#ffa847" />
            <path d="M34 48H59" stroke="white" stroke-width="5" />
            <g v-for="x in [27, 60, 93]" :key="x">
                <circle :cx="x" cy="68" r="14" fill="#39557a" />
                <circle :cx="x" cy="68" r="7" fill="#e2edfa" />
            </g>
        </g>
        <g v-else-if="kind === 'eclipse'">
            <path
                v-for="i in 12"
                :key="i"
                d="M60 4V10"
                :transform="'rotate(' + i * 30 + ' 60 45)'"
                stroke="#f29a26"
                stroke-width="5"
            />
            <circle cx="60" cy="45" r="31" fill="#ffcb42" />
            <circle cx="76" cy="36" r="27" fill="#394b81" />
            <path d="M60 30Q63 20 73 20" stroke="#798bc7" stroke-width="6" />
        </g>
        <g v-else-if="kind === 'solar'">
            <circle cx="83" cy="25" r="21" fill="#ffce47" stroke="#ca7312" />
            <path d="M59 55V79M38 80H80" stroke-width="8" />
            <path d="M26 21H110L94 64H10Z" fill="#407ac4" />
            <path d="M27 42H94M50 25L37 60M78 25L65 60" stroke="#8ee1ff" />
        </g>
        <g v-else-if="kind === 'chute'">
            <path d="M14 43L55 70M106 43L65 70M44 41L57 70M76 41L63 70" />
            <path
                d="M13 46C19 -9 101 -9 107 46Q90 34 76 46Q60 34 44 46Q29 34 13 46Z"
                fill="#ff8665"
            />
            <path d="M44 46Q45 16 60 5Q75 16 76 46Q60 34 44 46" fill="#fff5de" />
            <rect x="47" y="63" width="26" height="21" rx="5" fill="#fbb844" />
        </g>
        <g v-else-if="kind === 'stars'">
            <path d="M19 57L43 18L73 69L97 30" stroke="#7760be" stroke-width="5" />
            <path
                v-for="p in ['19 57', '43 18', '73 69', '97 30']"
                :key="p"
                :transform="'translate(' + p + ')'"
                d="M0 -15L5 -5L15 0L5 5L0 15L-5 5L-15 0L-5 -5Z"
                fill="#ffce4b"
            />
        </g>
        <g v-else-if="kind === 'canal'">
            <path d="M5 56H42V36H75V20H115V76H5Z" fill="#6fcfe6" />
            <path d="M42 71V15M75 71V15" stroke-width="8" />
            <path d="M58 61V43M50 52L58 43L66 52" stroke="#fff" stroke-width="5" />
            <path d="M10 58V75M110 18V74" />
        </g>
        <g v-else-if="kind === 'echo'">
            <path d="M40 20L58 6L79 20L91 35H30Z" fill="#ffad43" />
            <path d="M12 20H108L93 39H27Z" fill="#73cbd3" />
            <path
                d="M46 48Q60 61 74 48M34 56Q60 83 86 56M22 62Q60 103 98 62"
                stroke="#2789bf"
                stroke-width="5"
            />
        </g>
        <g v-else-if="kind === 'beacon'">
            <path d="M46 27L7 14V46L46 35M74 27L113 14V46L74 35" fill="#ffdf78" stroke="#ffa534" />
            <path d="M43 78L50 30H70L77 78Z" fill="#fffbef" />
            <path d="M47 53L73 43L75 56L45 66Z" fill="#f36b54" stroke="none" />
            <rect x="45" y="21" width="30" height="18" fill="#ffd150" />
            <path d="M40 21L60 5L80 21ZM38 39H82M35 79H85" fill="#ff8351" />
        </g>
        <g v-else-if="kind === 'cargo'">
            <path d="M22 44V12H50V44M28 22H43" fill="#fff1bb" />
            <rect x="51" y="21" width="21" height="23" fill="#ff994d" />
            <rect x="73" y="21" width="21" height="23" fill="#ffd66a" />
            <path d="M7 44H113L93 72H26Z" fill="#449cd0" />
            <path d="M32 56H76" stroke="white" stroke-width="5" />
        </g>
        <g v-else>
            <path d="M56 5V58H19Z" fill="#fffaf0" />
            <path d="M64 14L98 55H64Z" fill="#ffbd48" />
            <path d="M7 59H113L91 79H27Z" fill="#f57751" />
            <path d="M43 68H72" stroke="white" stroke-width="5" />
        </g>
    </svg>
</template>

<script setup>
    defineProps({ kind: String });
</script>
