<template>
    <!-- 河谷工地，桥梁按跨度缩放、吊钩和小车按操作量移动 -->
    <svg class="valley" viewBox="0 0 800 375" :aria-label="task.title">
        <defs>
            <linearGradient id="hill" x2="0" y2="1">
                <stop stop-color="#94d19f" />
                <stop offset="1" stop-color="#418e81" />
            </linearGradient>
            <linearGradient id="bank" x2="0" y2="1">
                <stop stop-color="#ffce82" />
                <stop offset="1" stop-color="#df8544" />
            </linearGradient>
            <linearGradient id="river" x2="0" y2="1">
                <stop stop-color="#77ded8" />
                <stop offset="1" stop-color="#239ebf" />
            </linearGradient>
            <g id="pine">
                <path d="M0 0V-36" stroke="#90653f" stroke-width="9" />
                <path d="M0-91Q42-27 22-23Q0-16-22-23Q-41-26 0-91" fill="#277f68" />
                <path d="M0-91Q-6-31 17-22Q-60-10 0-91" fill="#57ad66" />
            </g>
            <g id="crate" stroke="#995825" stroke-width="4" stroke-linejoin="round">
                <path d="M-36 0V-60H36V0Z" fill="#e8a042" />
                <path d="M-29-53L29-7M-29-7L29-53" stroke="#ffda87" stroke-width="9" />
                <rect
                    x="-37"
                    y="-61"
                    width="74"
                    height="61"
                    rx="5"
                    stroke="#c07833"
                    stroke-width="6"
                    fill="none"
                />
            </g>
            <g id="wheel">
                <circle r="23" fill="#294563" />
                <circle r="13" fill="#d9f3fe" />
                <circle r="7" fill="#6e8297" />
            </g>
            <g id="pulley">
                <circle r="20" fill="#344964" />
                <circle r="16" fill="#ffd76c" />
                <circle r="8" fill="#ae6634" />
            </g>
        </defs>
        <circle cx="115" cy="75" r="50" fill="#fff4bf" />
        <path d="M0 206Q130 60 237 160T488 154T800 129V375H0Z" fill="#9dd3ce" />
        <path d="M0 216Q155 149 291 237Q496 293 624 188T800 182V375H0Z" fill="url(#hill)" />
        <path
            fill="#fff"
            opacity=".86"
            d="M144 81q-10-26 29-26q14-44 56-9q34-7 40 25q0 15-28 15zM587 82q0-22 31-23q14-53 65-12q49-1 42 35z"
        />
        <use href="#pine" transform="translate(760 223) scale(1.28)" />
        <use href="#pine" transform="translate(706 223) scale(.85)" />
        <use href="#pine" transform="translate(37 229) scale(1.17)" />

        <!-- 分跨试车，鼠标或键盘可以直接换梁 -->
        <g v-if="mode === 'bridge'">
            <path d="M0 280Q194 261 407 282T800 270V375H0Z" fill="url(#river)" />
            <path
                d="M189 328h72m150-23h106m46 39h50m-310-43h31"
                stroke="#cefdfa"
                stroke-linecap="round"
                stroke-width="6"
            />
            <path d="M0 224H122L101 375H0ZM678 224H800V375H703Z" fill="url(#bank)" />
            <path d="M0 220H122M678 220H800" stroke="#6b9559" stroke-width="18" />
            <path d="M0 215H122M678 215H800" stroke="#40536b" stroke-width="12" />
            <g
                v-for="(part, i) in sections"
                :key="i"
                :transform="'translate(' + part.x + ' 0)'"
                tabindex="0"
                role="button"
                :aria-label="'换第' + (i + 1) + '跨材料'"
                class="span"
                @click="emit('swap', i)"
                @keydown.enter="emit('swap', i)"
                @keydown.space.prevent="emit('swap', i)"
            >
                <path
                    v-if="i"
                    d="M-10 222H10L17 306H-17Z"
                    fill="#587287"
                    stroke="#455d73"
                    stroke-width="4"
                />
                <rect
                    x="2"
                    y="164"
                    :width="part.width - 4"
                    height="96"
                    rx="12"
                    fill="#fff"
                    fill-opacity=".24"
                    stroke-width="3"
                    stroke-dasharray="6 5"
                    stroke="#fff"
                />
                <rect
                    v-if="part.beam.strength"
                    y="209"
                    :width="part.width"
                    height="28"
                    :fill="part.beam.color"
                    stroke="#433e41"
                    stroke-width="3"
                />
                <path
                    v-if="part.beam.strength === 15"
                    :d="'M0 211L' + part.width / 2 + ' 142L' + part.width + ' 211'"
                    fill="none"
                    stroke="#d35336"
                    stroke-width="9"
                />
                <text :x="part.width / 2" y="194">
                    {{ part.beam.strength ? '第' + (i + 1) + '跨' : '＋' }}
                </text>
                <text :x="part.width / 2" y="258">{{ task.spans[i] }} 格</text>
            </g>
            <g pointer-events="none" :transform="'translate(' + (54 + travel * 690) + ' 192)'">
                <path
                    d="M-47-33h58v-25h24l14 26v32h-96z"
                    fill="#ffbb24"
                    stroke="#9c4a24"
                    stroke-width="4"
                />
                <path d="M18-51h13l10 20h-23z" fill="#d4fbff" />
                <rect
                    x="-49"
                    y="-63"
                    width="57"
                    height="42"
                    rx="6"
                    fill="#e85f38"
                    stroke="#b7482f"
                    stroke-width="3"
                />
                <text x="-20" y="-34" style="fill: white; stroke: none">{{ task.load }}</text>
                <use href="#wheel" transform="translate(-25 0) scale(.74)" />
                <use href="#wheel" transform="translate(28 0) scale(.74)" />
            </g>
        </g>

        <!-- 成组滑轮的自由绳端用箭头表示，米数在刻度上同步显示 -->
        <g v-else-if="mode === 'lift'">
            <path d="M0 335H800V375H0Z" fill="url(#bank)" />
            <path
                d="M223 335V41H584M277 337V40M214 62H600"
                fill="none"
                stroke="#ad6727"
                stroke-width="15"
                stroke-linejoin="round"
            />
            <path
                d="M223 330L277 270L223 211L277 151L223 92L277 39L337 61L392 39L445 61L511 39L567 61"
                stroke="#ffc03a"
                stroke-width="10"
                fill="none"
            />
            <path d="M208 32H600V56H208Z" fill="#ffca53" />
            <path :d="'M600 335V' + targetY + 'H800V335Z'" fill="#9d734e" />
            <path
                :d="'M304 ' + targetY + 'H800'"
                stroke="#fffae0"
                stroke-width="5"
                stroke-dasharray="12 6"
            />
            <g v-for="n in 6" :key="n" :transform="'translate(322 ' + (335 - (n - 1) * 26) + ')'">
                <path d="M0 0h20" stroke="#224b5b" stroke-width="3" />
                <text x="-18" y="6">{{ n - 1 }}</text>
            </g>
            <g stroke="#304656" stroke-width="5" fill="none">
                <path
                    v-if="lines === 1"
                    :d="'M426 ' + (cargoY - 70) + 'V88A20 20 0 0 1 466 88V156'"
                />
                <path v-else :d="cable" />
            </g>
            <use v-for="x in upper" :key="x" href="#pulley" :x="x" y="88" />
            <g :transform="'translate(426 ' + cargoY + ')'">
                <use v-if="lines > 1" href="#pulley" :x="lines === 4 ? -40 : 0" y="-92" />
                <use v-if="lines === 4" href="#pulley" x="40" y="-92" />
                <path d="M0-62V-92" stroke="#46596c" stroke-width="6" />
                <path v-if="lines === 4" d="M-40-92H40" stroke="#46596c" stroke-width="6" />
                <use href="#crate" />
            </g>
            <path
                :transform="'translate(' + freeX + ' 154)'"
                d="M-8 0h16v26h12L0 48-20 26h12Z"
                fill="#f65a2f"
            />
            <text x="695" :y="targetY - 15">{{ task.height }} 米平台</text>
        </g>

        <!-- 斜面长度和高度共用比例尺 -->
        <g v-else>
            <path d="M0 330H800V375H0Z" fill="url(#bank)" />
            <path
                :d="'M' + foot + ' 330H660V' + top + 'Z'"
                fill="#f5b64d"
                stroke="#ac692d"
                stroke-width="5"
            />
            <path :d="'M660 ' + top + 'H800V330H660Z'" fill="#9b6740" />
            <path
                :d="'M' + foot + ' 330L660 ' + top + 'H800'"
                stroke="#37465d"
                stroke-width="10"
                fill="none"
            />
            <g :transform="cratePose">
                <use href="#crate" />
                <path d="M-84-36h21v-11l21 17-21 17v-11h-21Z" fill="#f56336" />
            </g>
            <text x="730" :y="top + 33">高 {{ task.height }} 米</text>
            <text :x="(foot + 660) / 2" y="362">坡长 {{ length }} 米</text>
        </g>
    </svg>
