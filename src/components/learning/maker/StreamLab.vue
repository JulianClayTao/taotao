<template>
    <!-- 以落点的地面为共同零线，按飞行时间画抛物线 -->
    <svg
        v-if="kind === 'jet'"
        class="fountain"
        viewBox="0 0 500 284"
        role="img"
        :aria-label="'水位' + v[0] + '格，孔高' + v[1] + '格'"
    >
        <g fill="#fff" opacity=".72">
            <path d="M195 60Q184 38 212 38Q231 4 250 36Q286 34 282 60Z" />
            <path d="M338 103Q334 85 351 81Q368 51 390 82Q416 81 419 103Z" />
        </g>
        <path d="M0 234Q120 188 210 226T500 192V253H0Z" fill="#92cd99" />
        <path d="M10 250H490" stroke="#417c71" stroke-width="5" />
        <rect x="46" y="21" width="113" height="229" rx="9" fill="#faf9de" fill-opacity=".8" />
        <rect x="46" :y="250 - v[0] * 21" width="111" :height="v[0] * 21" rx="4" fill="#58c9eb" />
        <path d="M45 19V248H159V19" fill="none" stroke="#255276" stroke-width="7" />
        <g v-for="i in 10" :key="i" :transform="'translate(0 ' + (250 - 21 * i) + ')'">
            <path d="M46 0H62" stroke="#25476b" stroke-width="3" />
            <text x="28" y="6">{{ i }}</text>
        </g>
        <g v-for="i in 10" :key="'tick' + i">
            <path :d="'M' + (159 + 30 * i) + ' 247v11'" stroke="#3c6e7d" stroke-width="2" />
            <text v-if="i % 2 === 0" :x="159 + i * 30" y="275">{{ i }}</text>
        </g>
        <g :transform="'translate(159 ' + y + ')'">
            <rect
                x="-28"
                y="-9"
                width="31"
                height="18"
                rx="4"
                fill="#ffc75e"
                stroke="#865736"
                stroke-width="3"
            />
            <circle r="6" fill="#204465" />
            <text x="-58" y="6">孔 {{ v[1] }}</text>
        </g>
        <g :transform="'translate(' + target + ' 248)'">
            <path d="M-21 -20H21L16 3H-16Z" fill="#ffbe45" stroke="#935030" stroke-width="3" />
            <path d="M-19 -16Q0 -48 19 -16" stroke="#935030" fill="none" stroke-width="3" />
            <path d="M-5 -11Q1 -3 7 -11" fill="none" stroke="#935030" stroke-width="2" />
        </g>
        <g v-if="frame">
            <path
                v-for="(stroke, i) in ['#1687d4', '#d3f9ff']"
                :key="stroke"
                :d="curve"
                :stroke="stroke"
                :stroke-width="i ? 3 : 10"
                fill="none"
                stroke-linecap="round"
            />
            <circle :cx="x" :cy="end" r="6" fill="#359bd8" />
            <path
                v-if="frame.time === 1"
                :d="'M' + x + ' 247l-14 -18m14 18l16 -14'"
                stroke="#1598cc"
                stroke-width="5"
                stroke-linecap="round"
            />
        </g>
        <rect x="288" y="12" width="194" height="35" rx="15" fill="#ffffffe0" />
        <text x="385" y="36">水位 {{ v[0] }} · 孔高 {{ v[1] }}</text>
    </svg>

    <!-- 开关总在相邻杯的边界。宽杯和窄杯的截面比例也反映在图上 -->
    <div v-else class="vessels">
        <div class="row">
            <div v-for="(width, i) in data.widths" :key="i" class="jar" :style="{ flex: width }">
                <div class="liquid" :style="{ height: levels[i] * 12.5 + '%' }"></div>
                <div class="ruler"></div>
                <span>{{ Number(levels[i].toFixed(1)) }}</span>
                <b :style="{ bottom: data.target[i] * 12.5 + '%' }">{{ data.target[i] }}</b>
                <small>{{ width === 2 ? '宽' : '窄' }}</small>
                <button
                    v-if="i < v.length"
                    class="spot"
                    :aria-label="'第' + (i + 1) + '道阀门'"
                    :aria-pressed="!!v[i]"
                    :disabled="state.won"
                    :data-action="i"
                    @click="emit('act', i)"
                    >{{ v[i] ? '开' : '关' }}</button
                >
            </div>
        </div>
    </div>
