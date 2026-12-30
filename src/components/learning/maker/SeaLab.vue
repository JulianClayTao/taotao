<template>
    <!-- 船闸按水位升降。闸室水面与船共用一个高度 -->
    <div class="lock" v-if="kind === 'canal'">
        <svg
            viewBox="0 0 560 265"
            preserveAspectRatio="xMidYMid meet"
            role="img"
            :aria-label="'闸室第' + level + '级，船在' + ['左岸', '闸内', '右岸'][bank]"
        >
            <circle cx="76" cy="48" r="30" fill="#ffce68" />
            <path d="M0 90L98 58L180 75L292 45L404 64L510 23L560 40V245H0Z" fill="#8acdb7" />
            <path d="M0 125Q120 64 232 100L345 83L484 75L560 48V245H0Z" fill="#68ac9d" />
            <g v-for="(l, i) in [0, level, data.height]" :key="i">
                <g class="water" :style="{ '--y': 201 - l * 48 + 'px' }">
                    <rect :x="i * 188" y="0" width="188" height="390" fill="#3189bf" />
                    <path :d="'M' + i * 188 + ' 1h188'" stroke="#c3f8ff" stroke-width="7" />
                    <path
                        :d="'M' + (i * 188 + 14) + ' 24h55m19 -9h36m-12 26h56'"
                        stroke="#86daeb"
                        stroke-width="4"
                        stroke-linecap="round"
                    />
                </g>
            </g>
            <g
                v-for="(x, i) in [187, 373]"
                :key="x"
                class="gate"
                :class="{ open: frame?.gate === i }"
            >
                <rect
                    :x="x - 11"
                    y="72"
                    width="22"
                    height="218"
                    rx="8"
                    fill="#56678b"
                    stroke="#274669"
                    stroke-width="3"
                />
                <circle
                    v-for="i in data.height + 1"
                    :key="i"
                    :cx="x"
                    :cy="201 - (i - 1) * 48"
                    r="6"
                    :fill="i - 1 === level ? '#ffda52' : '#edf4ff'"
                />
            </g>
            <g
                class="boat"
                :style="{ '--x': bank * 188 + 29 + 'px', '--y': 127 - boatLevel * 48 + 'px' }"
            >
                <ExpeditionIcon kind="cargo" width="126" height="98" />
            </g>
        </svg>
        <div class="levels"
            ><span>低岸 0</span><b>闸室 {{ level }}</b
            ><span>高岸 {{ data.height }}</span></div
        >
    </div>

    <!-- 回声按相同速度走两个方向，未核对时只提供往返时间 -->
    <div class="sound" v-else-if="kind === 'echo'">
        <div class="ocean">
            <svg
                viewBox="0 0 360 310"
                role="img"
                :aria-label="scanned ? '往返' + depth * 2 + '拍' : '等待探测'"
            >
                <rect width="360" height="53" fill="#b8ebff" />
                <path
                    d="M0 53Q40 44 80 53T160 53T240 53T320 53T400 53"
                    stroke="#91e7fc"
                    stroke-width="5"
                    fill="none"
                />
                <path
                    d="M118 31H242L225 56H140Z"
                    fill="#ff874f"
                    stroke="#58395c"
                    stroke-width="3"
                />
                <path d="M155 30V10H201L214 30Z" fill="#f4ffd9" />
                <path
                    v-if="frame"
                    :transform="'translate(0 ' + (55 + depth * 37) + ')'"
                    d="M0 14L46 -10L82 0H280L321 -8L360 7V310H0Z"
                    fill="#345675"
                />
                <path
                    v-for="i in frame ? depth : 6"
                    :key="i"
                    :d="'M36 ' + (55 + i * 37) + 'H324'"
                    stroke="#92d6ff60"
                    stroke-dasharray="5 7"
                    stroke-width="2"
                />
                <g v-if="frame">
                    <path
                        :d="'M79 ' + (55 + depth * 37) + 'h202'"
                        stroke="#ffc973"
                        stroke-width="6"
                        stroke-linecap="round"
                    />
                    <circle
                        class="pulse"
                        cx="180"
                        cy="55"
                        r="12"
                        stroke="#fff"
                        stroke-width="3"
                        :fill="cursor <= depth ? '#ffd448' : '#63e5cb'"
                        :style="{ '--y': frame.depth * 37 + 'px' }"
                    />
                </g>
                <g v-else-if="scanned" :key="state.pulse" class="ping">
                    <path
                        v-for="i in 3"
                        :key="i"
                        :d="
                            'M' +
                            (177 - i * 18) +
                            ' ' +
                            (78 + i * 22) +
                            'q' +
                            (i * 18 + 3) +
                            ' ' +
                            16 * i +
                            ' ' +
                            (i * 36 + 6) +
                            ' 0'
                        "
                        stroke="#8aeeff"
                        fill="none"
                        stroke-width="5"
                        stroke-linecap="round"
                    />
                </g>
                <path
                    v-if="values[0]"
                    :d="'M309 ' + (55 + values[0] * 37) + 'h-72'"
                    stroke="#ffb74a"
                    stroke-width="6"
                />
                <g
                    v-for="(item, i) in fish"
                    :key="i"
                    :transform="'translate(' + item.join(' ') + ')'"
                >
                    <path d="M-21 -10L-8 -3Q5 -18 23 0Q6 16 -8 4L-21 10Z" fill="#59c8d8" />
                    <circle cx="12" cy="-2" r="2.5" fill="#12385b" />
                </g>
            </svg>
            <b v-if="state.free || scanned"
                ><span v-if="state.free">测点 {{ (state.site || 0) + 1 }}</span
                ><span v-if="scanned">往返 {{ depth * 2 }} 拍</span></b
            >
        </div>
        <div class="ruler">
            <span>水深</span>
            <button
                class="spot"
                v-for="n in 6"
                :key="n"
                :data-action="n"
                :aria-pressed="values[0] === n"
                :disabled="state.won || !state.scanned"
                @click="emit('act', n)"
                >{{ n }} 格</button
            >
        </div>
    </div>

    <!-- 等重箱的转动作用按离中心的格数累加 -->
    <div class="dock" v-else>
        <div class="readout">
            <span>左 {{ load.left }} 分</span><b>{{ values.length }} 箱</b
            ><span>右 {{ load.right }} 分</span>
        </div>
        <div class="boat" :style="{ '--angle': tilt + 'deg' }">
            <div class="hold">
                <button
                    v-for="n in slots"
                    :key="n"
                    :data-action="n"
                    :aria-label="(n > 0 ? '右' : '左') + Math.abs(n) + '格'"
                    class="spot"
                    :class="{ fixed: data.fixed.includes(n) }"
                    :aria-pressed="values.includes(n)"
                    :disabled="state.won || data.fixed.includes(n)"
                    @click="emit('act', n)"
                    >{{ Math.abs(n) }}</button
                >
            </div>
            <svg viewBox="0 0 520 80" preserveAspectRatio="none" aria-hidden="true">
                <path d="M3 3H517L460 72H70Z" fill="#ee7858" stroke="#5a455f" stroke-width="5" />
                <path d="M24 25H496" stroke="#fff1d7" stroke-width="11" />
                <path d="M250 8H270L260 29Z" fill="#254262" />
                <circle v-for="i in 7" :key="i" :cx="i * 64" cy="46" r="8" fill="#214366" />
            </svg>
        </div>
    </div>
