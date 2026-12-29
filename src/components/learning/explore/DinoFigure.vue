<template>
    <!-- 体型共用关节坐标，复原层与骨架、拼图热区保持对齐 -->
    <svg
        class="dinosaur"
        viewBox="0 0 520 300"
        :aria-label="animal.name + '示意图'"
        stroke-linejoin="round"
        stroke-linecap="round"
    >
        <defs>
            <linearGradient :id="uid" x2=".25" y2="1">
                <stop stop-color="#fff" stop-opacity=".42" />
                <stop offset=".48" stop-color="white" stop-opacity="0" />
                <stop offset="1" stop-color="#082e31" stop-opacity=".35" />
            </linearGradient>
        </defs>
        <ellipse cx="261" cy="274" rx="184" ry="12" fill="#133c37" opacity=".18" />
        <g v-if="!skeleton" :fill="color" stroke="#263b42" stroke-width="4">
            <!-- 远侧的腿和背部装饰 -->
            <g fill="#417279">
                <path d="M193 165L224 210L195 252L222 259L220 270H161L171 229L159 162Z" />
                <path v-if="quad" d="M285 145L330 199L306 249Q337 247 334 268H275L277 195Z" />
            </g>
            <path
                v-if="shape === 'plate'"
                v-for="i in 8"
                :key="i"
                :transform="
                    'translate(' +
                    (55 + i * 32) +
                    ' ' +
                    (117 + Math.abs(i - 5) * 10) +
                    ') rotate(' +
                    (i * 11 - 55) +
                    ') scale(' +
                    (1 - Math.abs(i - 5) * 0.12) +
                    ')'
                "
                d="M-22 14L-26-22L-7-56L16-39L22-16L16 15Z"
                fill="#ff9851"
            />
            <path v-if="shape === 'sail'" d="M106 154Q192-55 315 126L257 145Z" fill="#ffa149" />
            <path v-if="shape === 'club'" d="M44 139Q-2 120 11 162Q3 191 57 175Z" fill="#f2ae53" />
            <path v-if="shape === 'plate'" d="M25 139L13 97L47 142L40 107L66 153Z" fill="#fff1c9" />
            <!-- 尾、躯干、脖颈和近侧肢体 -->
            <path :d="body" />
            <path :d="body" :fill="'url(#' + uid + ')'" stroke="none" />
            <path
                d="M148 164Q229 206 299 159L316 181Q260 235 168 186"
                fill="#fff1ad"
                stroke="none"
            />
            <path
                v-if="shape === 'club'"
                d="M130 121L133 92L154 110L171 78L188 100L213 71L231 98L256 74L271 102L296 86L306 114L317 123L263 145L220 122L164 149Z"
                fill="#f6c676"
            />
            <g v-else fill="#21483c" opacity=".32" stroke="none">
                <ellipse
                    v-for="i in 6"
                    :key="i"
                    :cx="127 + i * 25"
                    :cy="102 + Math.abs(i - 4) * 5"
                    rx="9"
                    ry="16"
                />
            </g>
            <path
                d="M210 131Q168 128 184 195L217 237L213 266Q216 278 277 273Q282 253 248 252L254 210Q275 159 244 145"
            />
            <path d="M217 266Q230 247 246 252L254 210" stroke="none" fill="#11374e" opacity=".16" />
            <path v-if="shape === 'bull'" d="M302 139L311 164L326 159L320 172Q289 184 291 142" />
            <path v-else-if="!quad" d="M303 137L316 178L350 174L357 192L340 193Q292 216 283 161" />
            <path v-else d="M280 156L309 220L310 273H376Q379 255 353 250L355 203L333 153" />
            <!-- 侧面保留可计数的指爪，和鉴定线索对应 -->
            <g v-if="shape === 'claw'" fill="#fff5cc" stroke-width="3">
                <path
                    v-for="n in 3"
                    :key="n"
                    :transform="'translate(' + n * 12 + ' ' + n * -1 + ')'"
                    d="M315 182L324 170Q352 184 347 231Q338 196 315 182Z"
                />
            </g>
            <g v-if="shape === 'rex' || shape === 'hunter'" fill="#fff6d1" stroke-width="3">
                <path d="M342 175L366 165Q381 161 383 175L369 173L348 185Z" />
                <path d="M347 184L374 185Q390 187 384 202L372 194L347 194Z" />
                <path v-if="shape === 'hunter'" d="M346 194L369 201L375 217L341 201Z" />
            </g>
            <path v-if="animal.name === '华阳龙'" d="M299 135L361 109L322 154Z" fill="#fff1c3" />
            <path
                v-if="shape === 'raptor'"
                d="M291 152L337 180L316 199L314 192L303 201L302 192L294 195Z"
                fill="#ffc753"
            />
            <path
                v-if="shape === 'thumb' || shape === 'neck'"
                d="M331 177L354 146L346 179Z"
                fill="#ffedbb"
            />
            <path
                v-if="shape === 'raptor'"
                d="M254 263Q267 216 282 241Q266 240 273 261Z"
                fill="#fbe6a6"
            />
            <path d="M233 273L241 261L248 273L258 261L266 273" fill="#fff1d1" stroke-width="2" />
            <!-- 各类别可辨认的头冠、牙齿、鼻角 -->
            <g :transform="headPose">
                <path
                    v-if="['horn', 'beak', 'spikes'].includes(shape)"
                    d="M-12 24Q-103 53-84 7Q-116-39-78-46Q-81-88-42-75Q-10-92 1-59L22-32Z"
                    fill="#dc8a42"
                />
                <path
                    v-if="shape === 'spikes'"
                    d="M-78 25L-124 8L-86 2L-134-40L-77-32L-101-102L-51-70L-47-118L-20-72"
                    fill="#fff5c6"
                />
                <path
                    v-if="shape === 'crest'"
                    d="M-40-21Q-147-79-144-93Q-106-93 1-45"
                    fill="#e79844"
                />
                <path
                    v-if="['helmet', 'dome', 'double'].includes(shape)"
                    d="M-50-23Q-25-124 26-33Z"
                    fill="#ffd06e"
                />
                <path v-if="shape === 'double'" d="M-21-38Q6-114 41-28Z" fill="#fa924c" />
                <path d="M-56 16Q-68-42-10-49Q25-55 44-22Q103-20 86 19Q84 52 19 46Q-41 46-56 16Z" />
                <path
                    d="M-56 16Q-68-42-10-49Q25-55 44-22Q103-20 86 19Q84 52 19 46Q-41 46-56 16Z"
                    :fill="'url(#' + uid + ')'"
                    stroke="none"
                />
                <path d="M13 15Q46 27 86 15Q84 52 19 46L-20 33" fill="#ffe9a7" stroke="none" />
                <path
                    v-if="['horn', 'bull'].includes(shape)"
                    d="M-36-39L-3-87L-10-43M0-37L43-83L23-34"
                    fill="#fff5cc"
                />
                <path
                    v-if="['horn', 'spikes', 'nose'].includes(shape)"
                    d="M37-20L76-64L60-18"
                    fill="#fff4db"
                />
                <path v-if="shape === 'helmet'" d="M-51-28Q-27-93 19-59L29-35Z" fill="#fabc55" />
                <path v-if="shape === 'hunter'" d="M-38-30Q-25-73 5-38" fill="#ffc15d" />
                <path
                    v-if="shape === 'beak' || animal.name === '似鸵龙' || shape === 'thumb'"
                    d="M46-21Q98-28 95 24L51 15Z"
                    fill="#fac161"
                />
                <path d="M8 13Q44 30 84 14" fill="none" />
                <path
                    v-if="
                        !quad &&
                        animal.name !== '似鸵龙' &&
                        !['dome', 'claw', 'thumb', 'neck', 'crest', 'helmet'].includes(shape)
                    "
                    d="M24 20L32 32L39 22L47 34L56 21L62 31L70 18Z"
                    fill="white"
                    stroke-width="2"
                />
                <ellipse cx="-11" cy="-9" rx="16" ry="21" fill="white" />
                <ellipse cx="-6" cy="-8" rx="10" ry="15" fill="#243e42" />
                <circle cx="-3" cy="-14" r="5" fill="white" stroke="none" />
                <circle cx="63" cy="-3" r="4" fill="#334a44" stroke="none" />
                <ellipse cx="-33" cy="12" rx="13" ry="7" fill="#ff9271" stroke="none" />
            </g>
        </g>

        <!-- 六组骨头。虚线部分待拼装，空白处也能通过按钮定位 -->
        <g v-else stroke="#ffefce" stroke-width="12" fill="none">
            <g
                v-for="(part, i) in joints"
                :key="i"
                :opacity="missing.includes(i) ? 0.27 : 1"
                :stroke-dasharray="missing.includes(i) ? '8 10' : undefined"
            >
                <g v-if="i === 0" :transform="headPose" fill="#ffefce" stroke-width="6">
                    <path d="M-53 5Q-63-55-1-45L77-17L85 5L-10 12L73 30L9 40Z" />
                    <circle cx="-14" cy="-15" r="16" fill="#614132" stroke-width="2" />
                    <path
                        v-if="shape === 'horn' || shape === 'bull'"
                        d="M-19-38L19-91L2-33L17-36L61-82L34-26Z"
                    />
                    <path v-if="shape === 'crest'" d="M-26-34L-122-87L-5-42" />
                    <path
                        v-if="shape === 'spikes' || shape === 'nose' || shape === 'horn'"
                        d="M32-25L66-67L55-19Z"
                    />
                    <path v-if="shape === 'double'" d="M-56-26Q-52-94 0-41M-22-25Q-2-99 42-25" />
                    <path v-if="shape === 'dome' || shape === 'helmet'" d="M-50-18Q-13-101 27-28" />
                </g>
                <g v-if="i === 1">
                    <path
                        :d="'M144 144Q225 80 299 126L' + (headX - 20) + ' ' + headY"
                        stroke-dasharray="7 6"
                        stroke-width="20"
                    />
                    <path v-if="shape === 'sail'" d="M177 125L208 39L225 109L250 53L266 119" />
                    <path
                        v-if="shape === 'plate'"
                        d="M165 118L151 76L184 106L205 54L228 103L259 67L279 115"
                    />
                </g>
                <path
                    v-if="i === 2"
                    v-for="n in 5"
                    :key="n"
                    :d="'M' + (189 + n * 20) + ' 115q23 52 -8 72'"
                    stroke-width="8"
                />
                <g v-if="i === 3">
                    <path d="M149 140Q78 176 18 127" stroke-width="17" stroke-dasharray="7 6" />
                    <circle v-if="shape === 'club'" cx="28" cy="140" r="17" />
                </g>
                <path
                    v-if="i === 4"
                    d="M169 140L203 196L183 260H213M187 141L234 201L231 264H260"
                    stroke-width="16"
                />
                <path
                    v-if="i === 5 && shape === 'claw'"
                    d="M336 181Q351 187 356 217M346 180Q361 186 366 216M356 179Q371 185 376 215"
                    stroke-width="5"
                />
                <path
                    v-if="i === 5"
                    :d="
                        quad
                            ? 'M296 136L325 209L332 265H358M289 142L291 262H315'
                            : 'M296 137L312 188L354 181'
                    "
                />
            </g>
        </g>
    </svg>
