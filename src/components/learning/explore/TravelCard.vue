<template>
    <!-- 旅行手记里的缩略风景，轮廓和线索一一对应 -->
    <svg
        viewBox="0 0 240 132"
        class="postcard"
        role="img"
        :aria-label="place.name + '风景插画'"
        stroke-linejoin="round"
        stroke-linecap="round"
    >
        <defs>
            <linearGradient id="skyline" x2="0" y2="1">
                <stop stop-color="#77cfff" />
                <stop offset="1" stop-color="#fffbcb" />
            </linearGradient>
            <linearGradient id="harbor" x2=".1" y2="1">
                <stop stop-color="#58d9dc" />
                <stop offset="1" stop-color="#2486b7" />
            </linearGradient>
            <g id="palm">
                <path d="M0 0L5-28" stroke="#936132" stroke-width="5" />
                <path
                    d="M5-25Q-11-16-15-21Q-11-31 3-29Q-6-42-11-37Q1-49 6-33Q23-45 25-34L12-30Q29-30 26-19Z"
                    fill="#1c8653"
                />
            </g>
        </defs>
        <path d="M0 0H240V132H0Z" fill="url(#skyline)" />
        <circle cx="191" cy="33" r="19" fill="#fff6b2" />
        <path
            d="M7 40q0-8 14-8q12-22 26-4q14-2 16 12ZM143 23q4-7 10-6q8-14 18 0q8 0 9 6Z"
            fill="#fff"
            opacity=".86"
        />
        <path d="M0 74Q30 47 70 66T139 69T240 57V126H0" fill="#78bba5" />
        <path d="M0 82L44 72L111 90L189 67L240 78V98H0Z" fill="#489880" />
        <path d="M0 90H240V132H0Z" fill="url(#harbor)" />
        <path d="M19 101h29m17 16h26m90-9h31m-88 12h16" stroke="#bbf6ed" stroke-width="3" />

        <!-- 长城、金字塔、海港与铁塔 -->
        <g v-if="place.id === 0">
            <path d="M0 102L47 54L129 93L207 48L240 80V132H0Z" fill="#337b5b" />
            <path
                d="M14 132L86 93L61 71L175 58L199 48"
                stroke="#855844"
                stroke-width="20"
                fill="none"
            />
            <path
                d="M14 124L86 86L61 64L175 51L199 41"
                stroke="#ffcd81"
                stroke-width="13"
                fill="none"
            />
            <g
                v-for="(pos, i) in [
                    'translate(77 51) scale(.65)',
                    'translate(184 40) scale(.5)',
                    'translate(82 89)'
                ]"
                :key="i"
                :transform="pos"
            >
                <path d="M-24 12L-20-27H20L24 12Z" fill="#be7342" />
                <path d="M-25-20V-36H-14V-29H-6V-36H6V-29H14V-36H25V-20Z" fill="#ffd08f" />
                <path d="M-7 12V-3A7 7 0 0 1 7-3V12" fill="#70463b" />
            </g>
        </g>
        <g v-else-if="place.id === 1">
            <path d="M0 76Q120 55 240 76V132H0" fill="#f8c564" />
            <g
                v-for="(x, i) in [169, 80]"
                :key="x"
                :transform="'translate(' + x + ' 102) scale(' + (i ? 1 : 0.66) + ')'"
            >
                <path d="M-71 0L10-84L72 0Z" fill="#ffe58c" />
                <path d="M10-84L72 0H-3Z" fill="#b96037" />
                <path d="M-41-23h27m-10-20h14" stroke="#e6a64e" stroke-width="5" />
            </g>
            <path d="M0 101Q67 130 180 100L240 95V132H0Z" fill="#edaa50" />
            <use href="#palm" x="210" y="118" />
        </g>
        <g v-else-if="place.id === 2">
            <path d="M21 103L38 79H205L224 103Z" fill="#ad6040" />
            <path
                d="M43 80Q41 51 22 36Q61 30 97 80M93 80Q88 42 61 16Q136 17 153 80M146 80Q167 37 211 41Q186 66 190 80Z"
                fill="#fffaf1"
                stroke="#accde1"
                stroke-width="3"
            />
            <path
                d="M78 80Q77 48 61 16L103 80M97 80Q106 55 134 47L123 80M147 80Q167 57 190 54L171 80"
                fill="#b7d8ec"
            />
            <path d="M34 85H207M23 95H218" stroke="#ffe4ad" stroke-width="4" />
        </g>
        <g v-else-if="place.id === 3">
            <path d="M0 96H240V132H0" fill="#a6cd67" />
            <path d="M0 110L240 100V126L0 119Z" fill="#5dbdd2" />
            <path
                d="M120 7Q116 72 73 113H94Q120 76 146 113H167Q124 72 120 7"
                fill="#775052"
                stroke="#493f51"
                stroke-width="4"
            />
            <path d="M99 69H141M87 88H153M111 43H129" stroke="#493f51" stroke-width="6" />
            <path
                d="M112 63L126 48M128 63L115 48M106 72L138 85M132 72L101 85"
                stroke="#ffd189"
                stroke-width="3"
            />
        </g>

        <!-- 港口雕像、河流、冰盖与火山 -->
        <g v-else-if="place.id === 4">
            <path d="M72 109L93 92H147L168 109" fill="#467d57" />
            <path d="M96 103L103 82H137L144 103Z" fill="#bf926a" />
            <path
                d="M99 85L110 53L90 25L98 22L120 45L141 50L148 86Z"
                fill="#2fac98"
                stroke="#287871"
                stroke-width="4"
            />
            <path d="M118 50L114 79M136 80L122 54" stroke="#98ece2" stroke-width="5" />
            <path
                d="M109 35L98 29L110 28L106 15L116 22L121 9L126 22L136 15L132 28L145 29L129 35"
                fill="#237c75"
            />
            <circle cx="121" cy="34" r="10" fill="#7bdec7" />
            <path d="M85 22Q81 16 94 4L97 22Z" fill="#f89432" />
            <path d="M84 24H100" stroke="#785240" stroke-width="5" />
            <path d="M134 45L152 49L145 70L128 63" fill="#75d5bf" />
        </g>
        <g v-else-if="place.id === 5">
            <path d="M0 77Q47 47 120 76T240 69V132H0Z" fill="#48a855" />
            <path
                d="M91 65Q28 80 124 84T128 100T62 132H165Q204 115 163 112T166 101Q227 79 125 79T100 65"
                fill="#ffe5a5"
            />
            <use v-for="x in [34, 65, 183, 210]" :key="x" href="#palm" :x="x" :y="80 + (x % 37)" />
        </g>
        <g v-else-if="place.id === 6 || place.id === 7 || place.id === 8 || place.id === 17">
            <path d="M-8 92L43 51L64 63L104 19L136 19L204 69L221 55L257 92Z" fill="#557bb2" />
            <path d="M62 65L104 19H136L181 53L150 43L145 54L124 39L101 53L98 41Z" fill="#f9fdff" />
            <path
                d="M0 75L43 51L27 74L51 66L64 75L102 58L73 91H0M176 91L221 55L205 84L234 76L240 90Z"
                fill="#abdbf5"
            />
            <path
                v-if="place.id === 6"
                d="M0 70L123 53L240 72V94L123 110L0 96ZM83 121L123 115L167 124L142 132H87Z"
                fill="#f3ffff"
            />
            <path
                v-else-if="place.id === 17"
                d="M105 39L173 58L130 80L199 97L207 132H39L84 98L51 82Z"
                fill="#d6fafa"
                stroke="#8dd4ef"
                stroke-width="5"
            />
            <path v-else-if="place.id === 8" d="M0 82Q120 104 240 78V132H0Z" fill="#f6c65b" />
            <g v-else>
                <path d="M0 88Q56 76 76 92H0" fill="#693f43" />
                <path d="M0 99Q17 55 43 60" stroke="#78454b" stroke-width="7" fill="none" />
                <path d="M0 61Q6 44 23 50Q45 30 61 58Q75 67 56 73H0Z" fill="#fc99b2" />
            </g>
        </g>
        <!-- 梯田、珊瑚、火山岛 -->
        <g v-else-if="place.id === 9">
            <path d="M0 97L73 9L99 58L141 31L240 103" fill="#39846d" />
            <path d="M0 75H240V132H0Z" fill="#94c94d" />
            <path
                d="M0 83H142L96 120H0M0 100H118M171 85L139 124H240M153 105H240"
                fill="none"
                stroke="#876740"
                stroke-width="8"
            />
            <path
                d="M126 83V63L151 45L177 63V83H159V69H147V83ZM183 83V73L203 58L224 73V83Z"
                fill="#d8aa73"
            />
        </g>
        <g v-else-if="place.id === 10">
            <rect y="22" width="240" height="110" fill="url(#harbor)" />
            <path
                d="M0 22q20-10 40 0t40 0t40 0t40 0t40 0t40 0"
                fill="none"
                stroke="#edfffd"
                stroke-width="5"
            />
            <path
                d="M45 129V77M45 104L21 91V83M45 94L64 80V63M176 129V74M177 105L207 81M176 117L147 91"
                stroke="#ff806d"
                stroke-width="12"
                fill="none"
            />
            <path d="M0 121Q54 108 120 118T240 119V132H0" fill="#fcdb83" />
            <path d="M88 78Q110 45 144 72Q120 102 88 78L70 87V62Z" fill="#ffb02e" />
            <path d="M106 65L110 85M122 64L127 83" stroke="white" stroke-width="6" />
            <circle cx="136" cy="71" r="3" />
        </g>
        <g v-else-if="place.id === 11 || place.id === 15">
            <path d="M25 98L99 32H132L187 76L225 98Z" fill="#635c73" />
            <path d="M99 32Q81 16 100 14Q113-1 133 13Q153 16 132 32Z" fill="#fff" opacity=".84" />
            <path d="M99 32L133 32L144 51L115 42L100 72L99 45L76 53Z" fill="#ff7f41" />
            <path
                v-if="place.id === 11"
                d="M0 93L35 44L78 73L112 80L85 112L32 106Z"
                fill="#e1faff"
                stroke="#acf5fa"
                stroke-width="6"
            />
            <g v-else>
                <path d="M3 103Q85 55 166 103Z" fill="#71bf59" />
                <use href="#palm" x="44" y="98" />
                <use href="#palm" x="82" y="92" />
            </g>
        </g>

        <!-- 白色穹顶、瀑布、海角与钟楼 -->
        <g v-else-if="place.id === 12">
            <path d="M0 94H240V132H0Z" fill="#66a965" />
            <path d="M107 99H133L158 132H82Z" fill="#4bd2e2" />
            <g fill="#fffaf0" stroke="#bd967f" stroke-width="2">
                <path
                    d="M120 12V28M95 58Q82 41 120 22Q158 41 145 58ZM57 96V63H96V54H144V63H183V96Z"
                />
                <path
                    v-for="x in [36, 192]"
                    :key="x"
                    :transform="'translate(' + x + ' 0)'"
                    d="M0 97L2 47L6 32L10 47L12 97Z"
                />
            </g>
            <path
                d="M108 96V76L120 65L132 76V96ZM69 93V80L76 73L83 80V93ZM157 93V80L164 73L171 80V93Z"
                fill="#754b58"
            />
            <path d="M23 99H217" stroke="#fff3de" stroke-width="6" />
        </g>
        <g v-else-if="place.id === 13">
            <path d="M0 62Q87 80 240 53V101L38 113H0Z" fill="#625851" />
            <path d="M34 63Q93 74 224 52L205 102L144 112L49 114Z" fill="#67dede" />
            <path
                d="M34 63Q93 74 224 52M49 65L62 113M80 69L86 104M139 66L137 109M208 56L195 95"
                stroke="#effffd"
                stroke-width="8"
                fill="none"
            />
            <path
                d="M23 119Q14 98 62 99Q82 83 113 103Q136 90 154 100Q185 83 202 99Q222 98 219 111Z"
                fill="#ecffff"
            />
        </g>
        <g v-else-if="place.id === 14">
            <path d="M0 51L72 30L123 78L170 83L215 110H0Z" fill="#aa6744" />
            <path d="M0 48L74 25L132 76L171 81L182 89L88 79L49 60L0 71Z" fill="#8cb851" />
            <path
                d="M9 120Q50 94 74 112T152 108T250 118"
                fill="none"
                stroke="#fff"
                stroke-width="7"
            />
        </g>
        <g v-else>
            <path
                d="M35 96V67L45 51L54 67H143V96H35M138 96V41H176V96Z"
                fill="#d88742"
                stroke="#745644"
                stroke-width="3"
            />
            <path d="M136 42L156 4L178 42Z" fill="#374965" />
            <circle cx="157" cy="61" r="15" fill="#fff8da" stroke="#845225" stroke-width="3" />
            <path d="M157 50V61L165 64" fill="none" stroke="#493554" stroke-width="3" />
            <path
                v-for="i in 7"
                :key="i"
                :d="'M' + (36 + i * 12) + ' 76V90'"
                stroke="#745644"
                stroke-width="5"
            />
            <path d="M0 99H240" stroke="#405275" stroke-width="7" />
        </g>
    </svg>
</template>
<script setup>
    defineProps({ place: { type: Object, required: true } });
</script>
<style scoped lang="scss">
    .postcard {
        display: block;
        width: 100%;
        border-radius: 9px;
        max-height: 17vh;
        margin-bottom: 12px;
        @media (max-height: 550px) {
            display: none;
        }
        @media (max-width: 760px) and (min-height: 551px),
            (max-width: 990px) and (min-height: 860px) {
            float: left;
            width: 28%;
            margin: 0 8px 3px 0;
        }
    }
</style>
