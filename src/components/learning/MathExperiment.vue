<template>
    <!-- 两条等长纸条，通分只加分割线，不改变涂色长度 -->
    <section class="experiment">
        <template v-if="kind === 'compare'">
            <svg viewBox="0 0 500 202" role="img" aria-label="上下两条等长分数条">
                <g
                    v-for="([part, whole], row) in strips"
                    :key="row"
                    :transform="'translate(12 ' + (16 + row * 94) + ')'"
                >
                    <rect
                        width="365"
                        height="68"
                        rx="6"
                        fill="#fffbeb"
                        stroke="#385b60"
                        stroke-width="3"
                    />
                    <rect
                        :width="(365 * part) / whole"
                        height="68"
                        rx="5"
                        :fill="row ? '#ffb449' : '#55c4af'"
                    />
                    <path
                        v-for="n in whole - 1"
                        :key="n"
                        :d="'M' + (n * 365) / whole + ' 0v68'"
                        stroke="#35575b"
                        stroke-width="2"
                    />
                    <text x="419" y="26">{{ part }}</text>
                    <path d="M388 34H450" stroke="#35575b" stroke-width="3" />
                    <text x="419" y="62">{{ whole }}</text>
                </g>
            </svg>
            <button :aria-pressed="!!step" @click="demoAction.divide">{{
                step ? '还原纸条' : '切成同样大小的小份'
            }}</button>
        </template>

        <!-- 同时化简等式两侧，保持天平平衡 -->
        <template v-else-if="kind === 'balance'">
            <svg viewBox="0 0 520 230" role="img" aria-label="等式两边的糖果一样多">
                <text x="260" y="35" font-size="33">{{ equation }}</text>
                <g :key="step">
                    <g
                        v-for="n in boxes"
                        :key="n"
                        :transform="'translate(' + (111 + (n - (boxes + 1) / 2) * 52) + ' 99)'"
                    >
                        <rect x="-23" width="46" height="51" rx="8" fill="#248c7f" />
                        <text y="34" style="fill: white">x</text>
                    </g>
                    <text v-if="extra" x="111" y="84">+ {{ extra }}</text>
                    <rect x="336" y="99" width="110" height="51" rx="10" fill="#ffc058" />
                    <text x="391" y="134">{{ extra ? c : boxes * portion }}</text>
                </g>
                <path d="M260 157L225 215H295Z" fill="#e88948" />
                <path d="M9 157H511" stroke="#225d63" stroke-width="10" stroke-linecap="round" />
                <circle cx="260" cy="157" r="10" fill="#215a58" />
            </svg>
            <button @click="demoAction.balance">{{ balanceLabel }}</button>
        </template>

        <!-- 等底等高的圆柱，每一份沙子填充相同的高度 -->
        <template v-else>
            <svg viewBox="0 0 510 230" role="img" aria-label="等底等高的圆锥与圆柱">
                <path d="M24 178L112 29L200 178" stroke="#a96c2d" stroke-width="4" fill="#ffc354" />
                <ellipse
                    cx="112"
                    cy="178"
                    rx="88"
                    ry="25"
                    fill="#ed9a35"
                    stroke="#a96c2d"
                    stroke-width="4"
                />
                <path
                    d="M222 115h52m-18 -17 18 17-18 17"
                    fill="none"
                    stroke="#3b776e"
                    stroke-linecap="round"
                    stroke-width="8"
                />
                <ellipse
                    cx="391"
                    cy="178"
                    rx="88"
                    ry="25"
                    fill="#c4efe8"
                    stroke="#31766f"
                    stroke-width="3"
                />
                <g v-if="step">
                    <path :d="'M303 ' + surface + 'H479V178a88 25 0 0 1 -176 0Z'" fill="#ed9a35" />
                    <ellipse
                        cx="391"
                        :cy="surface"
                        rx="88"
                        ry="25"
                        fill="#ffc354"
                        stroke="#a96c2d"
                        stroke-width="3"
                    />
                </g>
                <path
                    v-for="n in [1, 2]"
                    :key="n"
                    :d="'M303 ' + (178 - (149 * n) / 3) + 'a88 25 0 0 0 176 0'"
                    stroke="#397f78"
                    stroke-width="2"
                    stroke-dasharray="5 4"
                    fill="none"
                />
                <path
                    d="M303 29V178a88 25 0 0 0 176 0V29"
                    stroke="#31766f"
                    stroke-width="4"
                    fill="none"
                />
                <ellipse
                    cx="391"
                    cy="29"
                    rx="88"
                    ry="25"
                    fill="#4db4a91c"
                    stroke="#31766f"
                    stroke-width="4"
                />
                <text x="112" y="228" font-size="23">一满杯</text>
                <text x="391" y="228" font-size="23">已倒 {{ step }} 杯</text>
            </svg>
            <button @click="demoAction.pour">{{
                step === 3 ? '倒满啦，再试一次' : '倒入一杯沙'
            }}</button>
        </template>
    </section>