</template>

<script setup>
    import { useId, computed } from 'vue';

    const props = defineProps({
        animal: Object,
        skeleton: Boolean,
        missing: { type: Array, default: () => [] }
    });
    const colors = ['#72bd6c', '#f58b56', '#53b5a6', '#7798d6', '#bc86cf', '#b8c355'];
    const uid = useId();
    const shape = computed(() => props.animal.shape);
    const tall = computed(() => ['long', 'neck', 'high', 'heavy'].includes(shape.value));
    const quad = computed(() =>
        ['horn', 'plate', 'club', 'long', 'high', 'heavy', 'spikes', 'beak'].includes(shape.value)
    );
    const color = computed(() => colors[props.animal.id % colors.length]);
    const headX = computed(() => (tall.value ? 431 : 405));
    const headY = computed(() => {
        if (tall.value) return 46;
        return quad.value ? 133 : 91;
    });
    const headPose = computed(() => {
        let scale = 0.98;
        if (tall.value) scale = 0.56;
        else if (quad.value) scale = 0.8;
        else if (['raptor', 'slim', 'dome'].includes(shape.value)) scale = 0.74;
        const width = shape.value === 'sail' ? 1.18 : scale;
        return (
            'translate(' + headX.value + ' ' + headY.value + ') scale(' + width + ' ' + scale + ')'
        );
    });
    const body = computed(() => {
        if (shape.value === 'high')
            return 'M16 126Q74 150 142 117Q204 73 302 84Q368 16 428 26L426 61Q361 94 345 162Q277 221 193 196Q68 185 16 126Z';
        if (shape.value === 'heavy')
            return 'M16 126Q74 150 142 117Q222 59 302 95Q374 6 428 26L426 61Q391 93 345 162Q277 232 193 201Q68 185 16 126Z';
        const neck = tall.value
            ? 'Q370 24 428 26L426 61Q361 94 345 162'
            : 'Q368 ' +
              (headY.value - 50) +
              ' 416 ' +
              headY.value +
              'L360 ' +
              (headY.value + 39) +
              'L327 176';
        return 'M16 126Q74 150 142 117Q211 76 292 108' + neck + 'Q277 221 193 196Q68 185 16 126Z';
    });
    const joints = computed(() => [
        [headX.value, headY.value],
        [257, 91],
        [244, 164],
        [91, 145],
        [201, 227],
        [338, quad.value ? 229 : 185]
    ]);
    defineExpose({ joints });
</script>