</template>

<script setup>
    import { computed } from 'vue';

    import ExpeditionIcon from './ExpeditionIcon.vue';

    import { cargoLoad, probeDepth } from '@/utils/learning/maker/mission';

    const props = defineProps({
        kind: String,
        data: Object,
        state: Object,
        frame: Object,
        cursor: Number
    });
    const fishSpots = [
        [48, 173],
        [278, 98],
        [78, 203]
    ];
    const slots = [-4, -3, -2, -1, 1, 2, 3, 4];
    const emit = defineEmits(['act']);
    const values = computed(() => props.state.values);
    const level = computed(() => props.frame?.level ?? props.data.level);
    const bank = computed(() => props.frame?.pos ?? props.data.from * 2);
    const boatLevel = computed(() =>
        bank.value === 1 ? level.value : (bank.value / 2) * props.data.height
    );
    const depth = computed(() => probeDepth(props.data, props.state));
    const fish = computed(() =>
        props.frame ? fishSpots.filter(([, y]) => y < 41 + depth.value * 37) : fishSpots
    );
    const scanned = computed(() => props.state.scanned || props.state.show);
    const load = computed(() => cargoLoad(values.value));
    const tilt = computed(() =>
        props.state.show ? Math.max(-9, Math.min(9, (load.value.right - load.value.left) * 3)) : 0
    );
</script>

