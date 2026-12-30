<template>
    <!-- 给出原图和转向提示，不直接显示答案路径 -->
    <div v-if="kind === 'stars'" class="charts">
        <div class="sample" v-if="hidden"
            ><b>？</b><span>共 {{ state.puzzle.length }} 颗</span></div
        >
        <div class="sample" v-else-if="!state.free || state.puzzle">
            <b>样本</b>
            <svg
                viewBox="0 0 400 400"
                role="img"
                :aria-label="
                    '星点顺序，行列从一开始，' +
                    data.path
                        .map((n) => Math.floor(n / 4) + 1 + '行' + ((n % 4) + 1) + '列')
                        .join('，')
                "
            >
                <circle
                    v-for="i in 16"
                    :key="i"
                    :cx="chartAction.point(i - 1).x"
                    :cy="chartAction.point(i - 1).y"
                    r="10"
                    fill="#818fc8"
                />
                <polyline
                    :points="chartAction.line(data.path)"
                    fill="none"
                    stroke="#ffc456"
                    stroke-width="10"
                />
                <g v-for="(cell, i) in data.path" :key="cell">
                    <circle
                        :cx="chartAction.point(cell).x"
                        :cy="chartAction.point(cell).y"
                        r="35"
                        :fill="i ? '#fbf6fb' : '#ffd364'"
                    />
                    <text
                        :x="chartAction.point(cell).x"
                        :y="chartAction.point(cell).y + 17"
                        font-size="50"
                        fill="#283563"
                        text-anchor="middle"
                    >
                        {{ i + 1 }}
                    </text>
                </g>
            </svg>
            <span>{{ ['直接照画', '右转 90°', '转 180°', '左转 90°'][data.turn] }}</span>
        </div>
        <div class="board">
            <svg viewBox="0 0 400 400" aria-hidden="true">
                <polyline
                    :points="chartAction.line(traced)"
                    fill="none"
                    stroke="#ffe997"
                    stroke-width="9"
                    stroke-linejoin="round"
                    stroke-linecap="round"
                />
            </svg>
            <button
                v-for="n in 16"
                :key="n"
                class="spot"
                :data-action="n - 1"
                :aria-pressed="state.values.includes(n - 1)"
                :aria-label="Math.ceil(n / 4) + '行' + (((n - 1) % 4) + 1) + '列'"
                :class="{ first: !state.free && n - 1 === origin, active: traced.includes(n - 1) }"
                :disabled="state.won || state.peek"
                @click="emit('act', n - 1)"
            >
                <span>{{ traced.includes(n - 1) ? traced.indexOf(n - 1) + 1 : '✦' }}</span>
            </button>
        </div>
    </div>

    <!-- 以逐格读信代替频闪，当前格同时用下划线和文字标出 -->
    <div v-else class="beacons">
        <div class="lamp">
            <svg viewBox="0 0 460 130" aria-hidden="true">
                <path d="M0 97Q42 74 100 97T207 97T327 97T460 97V130H0Z" fill="#3278ac" />
                <path
                    d="M0 121Q60 93 114 119T239 117T340 113T460 119"
                    stroke="#8bdeec"
                    stroke-width="4"
                    fill="none"
                />
                <path d="M14 105L45 75H116L140 105Z" fill="#413561" />
                <ExpeditionIcon kind="beacon" x="5" y="0" width="142" height="98" />
                <g :transform="'translate(' + (335 - (frame ? cursor : 0) * 20) + ' 26)'">
                    <ExpeditionIcon kind="drift" width="110" height="90" />
                </g>
            </svg>
        </div>
        <b v-if="hidden">灯号已盖住</b>
        <b v-else-if="state.free && !state.puzzle">我的灯号</b>
        <b v-else
            >{{ data.reverse ? '从右往左读样本' : '样本'
            }}{{ data.repeat ? ' · 重复 ' + data.repeat + ' 遍' : '' }}</b
        >
        <div class="sample" v-if="state.free && !state.puzzle"></div>
        <div class="sample" v-else-if="hidden"
            ><i v-for="n in state.puzzle.length" :key="n">？</i></div
        >
        <div class="sample" v-else>
            <i v-for="(v, i) in data.signal" :key="i" :class="{ light: v === '1' }">{{
                v === '1' ? '亮' : '暗'
            }}</i>
        </div>
        <div class="bits">
            <button
                v-for="(v, i) in state.values"
                :key="i"
                class="spot"
                :data-action="i"
                :aria-label="'第' + (i + 1) + '拍' + (v ? '亮' : '暗')"
                :aria-pressed="!!v"
                :class="{ light: v, live: frame && cursor === i }"
                :disabled="state.won || state.peek"
                @click="emit('act', i)"
                >{{ v ? '亮' : '暗' }}</button
            >
        </div>
    </div>
