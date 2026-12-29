<template>
    <!-- 吸水与漂浮，用同一水面作参照 -->
    <g v-if="kind === 'wick'">
        <path d="M24 234H476" stroke="#b0d6bf" stroke-width="26" />
        <path d="M111 149H389L366 242H134Z" fill="#87ddeb" stroke="#217e99" stroke-width="5" />
        <g v-for="(x, i) in [188, 305]" :key="i" :transform="'translate(' + x + ' 0)'">
            <rect
                x="-44"
                y="25"
                width="88"
                height="188"
                rx="5"
                :fill="i ? '#d6e7ee' : '#fffef8'"
                :stroke="mode === i ? '#de832d' : '#839d9e'"
                stroke-width="4"
            />
            <rect
                x="-42"
                :y="153 - (i ? 0 : p * 104)"
                width="84"
                :height="58 + (i ? 0 : p * 104)"
                fill="#54bfd6"
            />
            <text
                :x="i ? 62 : -62"
                y="95"
                :text-anchor="i ? 'start' : 'end'"
                fill="#205a66"
                font-size="23"
                font-weight="700"
                >{{ i ? '塑料片' : '纸巾' }}</text
            >
            <path v-if="i" d="M-28 95L22 43M-6 90L24 58" stroke="white" stroke-width="6" />
            <g v-else>
                <path
                    v-for="j in 9"
                    :key="j"
                    :d="'M-29 ' + (j * 17 + 18) + 'h58'"
                    stroke="#246883"
                    stroke-width="2"
                    opacity=".3"
                />
                <path
                    :transform="'translate(0 ' + (153 - p * 104) + ')'"
                    d="M-12-16L0-30L12-16M0-30V4"
                    stroke="#ec7344"
                    stroke-width="6"
                    fill="none"
                />
            </g>
        </g>
        <path
            d="M112 151Q160 166 217 153T326 155T387 151L365 242H134Z"
            fill="#44bddb"
            opacity=".56"
        />
        <path
            d="M124 167Q172 180 210 169T307 167T375 171"
            fill="none"
            stroke="#edffff"
            stroke-width="4"
        />
    </g>
    <g v-else-if="kind === 'float'">
        <path d="M0 167Q80 147 160 167T320 167T500 167V280H0Z" fill="#43c2d4" />
        <g :transform="'translate(0 ' + p * (mode ? 39 : 5) + ')'">
            <path
                d="M99 101H401L375 183Q250 212 125 183Z"
                fill="#ff9856"
                stroke="#963f32"
                stroke-width="5"
            />
            <rect
                x="93"
                y="95"
                width="314"
                height="18"
                rx="8"
                fill="#ffd578"
                stroke="#9d5631"
                stroke-width="4"
            />
            <path d="M147 128h30m-28 15h18m-13 15h23m-20 14h14" stroke="#fff9cb" stroke-width="6" />
            <path d="M240 143q10 12 20 0" fill="none" stroke="#622f29" stroke-width="4" />
            <circle v-for="x in [220, 280]" :key="x" :cx="x" cy="137" r="5" fill="#622f29" />
            <g v-if="mode"
                ><rect
                    v-for="i in 3"
                    :key="i"
                    :x="94 + i * 64"
                    :y="39 - (1 - p) * 55"
                    width="56"
                    height="56"
                    rx="8"
                    :opacity="p"
                    fill="#548f94"
                    stroke="#26616a"
                    stroke-width="4"
            /></g>
        </g>
        <path
            d="M0 174Q65 159 125 171T247 170T365 169T500 167V280H0"
            fill="#1e9dca"
            opacity=".62"
        />
        <path d="M66 198h54m257 19h45m-225 25h85" stroke="#aaffff" stroke-width="6" />
    </g>

    <!-- 手电、振动纸条和溶解颗粒 -->
    <g v-else-if="kind === 'shadow'">
        <rect x="0" width="500" height="280" rx="18" fill="#284561" />
        <rect x="437" y="10" width="19" height="260" rx="6" fill="#fff3ca" />
        <path :d="'M' + light + ' 140L437 13V267Z'" fill="#ffe697" opacity=".88" />
        <path
            :d="'M302 107L437 ' + (140 - shadow) + 'V' + (140 + shadow) + 'L302 173Z'"
            fill="#1a2d51"
            opacity=".79"
        />
        <path d="M303 108h22l-3 64h-16Z" fill="#ef7f53" stroke="#97483e" stroke-width="4" />
        <path
            :d="'M443 ' + (140 - shadow) + 'V' + (140 + shadow)"
            stroke="#493f67"
            stroke-width="15"
        />
        <g :transform="'translate(' + light + ' 140)'">
            <rect x="-88" y="-17" width="79" height="34" rx="10" fill="#44aca7" />
            <path d="M-32-14L-8-32H7V32H-8L-32 14Z" fill="#f8914d" /><rect
                x="3"
                y="-32"
                width="12"
                height="64"
                rx="5"
                fill="#fff5c4"
            />
            <path d="M-70-15h18" stroke="#ffca54" stroke-width="8" />
        </g>
    </g>
    <g v-else-if="kind === 'sound'">
        <rect x="38" y="141" width="188" height="38" rx="9" fill="#ec9f60" />
        <path d="M65 180V250M199 180V250" stroke="#ab6747" stroke-width="25" />
        <path d="M225 133H465" stroke="#7eaaac" stroke-dasharray="8 8" stroke-width="3" />
        <path
            :d="'M63 132H219Q330 132 409 ' + (132 + wave)"
            stroke="#196179"
            stroke-width="20"
            fill="none"
        />
        <path
            :d="'M63 129H219Q330 129 409 ' + (129 + wave)"
            stroke="#49bbbb"
            stroke-width="12"
            fill="none"
        />
        <rect
            x="118"
            y="74"
            width="95"
            height="50"
            rx="8"
            fill="#ffbf52"
            stroke="#cd722d"
            stroke-width="4"
        />
        <g
            v-for="i in 3"
            :key="i"
            :transform="'translate(' + (415 + i * 15) + ' ' + (132 + wave) + ')'"
            :opacity="1 - p * 0.8"
        >
            <path
                :d="'M0 ' + -13 * i + 'q' + 12 * i + ' ' + 13 * i + ' 0 ' + 26 * i"
                fill="none"
                stroke="#f28c3e"
                stroke-width="5"
            />
        </g>
    </g>
    <g v-else>
        <path d="M133 55L153 247H347L367 55" fill="#fafdf6" stroke="#358788" stroke-width="6" />
        <path d="M143 103Q225 121 357 100L342 242H158Z" fill="#81dae0" />
        <path
            v-for="j in 5"
            :key="j"
            :d="'M165 ' + (72 + 30 * j) + 'h17'"
            stroke="#258b97"
            stroke-width="4"
        />
        <g :transform="'translate(' + (mode ? Math.sin(p * 22) * 44 : 0) + ' 0)'">
            <path d="M249 187L285 25" stroke="#667694" stroke-width="16" /><ellipse
                cx="247"
                cy="191"
                rx="22"
                ry="30"
                fill="#97acbf"
                stroke="#667694"
                stroke-width="4"
            />
        </g>
        <circle
            v-for="n in 42"
            :key="n"
            :cx="194 + (n % 9) * 14 + Math.sin(n * 4) * dispersion * 21"
            :cy="231 - Math.floor(n / 9) * 5 - dispersion * ((n * 37) % 89)"
            :r="5 - 3 * dispersion"
            fill="#fffdf3"
            :opacity="1 - dispersion * 0.68"
        />
    </g>
</template>

<script setup>
    import { computed } from 'vue';

    const props = defineProps({ kind: String, mode: Number, p: Number });

    const light = computed(() => 100 + props.p * (props.mode ? 42 : 142));
    const shadow = computed(() => (33 * (437 - light.value)) / (302 - light.value));
    const wave = computed(() => Math.cos(props.p * 24) * (1 - props.p) * (props.mode ? 82 : 35));
    const dispersion = computed(() => props.p * (props.mode ? 1 : 0.32));
</script>
