<template>
    <!-- 各站点的手绘标识也用于课堂里的角色与道具 -->
    <svg
        viewBox="0 0 120 90"
        aria-hidden="true"
        stroke-width="3"
        stroke-linejoin="round"
        stroke-linecap="round"
    >
        <ellipse cx="60" cy="80" rx="38" ry="5" fill="#143e6019" />
        <g v-if="kind === 'bee'" stroke="#704431">
            <path d="M55 40C16 27 44-15 59 32C68-9 105 24 65 40Z" fill="#e6fcff" stroke="#4095aa" />
            <path d="M95 49l15 6-16 5" fill="#58412c" />
            <ellipse cx="68" cy="52" rx="32" ry="21" fill="#ffbf32" />
            <path d="M77 35Q88 54 77 69M92 41Q97 54 90 65" stroke-width="7" fill="none" />
            <circle cx="43" cy="49" r="24" fill="#ffda6e" />
            <path d="M38 25l-6-10m19 11 6-12" fill="none" />
            <circle v-for="x in [32, 53]" :key="x" :cx="x" cy="47" r="3" fill="#593721" />
            <path d="M38 54q4 6 9 0" fill="none" />
            <path d="M26 55h4m23 0h4" stroke="#ff8b69" stroke-width="5" />
        </g>
        <g v-else-if="kind === 'wind'">
            <path d="M34 78V12" stroke="#525e85" stroke-width="6" />
            <path d="M37 16Q65 14 107 38L103 55Q65 40 37 49Z" fill="#fa7c4e" stroke="#ab4e2c" />
            <path d="M56 20L52 45M83 30L77 47" stroke="white" stroke-width="12" />
            <path d="M10 27h12m-16 9h16m-8 9h8" stroke="#328694" />
        </g>
        <g v-else-if="kind === 'rain'">
            <path
                d="M29 53C5 50 11 20 35 23C42-4 79-4 85 26C113 21 117 54 92 54Z"
                fill="white"
                stroke="#5383a7"
            />
            <path d="M39 62l-7 11m31-9-8 13m34-15-7 11" stroke="#219dd7" stroke-width="8" />
        </g>
        <g v-else-if="kind === 'moon'">
            <path d="M63 8A36 36 0 1 0 97 57Q48 61 63 8" fill="#ffd160" stroke="#dd8a28" />
            <path d="M86 9l4 10 11 5-11 4-4 11-4-11-10-4 10-5Z" fill="#efa12e" />
            <path d="M35 48q5 5 11 0" fill="none" stroke="#934539" />
        </g>
        <g v-else-if="kind === 'leaf'">
            <path d="M27 68Q6 11 99 9Q103 86 27 68" fill="#70c574" stroke="#246d50" />
            <path
                d="M16 80L88 20M44 57L38 37M60 43L83 44M60 43L58 24M44 57L66 60"
                fill="none"
                stroke="#e4ffa8"
                stroke-width="5"
            />
        </g>
        <g v-else-if="kind === 'pipe'">
            <path
                v-for="(color, i) in ['#3c6d95', '#5ac5df', '#c4faff']"
                :key="color"
                d="M26 66V33Q26 24 36 24H73Q84 24 84 35V47"
                :stroke="color"
                :stroke-width="[24, 17, 6][i]"
                fill="none"
            />
            <path d="M84 55q-20 24 0 25q20-1 0-25" fill="#2791e1" />
        </g>
        <g v-else-if="kind === 'jug'" stroke="#3b7891">
            <path d="M84 29H95Q118 53 82 62" stroke-width="8" fill="none" />
            <path d="M14 14H89L81 77H34L29 29Z" fill="#dffbff" />
            <path d="M33 39H84L79 74H37Z" fill="#ffb454" stroke="none" />
            <path d="M41 24h15m-14 12h9m-9 12h16m-14 12h8" />
        </g>
        <g v-else-if="kind === 'gear'" transform="translate(60,44)" stroke="#226c94">
            <path
                v-for="n in 8"
                :key="n"
                d="M-9-23L-6-37H6L9-23"
                :transform="'rotate(' + 45 * n + ')'"
                fill="#ffbd57"
            />
            <circle r="28" fill="#ffbd57" />
            <circle r="12" fill="#f2ffff" />
        </g>
        <g v-else-if="kind === 'pack'" stroke="#95562b">
            <path d="M20 28H101V63L62 80L20 65Z" fill="#eba452" />
            <path d="M62 80V47L101 28V63Z" fill="#cd783a" />
            <path d="M20 28L60 10L101 28L62 47Z" fill="#ffdc85" />
            <path d="M41 19L81 37V52" stroke="#ffefc7" stroke-width="10" />
        </g>
        <g v-else-if="kind === 'mirror'">
            <path d="M8 59L57 58L73 16" stroke="#ec912f" stroke-width="7" fill="none" />
            <rect
                x="27"
                y="51"
                width="70"
                height="16"
                rx="6"
                transform="rotate(-35 62 59)"
                stroke="#246698"
                fill="#88e6ff"
            />
            <path
                d="M79 4L86 17L102 19L91 31L93 44L79 38L65 45L67 30L56 20L72 17Z"
                stroke="#bd631f"
                fill="#ffd958"
            />
        </g>
        <g v-else-if="kind === 'filter'" stroke="#524564">
            <circle cx="39" cy="36" r="26" fill="#ff6969" />
            <circle cx="81" cy="36" r="26" fill="#44caa7" fill-opacity=".85" />
            <circle cx="60" cy="59" r="26" fill="#5092f7" fill-opacity=".87" />
            <path
                d="M27 32Q29 22 40 21M71 29Q75 24 80 24M48 60Q48 52 55 50"
                stroke="#fff"
                fill="none"
                stroke-width="5"
            />
        </g>
        <g v-else-if="kind === 'glide'" stroke="#354f70">
            <path d="M10 67H54M15 53H35" stroke="#44b6ce" stroke-width="5" />
            <rect x="32" y="39" width="76" height="34" rx="14" fill="#7380aa" />
            <path d="M34 54H106" stroke="#fff" stroke-width="6" />
            <path d="M62 34V15H88" stroke="#cd473c" stroke-width="12" fill="none" />
            <ellipse cx="70" cy="35" rx="35" ry="12" fill="#ff866a" />
        </g>
        <g v-else-if="kind === 'domino'" stroke="#4a506e">
            <rect
                x="14"
                y="21"
                width="23"
                height="56"
                rx="5"
                fill="#ffb445"
                transform="rotate(-23 25 75)"
            />
            <rect x="48" y="17" width="23" height="60" rx="5" fill="#56c7bd" />
            <rect x="83" y="12" width="23" height="65" rx="5" fill="#fe7966" />
            <path d="M60 32v1m0 24v1m34-25v1m0 19v1" stroke="#fff" stroke-width="8" />
        </g>
        <g v-else-if="kind === 'swing'" stroke="#594573">
            <path d="M28 12V45M68 12L89 67" stroke-width="5" />
            <rect x="9" y="6" width="99" height="13" rx="4" fill="#a68cdc" />
            <circle cx="28" cy="46" r="16" fill="#65c3fa" />
            <circle cx="89" cy="66" r="16" fill="#ffb449" />
            <path d="M51 73Q59 78 71 77" stroke="#fd9853" fill="none" stroke-width="5" />
        </g>
        <g v-else-if="kind === 'runoff'">
            <path
                d="M28 48Q0 42 18 22Q21 17 34 19Q55 -5 72 18Q103 10 106 33Q107 49 87 48Z"
                fill="#d9f4ff"
                stroke="#38749a"
            />
            <path d="M38 54l-5 9m29-9l-5 9m29-9l-5 9" stroke="#2f9dc6" stroke-width="6" />
            <rect x="14" y="71" width="92" height="12" rx="5" fill="#66c278" stroke="#277356" />
        </g>
        <g v-else-if="kind === 'dry'" stroke="#286e89">
            <path d="M60 6C50 20 29 40 29 54A31 28 0 0 0 91 54Q91 38 60 6Z" fill="#58c7f5" />
            <path d="M42 54Q42 43 50 39" stroke="#fff" stroke-width="7" />
            <path
                d="M10 65V18L3 29M107 62V15L99 27"
                stroke="#649f9d"
                stroke-width="5"
                fill="none"
            />
        </g>
        <g v-else-if="kind === 'layer'" stroke="#814a35">
            <path d="M14 57L55 43L106 55V75L65 85L14 72Z" fill="#ed896c" />
            <path d="M14 36L55 23L106 35V55L65 67L14 55Z" fill="#9dc8d6" />
            <path d="M14 19L55 6L106 19V36L65 48L14 36Z" fill="#ffbf5c" />
            <path d="M14 19L65 31L106 19M65 31V48" fill="none" />
        </g>
        <g v-else-if="kind === 'sieve'" stroke="#835443">
            <circle cx="31" cy="24" r="14" fill="#9cadb9" />
            <circle cx="62" cy="32" r="8" fill="#ed915d" />
            <circle cx="88" cy="20" r="15" fill="#7ea0a5" />
            <path d="M10 33L26 62H94L110 33" fill="#ffdf9c" />
            <path d="M21 49H98M41 50V62M61 50V62M80 50V62" />
            <circle cx="55" cy="77" r="7" fill="#ed915d" />
        </g>
        <g v-else-if="kind === 'albedo'" stroke="#a95336">
            <circle cx="89" cy="24" r="18" fill="#ffcd42" />
            <path d="M19 46H92V79H19Z" fill="#ffbd79" />
            <path d="M7 49L54 10L104 49Z" fill="#fff4d6" />
            <path d="M48 79V58H66V79" fill="#b06441" />
        </g>
        <g v-else-if="kind === 'cam'" stroke="#6c4639">
            <circle cx="60" cy="61" r="24" fill="#f88958" />
            <circle cx="60" cy="66" r="7" fill="#ffda63" />
            <path d="M24 39H96" stroke-width="7" />
            <ellipse v-for="x in [49, 71]" :key="x" :cx="x" cy="15" rx="6" ry="12" fill="#fffaf2" />
            <rect x="36" y="18" width="48" height="20" rx="10" fill="#fffaf2" />
            <path d="M51 27v2m18-2v2m-13 0q4 5 8 0" fill="none" />
        </g>
        <g v-else-if="kind === 'belt'" stroke="#334c67">
            <path d="M37 16L94 28M37 74L94 62" stroke-width="6" />
            <circle cx="36" cy="45" r="29" fill="#60c7b2" />
            <circle cx="92" cy="45" r="18" fill="#fba444" />
            <path d="M36 45V23M92 45V33" stroke="#fff" stroke-width="6" />
            <circle v-for="x in [36, 92]" :key="x" :cx="x" cy="45" r="6" fill="#ffefbf" />
        </g>
        <g v-else-if="kind === 'slider'" stroke="#674d44">
            <circle cx="41" cy="45" r="34" fill="#5ab1ca" />
            <path d="M48 38H103V52H48Z" fill="#f99347" />
            <rect x="44" y="9" width="18" height="72" rx="8" fill="#ffcd57" />
            <rect x="95" y="22" width="13" height="46" rx="4" fill="#ff6948" />
            <circle cx="53" cy="33" r="7" fill="#eb4839" stroke="white" />
        </g>
        <g v-else-if="kind === 'marble'" stroke="#723e30">
            <path d="M34 16L91 38L35 58L76 75" fill="none" stroke-width="12" />
            <path d="M34 16L91 38L35 58L76 75" fill="none" stroke="#ffce57" stroke-width="6" />
            <circle cx="33" cy="15" r="12" fill="#ff7456" />
            <circle cx="87" cy="36" r="12" fill="#52cebc" />
            <path d="M62 71H100L95 85H67Z" fill="#ff9543" />
        </g>
        <g v-else-if="kind === 'crane'" stroke="#684435">
            <rect x="14" y="9" width="92" height="14" rx="4" fill="#ffbc39" />
            <path
                d="M37 9l-9 14m31 -14l-9 14m31 -14l-9 14m-12 0v10q19 9 0 14l-31 15m31 -15l31 15"
                fill="none"
            />
            <rect x="25" y="59" width="70" height="24" rx="4" fill="#ed8052" />
            <path d="M60 60v22" stroke="#ffecc0" stroke-width="11" />
        </g>
        <g v-else-if="kind === 'rosette'" stroke="#5c3974">
            <ellipse
                v-for="n in 8"
                :key="n"
                cx="60"
                cy="22"
                rx="10"
                ry="18"
                :fill="n % 2 ? '#ae88e2' : '#fa8e90'"
                :transform="'rotate(' + n * 45 + ' 60 45)'"
            />
            <circle cx="60" cy="45" r="12" fill="#ffcc3e" />
        </g>
        <g v-else-if="kind === 'tiles'" stroke="#305a7c">
            <rect x="23" y="8" width="74" height="74" rx="7" fill="#fff0c2" />
            <circle cx="60" cy="45" r="21" stroke="#159d99" stroke-width="10" fill="none" />
            <path d="M23 45H97M60 8V82" />
            <circle cx="60" cy="45" r="8" fill="#ffb732" />
        </g>
        <g v-else-if="kind === 'blocks'" stroke="#574277">
            <g
                v-for="([x, y, color], i) in [
                    [37, 50, '#4ec3c1'],
                    [82, 50, '#ffae46'],
                    [60, 16, '#b48fef']
                ]"
                :key="i"
                :transform="'translate(' + x + ' ' + y + ')'"
            >
                <path d="M0 -12L22 0V22L0 34L-22 22V0Z" :fill="color" />
                <path d="M-22 0L0 12L22 0M0 12V34" fill="none" />
                <path d="M0 -10L19 0L0 10L-19 0Z" fill="#fff6" stroke="none" />
            </g>
        </g>
        <g v-else-if="kind === 'press'" stroke="#4a4c72">
            <rect
                v-for="(fill, i) in ['#ffe149', '#f26d9c', '#52d8e4']"
                :key="fill"
                :x="11 + i * 19"
                :y="30 - i * 11"
                width="59"
                height="52"
                rx="6"
                :fill="fill"
                fill-opacity=".9"
            />
            <path d="M79 16V48M62 32H96" stroke="#fff" stroke-width="6" />
        </g>
        <g v-else-if="kind === 'fax'">
            <rect x="22" y="7" width="76" height="76" rx="9" fill="#fff9e0" stroke="#543b7a" />
            <rect
                v-for="i in [1, 3, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 16, 17, 18, 22]"
                :key="i"
                :x="28 + 13 * (i % 5)"
                :y="13 + 13 * Math.floor(i / 5)"
                width="12"
                height="12"
                rx="2"
                fill="#704aad"
            />
        </g>
        <!-- 动物观察和科学侦探 -->
        <g
            v-else-if="['prints', 'meadow', 'beak'].includes(kind)"
            transform="translate(15 0) scale(.9)"
        >
            <circle cx="50" cy="50" r="43" fill="#fff5cd" />
            <WildMark :kind="kind" :type="0" bright />
        </g>
        <g v-else-if="kind === 'leap'" stroke="#266347">
            <ellipse cx="60" cy="74" rx="48" ry="9" fill="#68b959" />
            <rect x="22" y="26" width="76" height="44" rx="22" fill="#a1dc62" />
            <g v-for="x in [38, 82]" :key="x">
                <circle :cx="x" cy="24" r="15" fill="#fcfae4" />
                <circle :cx="x + 2" cy="25" r="6" fill="#285244" />
                <circle :cx="x" cy="51" r="6" fill="#ffa473" stroke="none" />
            </g>
            <path d="M50 50Q60 62 70 50" fill="none" />
        </g>
        <g v-else-if="kind === 'flock'" stroke="#3b5772">
            <path d="M86 35L111 43L84 51" fill="#ffa943" />
            <path
                d="M39 41Q47 47 57 26C79 2 107 34 89 57Q75 82 40 60L12 64L26 50L13 31Z"
                fill="#fffce8"
            />
            <path d="M66 46Q41 54 27 0Q73 11 71 39Z" fill="#7089be" />
            <circle cx="78" cy="32" r="4" />
        </g>
        <g v-else-if="kind === 'weigh'" stroke="#344875">
            <path d="M60 15V77M41 77H79M26 22H94" stroke-width="7" />
            <path
                v-for="x in [26, 94]"
                :key="x"
                :transform="'translate(' + x + ' 22)'"
                d="M0 0L-21 32Q0 58 21 32ZM-21 32H21"
                fill="#ffca69"
            />
            <circle cx="60" cy="21" r="10" fill="#ff8d64" />
        </g>
        <g v-else-if="kind === 'ink'" stroke="#4b5282">
            <rect x="42" y="5" width="36" height="72" fill="#fffeed" rx="4" />
            <path d="M15 41L24 80H96L105 41" fill="#73d6f2" fill-opacity=".55" />
            <path
                v-for="(shade, i) in ['#379689', '#cf5683', '#8057c1']"
                :key="shade"
                :d="'M51 ' + (19 + i * 16) + 'h18'"
                :stroke="shade"
                stroke-width="7"
            />
        </g>
        <g v-else-if="kind === 'stencil'" stroke="#3b4565">
            <rect
                x="25"
                y="10"
                width="70"
                height="70"
                rx="9"
                fill="#857fc1"
                transform="rotate(17 60 45)"
            />
            <rect x="25" y="10" width="70" height="70" rx="9" fill="#495b8b" />
            <rect
                v-for="i in [0, 2, 4, 7]"
                :key="i"
                :x="32 + 21 * (i % 3)"
                :y="17 + 21 * Math.floor(i / 3)"
                width="15"
                height="15"
                fill="#ffdc65"
                stroke="none"
            />
        </g>
        <g v-else-if="kind === 'shelf'" stroke="#77482d">
            <path d="M13 69H108V78H13Z" fill="#ec9b60" />
            <path
                d="M39 20L46 34L63 37L51 50L54 67L39 59L24 67L28 50L15 37L32 34Z"
                fill="#ffce50"
            />
            <path d="M88 16A26 26 0 1 0 109 56Q73 55 88 16" fill="#b9a1f8" />
        </g>
        <g v-else-if="kind === 'locate'" stroke="#344671">
            <path d="M10 26L42 16L73 25L107 14V67L73 78L42 69L10 78Z" fill="#fff1bd" />
            <path d="M42 16V69M73 25V78" stroke="#dfa86a" />
            <circle cx="50" cy="35" r="25" fill="#96dff9" fill-opacity=".83" stroke-width="7" />
            <path d="M69 54L93 76" stroke-width="11" />
            <path d="M39 25L60 45M60 25L39 45" stroke="#ed6747" stroke-width="6" />
        </g>
        <TownIcon v-else-if="townTasks[kind]" :kind="kind" />
        <SiteIcon v-else-if="siteTasks[kind]" :kind="kind" />
        <ExpeditionIcon v-else-if="expeditions[kind]" :kind="kind" />
        <g v-else>
            <path
                d="M9 29L43 20L75 31L109 20V71L75 82L43 70L9 80Z"
                fill="#e4ed96"
                stroke="#477268"
            />
            <path d="M43 20V70M75 31V82" stroke="#7ac699" />
            <path d="M22 61Q55 28 81 65" fill="none" stroke-dasharray="5 7" stroke="#427990" />
            <path d="M61 53Q23 7 61 6Q98 7 61 53" stroke="#a64535" fill="#fd7356" />
            <circle cx="61" cy="23" r="7" fill="#fff" />
        </g>
    </svg>
</template>

<script setup>
    import SiteIcon from './SiteIcon.vue';
    import TownIcon from './TownIcon.vue';
    import WildMark from './WildMark.vue';
    import ExpeditionIcon from './ExpeditionIcon.vue';

    import { siteTasks } from '@/config/maker/siteTasks';
    import { townTasks } from '@/config/maker/townTasks';
    import { expeditions } from '@/config/maker/expeditions';

    defineProps({ kind: { type: String, required: true } });
</script>
