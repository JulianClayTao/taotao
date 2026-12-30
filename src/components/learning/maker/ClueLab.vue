<template>
    <!-- 每次称量先保留原有范围，最后一帧才划去排除项 -->
    <div v-if="kind === 'weigh'" class="orchard">
        <div class="balance">
            <svg viewBox="0 0 460 165" aria-hidden="true">
                <g fill="#7481bb" stroke="#354977" stroke-width="4" stroke-linejoin="round">
                    <path d="M215 144L224 23Q230 11 236 23L245 144" />
                    <rect x="177" y="141" width="106" height="14" rx="6" />
                    <path :d="'M103 ' + (43 + tilt) + 'L357 ' + (43 - tilt)" stroke-width="10" />
                    <circle cx="230" cy="43" r="12" fill="#ffcf63" />
                    <g
                        v-for="(x, i) in [103, 357]"
                        :key="x"
                        :transform="'translate(' + x + ' ' + (43 + (i ? -tilt : tilt)) + ')'"
                    >
                        <path d="M-86 64L0 0L86 64" fill="none" stroke-width="3" />
                        <path d="M-86 64H86L68 86H-68Z" fill="#ffd584" />
                        <rect
                            x="-71"
                            y="32"
                            width="142"
                            height="32"
                            rx="9"
                            fill="#fffcf1"
                            stroke="none"
                        />
                        <text
                            x="0"
                            y="56"
                            font-size="24"
                            stroke="none"
                            fill="#364065"
                            text-anchor="middle"
                        >
                            {{ i ? '右' : '左' }} {{ plates[i].join(' ') || '空' }}
                        </text>
                    </g>
                </g>
            </svg>
        </div>
        <div class="crop" :style="{ '--size': data.size }">
            <button
                v-for="n in data.size"
                :key="n"
                class="spot"
                :class="{ excluded: remaining && !remaining.includes(n - 1) }"
                :data-action="n - 1"
                :disabled="state.won"
                :aria-label="
                    n +
                    '号果子，' +
                    positions[v[n - 1]] +
                    (remaining && !remaining.includes(n - 1) ? '，已排除' : '')
                "
                @click="emit('act', n - 1)"
            >
                <svg viewBox="0 0 74 78" aria-hidden="true">
                    <path
                        d="M37 23Q34 10 30 5"
                        stroke="#603630"
                        stroke-width="6"
                        stroke-linecap="round"
                    />
                    <path d="M36 18Q34 2 57 3Q55 19 36 18" fill="#4f953c" />
                    <path
                        d="M37 23C-11 3 4 82 32 71Q37 69 42 71C69 80 88 5 37 23"
                        stroke="#913d43"
                        stroke-width="3"
                        fill="#fa6657"
                    />
                    <ellipse cx="18" cy="34" rx="4" ry="7" fill="#ffd5af" />
                    <text x="37" y="59" text-anchor="middle" font-size="34" fill="#fff">
                        {{ n }}
                    </text>
                </svg>
                <span :class="{ on: v[n - 1] }">{{ positions[v[n - 1]] }}</span>
            </button>
        </div>
    </div>

    <!-- 对照样本固定，选中的试纸跟随水前沿，试过的笔保留结果 -->
    <div v-else class="rack">
        <component
            :is="i ? 'button' : 'div'"
            v-for="(bands, i) in samples"
            :key="i"
            :aria-label="
                (i ? i + '号笔' : '样本') +
                (bands ? '，色带在第' + bands.split('').join('、') + '格' : '，试色')
            "
            :aria-pressed="i ? v[0] === i - 1 : null"
            :data-action="i ? i - 1 : null"
            class="spot"
            :class="{ active: v[0] === i - 1 && i > 0 }"
            :disabled="state.won"
            @click="i && emit('act', i - 1)"
        >
            <svg viewBox="0 0 90 196" aria-hidden="true">
                <path
                    v-if="i"
                    d="M13 5H77L82 15L77 25H13Z"
                    :fill="['', '#f5be5e', '#70c6bc', '#f8988a'][i]"
                    stroke="#4c4c82"
                    stroke-width="2"
                />
                <rect
                    x="12"
                    y="29"
                    width="66"
                    height="156"
                    rx="4"
                    fill="#fffcf3"
                    stroke="#ab9b99"
                    stroke-width="2"
                />
                <path
                    v-for="n in 6"
                    :key="n"
                    :d="'M14 ' + (190 - 24 * n) + 'h10'"
                    stroke="#6f7796"
                    stroke-width="3"
                />
                <g v-if="bands">
                    <rect
                        x="25"
                        width="51"
                        :y="166 - water[i] * 24"
                        :height="17 + water[i] * 24"
                        fill="#c4ebff"
                    />
                    <path
                        :d="'M25 ' + (166 - water[i] * 24) + 'H76'"
                        stroke="#2680b7"
                        stroke-width="2"
                        stroke-dasharray="5 3"
                    />
                    <g
                        v-for="band in bands"
                        :key="band"
                        :transform="'translate(48 ' + (166 - band * water[i] * 4.8) + ')'"
                    >
                        <rect x="-20" y="-8" width="40" height="16" rx="7" :fill="colors[band]" />
                        <text x="0" y="6" font-size="16" text-anchor="middle" fill="#fff">
                            {{ water[i] === 5 ? band : '' }}
                        </text>
                    </g>
                </g>
                <g v-else>
                    <circle cx="46" cy="165" r="7" fill="#343550" />
                    <text x="45" y="114" fill="#938cab" text-anchor="middle" font-size="36">?</text>
                </g>
                <path d="M4 153L10 193H80L86 153" stroke="#487192" stroke-width="3" fill="none" />
                <path d="M10 174H80L78 191H12Z" fill="#79d2f4" />
            </svg>
            <span>{{ i ? i + ' 号笔' : '样本' }}</span>
        </component>
    </div>