</template>
<script setup>
    import { computed } from 'vue';

    const props = defineProps({
        mode: String,
        task: Object,
        sections: Array,
        travel: Number,
        lines: Number,
        rise: Number,
        length: Number
    });
    const emit = defineEmits(['swap']);
    const cargoY = computed(() => 335 - props.rise * 26);
    const targetY = computed(() => 335 - props.task.height * 26);
    const upper = computed(() => {
        if (props.lines === 1) return [446];
        return props.lines === 4 ? [426, 506] : [466];
    });
    const freeX = computed(() => upper.value.at(-1) + 20);
    const cable = computed(() => {
        const y = cargoY.value - 92;
        const x = props.lines === 4 ? 366 : 406;
        const loop = 'V' + y + 'a20 20 0 0 0 40 0V88a20 20 0 0 1 40 0';
        return 'M' + x + ' 55' + loop.repeat(props.lines / 2) + 'V156';
    });
    const top = computed(() => 330 - props.task.height * 52);
    const foot = computed(() => 660 - Math.sqrt(props.length ** 2 - props.task.height ** 2) * 52);
    // 箱子先沿坡移动，越过坡顶后转平，到达平台中央。
    const cratePose = computed(() => {
        const angle = (-Math.asin(props.task.height / props.length) * 180) / Math.PI;
        const slope = props.length * 52;
        const distance = 38 + props.travel * (slope + 30);
        if (distance < slope)
            return (
                'translate(' +
                foot.value +
                ' 330) rotate(' +
                angle +
                ') translate(' +
                distance +
                ' -7)'
            );
        const offset = distance - slope;
        const tilt = angle * Math.max(0, 1 - offset / 36);
        return 'translate(' + (660 + offset) + ' ' + (top.value - 7) + ') rotate(' + tilt + ')';
    });
</script>
<style scoped lang="scss">
    .valley {
        width: 100%;
        height: 100%;
        min-height: 0;
        display: block;
        text {
            font: 800 22px sans-serif;
            text-anchor: middle;
            fill: #143c49;
            paint-order: stroke;
            stroke: #fffaef;
            stroke-width: 4px;
            stroke-linejoin: round;
        }
        @media (max-width: 900px) {
            text {
                font-size: 25px;
            }
        }
        .span {
            cursor: pointer;
            &:is(:hover, :focus-visible) rect:first-of-type {
                fill-opacity: 0.62;
                stroke: #136d77;
            }
        }
    }
</style>