</template>
<script setup>
    import { ref, computed } from 'vue';

    const props = defineProps({ visual: { type: Array, required: true } });
    // 纸条记录两个分数与公分母，天平记录盒数、散糖数和总数。
    const [kind, a, b, c, d, common] = props.visual;
    const step = ref(0);
    const emit = defineEmits(['read', 'assist']);
    const strips = computed(() => {
        if (!step.value)
            return [
                [a, b],
                [c, d]
            ];
        return [
            [a * (common / b), common],
            [c * (common / d), common]
        ];
    });
    const portion = computed(() => (c - b) / a);
    const extra = computed(() => (step.value ? 0 : b));
    const boxes = computed(() => (step.value === 2 ? 1 : a));
    const equation = computed(() => {
        const x = boxes.value === 1 ? 'x' : boxes.value + 'x';
        if (extra.value) return x + ' + ' + b + ' = ' + c;
        return x + ' = ' + boxes.value * portion.value;
    });
    const balanceLabel = computed(() => {
        if (extra.value) return '两边都减 ' + b;
        if (boxes.value > 1) return '两边都除以 ' + a;
        return '再摆一次';
    });
    const surface = computed(() => 178 - (149 * step.value) / 3);
    const demoAction = {
        divide() {
            step.value = 1 - step.value;
            emit(
                'read',
                step.value
                    ? '每条纸条都分成' + common + '份，涂色部分的长度变了吗？'
                    : '又回到原来的分法。'
            );
        },

        balance() {
            if (extra.value) step.value = 1;
            else if (boxes.value > 1) step.value = 2;
            else step.value = 0;
            if (!extra.value && boxes.value === 1) emit('assist');
            emit(
                'read',
                equation.value.replace('x', '艾克斯').replace('+', '加').replace('=', '等于')
            );
        },

        pour() {
            step.value = (step.value + 1) % 4;
            const messages = [
                '重新开始。',
                '倒入一杯，看看沙子到了哪条线。',
                '两杯了，还差多少？',
                '三杯刚好装满！'
            ];
            emit('read', messages[step.value]);
        }
    };
</script>
<style scoped lang="scss">
    section.experiment {
        width: 96%;
        height: 96%;
        display: grid;
        place-items: center;
        grid-template-rows: minmax(0, 1fr) auto;
        gap: 3cqh;
        svg {
            width: 100%;
            height: 100%;
            max-height: 380px;
            text {
                font-weight: 800;
                &:not([font-size]) {
                    font-size: 26px;
                }
                text-anchor: middle;
                fill: #234a58;
            }
        }
        button {
            padding: 2px 10px;
            font-size: clamp(12px, 5cqh, 20px);
            min-height: clamp(24px, 12cqh, 46px);
        }
        @media (prefers-reduced-motion: no-preference) {
            svg > g {
                animation: appear 0.28s ease-out;
            }
        }
    }
    @keyframes appear {
        from {
            opacity: 0.3;
        }
    }
</style>