</template>
<script setup>
    import { computed } from 'vue';

    import { jetDistance } from '@/utils/learning/maker/hydraulics';

    const props = defineProps({
        kind: String,
        data: Object,
        state: Object,
        frame: Object,
        cursor: Number
    });
    const target =
        props.kind === 'jet' ? 159 + 30 * jetDistance(props.data.water, props.data.h) : 0;
    const emit = defineEmits(['act']);
    const v = computed(() => props.state.values);
    const levels = computed(() => props.frame?.levels || props.data.fill);
    const y = computed(() => 250 - 21 * v.value[1]);
    const x = computed(() => 159 + 30 * jetDistance(...v.value) * (props.frame?.time || 0));
    const end = computed(() => y.value + (250 - y.value) * (props.frame?.time || 0) ** 2);
    const curve = computed(
        () =>
            'M159 ' +
            y.value +
            'Q' +
            (159 + x.value) / 2 +
            ' ' +
            y.value +
            ' ' +
            x.value +
            ' ' +
            end.value
    );
</script>
<style scoped lang="scss">
    .fountain text {
        fill: #15445d;
        text-anchor: middle;
        font-size: 19px;
    }
    .vessels {
        height: 100%;
        width: 96%;
        display: flex;
        align-items: center;
        .row {
            display: flex;
            width: 100%;
            height: calc(100% - 5em);
            min-height: 48%;
            gap: clamp(10px, 4cqw, 35px);
            justify-content: center;
        }
        .jar {
            position: relative;
            min-width: 0;
            max-width: 42cqw;
            background: #ffffffa6;
            border: 3px solid #356583;
            border-top: none;
            border-radius: 0 0 13px 13px;
            .liquid,
            .ruler {
                position: absolute;
                inset: auto 0 0;
                border-radius: 0 0 10px 10px;
                background: #66c9eb;
            }
            @media (prefers-reduced-motion: no-preference) {
                .liquid {
                    transition: height 0.55s;
                }
            }
            .ruler {
                height: 100%;
                background: repeating-linear-gradient(
                    0deg,
                    transparent 0 calc(12.5% - 1px),
                    #39789866 calc(12.5% - 1px) 12.5%
                );
            }
            span,
            small {
                position: absolute;
                left: 50%;
                transform: translateX(-50%);
            }
            span {
                bottom: 102%;
                font-size: 1.15em;
            }
            small {
                top: 105%;
            }
            b {
                position: absolute;
                left: 0;
                width: 100%;
                border-bottom: 3px dashed #bf462e;
                color: #a33922;
                text-align: center;
                text-shadow: 0 0 3px white;
            }
            &:not(:last-child)::after {
                content: '';
                position: absolute;
                bottom: 5%;
                left: 100%;
                width: calc(4cqw + 6px);
                height: 10%;
                background: #7eb8c7;
            }
            .spot {
                position: absolute;
                z-index: 2;
                left: calc(100% + 2cqw + 3px);
                bottom: 10%;
                transform: translate(-50%, 50%);
                border: 2px solid white;
                border-radius: 50%;
                padding: 0;
                width: clamp(30px, 9cqw, 50px);
                aspect-ratio: 1;
                background: #ab432f;
                color: white;
                box-shadow: 0 2px 0 #18436344;
                &[aria-pressed='true'] {
                    background: #12816a;
                    color: white;
                }
            }
        }
    }
</style>