<style lang="scss" scoped>
    .lock,
    .sound,
    .dock {
        height: 100%;
        width: 100%;
    }
    .lock {
        display: grid;
        grid-template-rows: minmax(0, 1fr) auto;
        > svg {
            overflow: hidden;
            clip-path: inset(0);
        }
        .gate {
            transform: translateY(0);
            &.open {
                transform: translateY(145px);
            }
        }
        .water,
        .boat {
            transform: translate(var(--x, 0px), var(--y));
        }
        .levels {
            display: flex;
            justify-content: space-around;
            padding: 4px;
            background: #fbfdffb8;
        }
        @media (prefers-reduced-motion: no-preference) {
            .gate,
            .water,
            .boat {
                transition: transform 0.34s ease;
            }
        }
    }
    .sound {
        display: grid;
        grid-template-columns: minmax(0, 1fr) 24%;
        grid-template-rows: minmax(0, 1fr);
        padding: min(2cqh, 8px);
        .ocean {
            position: relative;
            overflow: hidden;
            min-height: 0;
            b {
                position: absolute;
                left: 3%;
                top: 19%;
                color: #fff;
                display: grid;
                gap: 2px;
                text-shadow: 0 1px 3px #053665;
                font-size: clamp(12px, 3cqw, 16px);
            }
            .pulse {
                transform: translateY(var(--y));
            }
        }
        .ruler {
            min-height: 0;
            display: grid;
            grid-template-rows: auto repeat(6, minmax(0, 1fr));
            gap: 3px;
            text-align: center;
            button.spot {
                background: #edfaff;
                color: #234863;
                opacity: 1;
                padding: 0;
                min-height: 0;
                font-size: clamp(12px, 3.4cqw, 18px);
                border: 1px solid #d3f6ff;
                box-shadow: none;
                &:disabled {
                    background: #cff3fc91;
                }
                &[aria-pressed='true'] {
                    background: #ffdb7e;
                }
            }
        }
        @container (max-height:250px) {
            grid-template-columns: minmax(0, 1fr) 30%;
            .ruler {
                line-height: 1.1;
                font-size: 12px;
                button.spot {
                    font-size: 12px;
                }
                grid-template: auto repeat(3, minmax(0, 1fr)) / 1fr 1fr;
                span {
                    grid-column: 1/-1;
                }
            }
        }
        @media (prefers-reduced-motion: no-preference) {
            .ping {
                animation: send 0.7s ease-out;
            }
            .pulse {
                transition: transform 0.46s linear;
            }
        }
    }
    .dock {
        position: relative;
        display: grid;
        place-items: center;
        background:
            radial-gradient(circle at 85% 19%, #ffdd7d 0 6%, transparent 6.4%),
            linear-gradient(transparent 64%, #3ab4cc 64%, #2985b2);
        .readout {
            display: flex;
            justify-content: center;
            gap: 4cqw;
            position: absolute;
            top: 4%;
            background: #fffbecde;
            padding: 5px 10px;
            border-radius: 9px;
        }
        .boat {
            width: 97%;
            margin-top: 9cqh;
            transform: rotate(var(--angle));
            .hold {
                display: flex;
                gap: 3px;
                justify-content: center;
                button.spot {
                    width: 11%;
                    min-width: 0;
                    min-height: 0;
                    height: min(23cqh, 11cqw);
                    background: #ffffff9c;
                    border: 2px dashed #456689;
                    border-radius: 6px;
                    color: #29496e;
                    padding: 0;
                    opacity: 1;
                    &[aria-pressed='true'] {
                        background: #4b79b2;
                        color: white;
                        border: 2px solid #335378;
                        box-shadow: inset 0 0 0 3px #baecff77;
                    }
                    &.fixed {
                        background: #ffca60;
                        color: #6a391d;
                        border-color: #b06838;
                    }
                    &:nth-child(4) {
                        margin-right: 4cqw;
                    }
                }
            }
            svg {
                height: min(21cqh, 12cqw);
            }
        }
        @container (max-height:210px) {
            .boat {
                margin-top: 22cqh;
                max-width: min(96%, 238cqh);
                svg {
                    height: 18cqh;
                }
            }
            .readout {
                padding: 2px 7px;
                top: 1%;
                font-size: 13px;
            }
        }
        @media (prefers-reduced-motion: no-preference) {
            .boat {
                transition: transform 0.35s;
            }
        }
    }
    @keyframes send {
        from {
            opacity: 0;
            transform: translateY(-25px);
        }
    }
</style>