</template>
<script setup>
    import { computed } from 'vue';

    const props = defineProps({
        kind: String,
        data: Object,
        state: Object,
        frame: Object,
        cursor: Number
    });
    const positions = ['盘外', '左', '右'];
    const colors = ['', '#bc3d61', '#995618', '#287563', '#375fb3', '#8653aa'];
    const emit = defineEmits(['act']);
    const v = computed(() => props.state.values);
    const remaining = computed(() => props.frame?.remaining || props.state.last?.remaining);
    const tilt = computed(() => [0, 20, -20][props.frame?.result || 0]);
    const plates = computed(() => {
        const groups = [[], []];
        for (let i = 0; i < props.data.size; i++) {
            const side = v.value[i];
            if (side) groups[side - 1].push(i + 1);
        }
        return groups.map((group) => (group.length > 4 ? [group.length + '颗'] : group));
    });
    const samples = computed(() => [
        props.data.bands[props.data.sample],
        ...props.data.bands.map((b, i) => (v.value[1] & (1 << i) ? b : ''))
    ]);
    const water = computed(() =>
        samples.value.map((_, i) => (i > 0 && i === v.value[0] + 1 ? (props.frame?.water ?? 5) : 5))
    );
</script>
<style scoped lang="scss">
    .orchard,
    .rack {
        height: 96%;
        width: 96%;
        display: grid;
        gap: 3px;
        .spot {
            display: grid;
            grid-template: minmax(0, 1fr) auto/minmax(0, 1fr);
            min-height: 0;
            min-width: 0;
            border-radius: 10px;
            background: #fffefdcc;
            padding: 2px;
            color: #334479;
            box-shadow: none;
            border: 0;
            span {
                display: block;
                font-size: clamp(12px, 3cqw, 17px);
                line-height: 1.35;
            }
        }
    }
    .orchard {
        grid-template-rows: minmax(0, 1.55fr) minmax(0, 1fr);
        .balance {
            min-height: 0;
        }
        .crop {
            display: grid;
            grid-template-columns: repeat(var(--size), minmax(0, 1fr));
            gap: clamp(2px, 1cqw, 9px);
            justify-self: center;
            width: min(100%, calc(var(--size) * max(66px, 29cqh)));
            grid-template-rows: minmax(0, 1fr);
        }
        .spot {
            position: relative;
            &.excluded {
                background: #edf0fa;
                svg {
                    opacity: 0.65;
                }
                &::before {
                    content: '';
                    position: absolute;
                    top: 34%;
                    left: 6%;
                    width: 88%;
                    height: 3px;
                    border-radius: 6px;
                    transform: rotate(-45deg);
                    background: #262c4b;
                    z-index: 1;
                }
            }
            span {
                font-size: clamp(12px, min(3cqw, 8cqh), 17px);
                white-space: nowrap;
            }
            @container (max-height:175px) and (min-width:465px) {
                grid-template: minmax(0, 1fr) / minmax(0, 1fr) auto;
                align-items: center;
                span {
                    writing-mode: vertical-rl;
                    letter-spacing: 1px;
                }
            }
            span.on {
                background: #41558d;
                color: white;
                border-radius: 5px;
            }
        }
    }
    .rack {
        width: min(96%, 210cqh);
        grid-template: minmax(0, 1fr) / repeat(4, minmax(0, 1fr));
        gap: 2cqw;
        .spot {
            padding: 4px;
            border: 2px solid transparent;
            &:first-child {
                background: #fff2c9;
                text-align: center;
            }
            &.active {
                border-color: #5650a5;
                background: white;
                color: #352e71;
                span {
                    background: #484488;
                    color: white;
                    border-radius: 6px;
                }
            }
        }
    }
</style>