</template>

<script setup>
    import { computed } from 'vue';

    import ExpeditionIcon from './ExpeditionIcon.vue';

    import { rotateStar } from '@/utils/learning/maker/mission';

    const props = defineProps({
        kind: String,
        data: Object,
        state: Object,
        frame: Object,
        cursor: Number
    });
    const emit = defineEmits(['act']);
    const data = computed(() => {
        if (!props.state.puzzle) return props.data;
        return { path: props.state.puzzle, turn: 0, signal: props.state.puzzle.join('') };
    });
    const hidden = computed(() => props.state.puzzle && !props.state.peek);
    const origin = computed(() => rotateStar(data.value.path[0], data.value.turn));
    const traced = computed(() =>
        props.frame ? props.state.values.slice(0, props.cursor + 1) : props.state.values
    );

    const chartAction = {
        point(id) {
            return { x: 50 + (id % 4) * 100, y: 50 + Math.floor(id / 4) * 100 };
        },

        line(path) {
            return path
                .map((id) => {
                    const { x, y } = chartAction.point(id);
                    return x + ',' + y;
                })
                .join(' ');
        }
    };
</script>
<style lang="scss" scoped>
    .charts {
        height: 100%;
        width: 100%;
        display: flex;
        align-items: center;
        justify-content: space-evenly;
        .sample {
            width: min(32cqw, max(44px, 90cqh - 40px));
            display: grid;
            justify-items: center;
            text-align: center;
            svg {
                aspect-ratio: 1;
            }
            span {
                font-size: clamp(12px, 3cqw, 17px);
                color: #ffe6aa;
            }
        }
        .board {
            position: relative;
            display: grid;
            grid-template-columns: repeat(4, 1fr);
            grid-template-rows: repeat(4, 1fr);
            width: min(61cqw, 93cqh);
            &:only-child {
                width: min(92cqw, 93cqh);
            }
            aspect-ratio: 1;
            border-radius: 14px;
            background: #101d4799;
            svg {
                position: absolute;
                inset: 0;
                pointer-events: none;
            }
            button.spot {
                position: relative;
                display: grid;
                place-items: center;
                padding: 0;
                min-width: 0;
                min-height: 0;
                background: transparent;
                border: 1px solid #bbcffe24;
                border-radius: 9px;
                opacity: 1;
                box-shadow: none;
                color: #dfecff;
                span {
                    display: grid;
                    place-items: center;
                    width: 70%;
                    aspect-ratio: 1;
                    font-size: clamp(13px, min(4.8cqw, 11cqh), 26px);
                    border-radius: 50%;
                }
                &.first {
                    color: #ffdd67;
                    span {
                        outline: 2px dashed #ffdb72;
                    }
                }
                &.active span {
                    background: #89ece3;
                    color: #163661;
                }
                &.first.active span {
                    background: #ffdc74;
                }
            }
        }
    }
    .beacons {
        display: grid;
        grid-template-rows: minmax(0, 1fr) auto auto auto;
        justify-items: center;
        height: 100%;
        width: 100%;
        gap: 2cqh;
        padding-bottom: 3cqh;
        .lamp {
            overflow: hidden;
            min-height: 0;
            width: 100%;
            svg {
                overflow: hidden;
            }
            @media (prefers-reduced-motion: no-preference) {
                g {
                    transition: transform 0.34s;
                }
            }
        }
        .bits,
        .sample {
            display: flex;
            justify-content: center;
            width: 97%;
            gap: 1cqw;
        }
        i,
        button.spot {
            flex: 1;
            max-width: 11%;
            min-width: 0;
            display: grid;
            place-items: center;
            padding: 1px;
            opacity: 1;
            min-height: clamp(31px, 16cqh, 61px);
            background: #1a2952;
            color: #fbf8ea;
            border: 2px solid #a0b4d3;
            border-radius: 9px;
            font-style: normal;
            &.light {
                background: #ffe381;
                color: #6a3a0c;
                border-color: #fff1ad;
            }
            &.live {
                outline: 3px solid #66ffe0;
                outline-offset: 1px;
                box-shadow: 0 6px 0 #23557a;
            }
        }
        i {
            min-height: clamp(22px, 10cqh, 38px);
            font-size: 0.86em;
            max-width: 9%;
            border-width: 1px;
        }
        @container (max-height:160px) {
            grid-template-columns: 27% 1fr;
            grid-template-rows: auto auto auto;
            align-content: center;
            .lamp {
                grid-row: 1/-1;
            }
        }
    }
</style>
