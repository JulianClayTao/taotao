<template>
    <!-- 同一块观测窗切换行星、月相和计时演示 -->
    <section class="space-lab">
        <div class="universe">
            <template v-if="mode === 'planets'">
                <div class="portrait">
                    <PlanetDisc :planet="planet" :key="planet.name" />
                </div>
                <div class="readings">
                    <small
                        >第 {{ selected + 1 }} 颗 ·
                        {{ selected < 4 ? '岩石行星' : '巨行星' }}</small
                    >
                    <h3>{{ planet.name }}</h3>
                    <p>{{ planet.fact }}</p>
                    <dl
                        ><dt>赤道直径</dt><dd>{{ planet.size }} 千米</dd> <dt>平均日距</dt
                        ><dd>{{ planet.distance }} 百万千米</dd> <dt>公转一圈</dt
                        ><dd>{{ planet.days }} 地球日</dd>
                    </dl>
                </div>
            </template>

            <!-- 太阳在右方，俯视绕行方向与北半球观测图联动 -->
            <template v-else-if="mode === 'moon'">
                <svg
                    class="system"
                    viewBox="0 0 400 388"
                    aria-label="从北极上空俯视，阳光从右侧照来"
                >
                    <defs>
                        <linearGradient id="lit">
                            <stop offset=".5" stop-color="#413962" />
                            <stop offset=".5" stop-color="#fff6d5" />
                        </linearGradient>
                    </defs>
                    <circle cx="181" cy="194" r="141" class="orbit" />
                    <g fill="#ffdb7e" font-size="17">
                        <text x="350" y="64">阳光</text>
                        <path
                            v-for="y in [103, 150, 194, 238, 285]"
                            :key="y"
                            :transform="'translate(354 ' + y + ')'"
                            d="M0 0l10-6v4h30v4h-30v4Z"
                        />
                    </g>
                    <PlanetDisc :planet="planets[2]" x="111" y="124" width="140" height="140" />
                    <path d="M181 147V241A47 47 0 0 1 181 147Z" fill="#150d37" opacity=".65" />
                    <text x="181" y="267" text-anchor="middle">地球</text>
                    <g
                        v-for="(name, i) in phases"
                        :key="name"
                        :transform="labAction.moonPoint(i)"
                        role="button"
                        tabindex="0"
                        :aria-label="name"
                        :aria-pressed="selected === i"
                        @click="labAction.pick(i)"
                        @keydown.enter="labAction.pick(i)"
                        @keydown.space.prevent="labAction.pick(i)"
                    >
                        <circle r="27" :fill="selected === i ? '#ffce62' : 'transparent'" />
                        <circle r="19" fill="url(#lit)" stroke="#ccbedd" stroke-width="1.5" />
                    </g>
                </svg>
                <div class="moon-look">
                    <small>地球上看 · 北半球示意</small>
                    <svg viewBox="-57 -57 114 114" aria-hidden="true">
                        <circle r="50" fill="#37365e" stroke="#8278ad" />
                        <path
                            v-if="selected"
                            :d="moonFace"
                            :transform="selected > 4 ? 'scale(-1 1)' : undefined"
                            fill="#fff0c0"
                        />
                        <g fill="#99889a" opacity=".24">
                            <circle cx="-17" cy="-20" r="12" />
                            <circle cx="26" cy="8" r="15" />
                            <circle cx="-13" cy="28" r="7" />
                            <circle cx="4" cy="-34" r="6" />
                        </g>
                    </svg>
                    <h3>{{ phases[selected] }}</h3>
                    <p>亮面约 {{ illumination }}% · 第 {{ moonDay }} 天</p>
                </div>
            </template>

            <!-- 同一时钟驱动四条轨道，圈数取自同一公转周期 -->
            <template v-else>
                <svg class="system" viewBox="-205 -205 410 410" aria-label="四颗岩石行星公转演示">
                    <defs>
                        <radialGradient id="sun">
                            <stop stop-color="#fffdda" />
                            <stop offset=".72" stop-color="#ffd56a" />
                            <stop offset="1" stop-color="#ff8223" />
                        </radialGradient>
                    </defs>
                    <path d="M0 0H190" stroke="#f4f0fc" stroke-dasharray="6 4" opacity=".6" />
                    <circle r="35" fill="#fe9e21" opacity=".19" />
                    <circle r="28" fill="url(#sun)" />
                    <g v-for="(item, i) in inner" :key="item.name">
                        <circle
                            :r="radii[i]"
                            class="orbit"
                            :class="{ target: task.target === i }"
                        />
                        <g :transform="labAction.orbitPoint(i)">
                            <circle
                                :r="i === task.target ? 20 : 15"
                                :stroke="item.base"
                                stroke-width="2"
                                fill="#1c1b40"
                            />
                            <text text-anchor="middle" y="6" :fill="item.base">
                                {{ item.name[0] }}
                            </text>
                        </g>
                    </g>
                </svg>
                <div class="times">
                    <h3>{{ day }} 天</h3>
                    <div
                        v-for="(item, i) in inner"
                        :key="item.name"
                        :class="{ active: task.target === i }"
                    >
                        <b>{{ item.name }}</b
                        ><span>{{ (day / item.days).toFixed(2) }} 圈</span>
                    </div>
                    <small>{{ planet.name }}一圈约 {{ planet.days }} 天</small>
                </div>
            </template>
            <span class="scale">大小与间距为示意</span>
        </div>

        <!-- 和观测窗配套的导航及时间控制 -->
        <nav v-if="mode === 'planets'" class="crew" aria-label="从太阳向外依次探访">
            <button
                v-for="item in planets"
                :key="item.id"
                :aria-pressed="selected === item.id"
                @click="labAction.pick(item.id)"
            >
                <PlanetDisc :planet="item" />{{ item.name }}
            </button>
        </nav>
        <div v-else class="timebar">
            <button
                :aria-label="mode === 'moon' ? '上一月相' : '减少一天'"
                @click="labAction.step(-1)"
                >−</button
            >
            <input
                type="range"
                min="0"
                :max="limit"
                :value="mode === 'moon' ? selected : day"
                :aria-label="mode === 'moon' ? '调整月相' : '调整天数'"
                @input="labAction.pick(Number($event.target.value))"
            />
            <button
                :aria-label="mode === 'moon' ? '下一月相' : '增加一天'"
                @click="labAction.step(1)"
                >＋</button
            >
            <label v-if="mode === 'orbit'"
                ><input
                    type="number"
                    aria-label="地球日"
                    min="0"
                    :max="limit"
                    :value="day"
                    @change="
                        labAction.pick(Number($event.target.value));
                        $event.target.value = day;
                    "
                />天</label
            >
            <button @click="labAction.preview">{{ playing ? '暂停' : '演示' }}</button>
        </div>
    </section>
</template>
<script setup>
    import { ref, watch, computed } from 'vue';

    import PlanetDisc from './PlanetDisc.vue';

    import { phases, planets } from '@/config/explore/solar';
    import { useMotionPreview } from '@/hooks/useMotionPreview';
    import { phasePath, orbitPointAt } from '@/utils/learning/explore/orbits';

    const props = defineProps({ mode: String, task: Object, turn: Number });

    const radii = [61, 99, 137, 177];
    const inner = planets.slice(0, 4);

    const { progress, playing, seek, play } = useMotionPreview();
    const selected = ref(props.task.target === 2 ? 0 : 2);
    const day = ref(0);
    const emit = defineEmits(['change']);

    const planet = computed(
        () => planets[props.mode === 'orbit' ? props.task.target : selected.value]
    );
    const limit = computed(() =>
        props.mode === 'orbit' ? Math.max(365, Math.ceil(props.task.days * 1.35)) : 7
    );
    const moonFace = computed(() => phasePath(selected.value));
    const moonDay = computed(() => Math.round((selected.value * 29.5) / 8));
    const illumination = computed(() =>
        Math.round(50 * (1 - Math.cos((selected.value * Math.PI) / 4)))
    );
    watch(
        () => props.turn,
        () => {
            seek(progress.value);
            day.value = 0;
            selected.value = props.task.target === 2 ? 0 : 2;
        }
    );

    watch(progress, (value) => {
        if (props.mode === 'moon') selected.value = Math.round(value * 8) % 8;
        else if (props.mode === 'orbit') day.value = Math.round(value * limit.value);
    });

    const labAction = {
        moonPoint(i) {
            return orbitPointAt(i / 8, 141, 181, 194);
        },
        orbitPoint(i) {
            return orbitPointAt(day.value / inner[i].days, radii[i]);
        },

        pick(value) {
            emit('change');
            seek(progress.value);
            if (props.mode === 'orbit')
                day.value = Math.min(limit.value, Math.max(0, Math.round(value)));
            else selected.value = value;
        },

        step(n) {
            if (props.mode === 'moon') labAction.pick((selected.value + n + 8) % 8);
            else labAction.pick(day.value + n);
        },

        preview() {
            emit('change');
            if (playing.value) {
                seek(progress.value);
                return;
            }
            if (props.mode === 'moon') seek(selected.value / 8);
            else seek(day.value / limit.value);
            play(props.mode === 'moon' ? 9 : 12);
        },

        check() {
            seek(progress.value);
            if (props.mode === 'orbit') {
                const diff = day.value - props.task.days;
                if (Math.abs(diff) > 1)
                    return {
                        ok: false,
                        message:
                            diff < 0 ? '再多走几天，观察圈数的变化。' : '跑远啦，把时间往回调一点。'
                    };
                return {
                    ok: true,
                    message:
                        planet.value.name +
                        '跑了约 ' +
                        props.task.laps +
                        ' 圈。相同时间里，离太阳近的行星完成的圈数更多。'
                };
            }
            if (props.mode === 'moon') {
                if (selected.value !== props.task.target)
                    return {
                        ok: false,
                        message:
                            '现在是' + phases[selected.value] + '。再看看月亮亮面的大小和方向。'
                    };
                return {
                    ok: true,
                    message:
                        '这是' +
                        phases[selected.value] +
                        '！平常太阳照亮半个月球，位置一变，我们看到的亮面也变了。'
                };
            }
            if (selected.value !== props.task.target)
                return {
                    ok: false,
                    message:
                        planet.value.name +
                        '是从太阳向外数第 ' +
                        (selected.value + 1) +
                        ' 颗。对照观测卡再找一找。'
                };
            return { ok: true, message: '探访成功！' + planet.value.fact };
        }
    };

    defineExpose({ check: labAction.check });
</script>
<style scoped lang="scss">
    .space-lab {
        height: 100%;
        display: grid;
        grid-template: minmax(0, 1fr) auto / minmax(0, 1fr);
        gap: var(--gap);
        .universe {
            display: grid;
            position: relative;
            grid-template-columns: 55fr 45fr;
            grid-template-rows: minmax(0, 1fr);
            padding: 16px 4% 24px 1%;
            gap: 6px;
            border-radius: 14px;
            color: #f6f6ff;
            background:
                radial-gradient(circle, #ffffffa8 1px, transparent 1.7px) 7px 13px / 117px 63px,
                radial-gradient(circle, #cedfff9c 1px, transparent 1.5px) 20px 27px / 73px 121px,
                radial-gradient(ellipse at 19% 110%, #5449a9, transparent 64%),
                radial-gradient(ellipse at 100% 0, #363f93, transparent 74%),
                #101536;
            .portrait {
                display: grid;
                place-items: center;
                grid-template: minmax(0, 1fr) / minmax(0, 1fr);
                .planet {
                    width: 100%;
                    height: 100%;
                    filter: drop-shadow(0 0 14px #89ccff46);
                }
            }
            .scale {
                position: absolute;
                bottom: 6px;
                left: 12px;
                font-size: 12px;
                color: #cccaee;
            }
            h3 {
                margin: 4px 0;
                font-size: clamp(24px, 2.4vw, 42px);
                color: #fff0bd;
            }
            p {
                margin: 0;
                line-height: 1.65;
            }
            small {
                font-size: 14px;
                color: #d7dbff;
            }
            .readings,
            .times,
            .moon-look {
                background: #16183f9e;
                border: 1px solid #fff3;
                border-radius: 16px;
                padding: clamp(14px, 2vw, 30px);
                align-self: center;
                font-size: clamp(15px, 1.2vw, 21px);
            }
            dl {
                display: grid;
                grid-template-columns: auto 1fr;
                gap: 10px;
                font-size: clamp(14px, 1.1vw, 18px);
                margin: 14px 0 0;
                border-top: 1px solid #fff3;
                padding-top: 14px;
            }
            dt {
                color: #ced9ff;
            }
            dd {
                margin: 0;
                text-align: right;
                font-weight: bold;
            }
            .system {
                width: 100%;
                height: 100%;
                fill: white;
                font: bold 18px sans-serif;
                .orbit {
                    fill: none;
                    stroke: #abb8fe77;
                    stroke-width: 1.8;
                    &.target {
                        stroke: #ffdb8a;
                    }
                }
                [role='button'] {
                    cursor: pointer;
                    outline: none;
                    &:is(:hover, :focus-visible) circle:first-child {
                        stroke: white;
                        stroke-width: 3px;
                    }
                }
            }
            .times {
                div {
                    display: flex;
                    justify-content: space-between;
                    padding: 9px;
                    margin: 5px 0;
                    border-radius: 8px;
                }
                .active {
                    background: #ffde91;
                    color: #4e3266;
                }
            }
            .moon-look {
                text-align: center;
                display: grid;
                justify-items: center;
                max-height: 100%;
                grid-template-rows: auto minmax(0, 1fr) auto auto;
                svg {
                    height: 100%;
                    width: 74%;
                    margin: auto;
                }
            }
        }
        .crew,
        .timebar {
            display: flex;
            gap: 7px;
            align-items: center;
            button {
                padding: 4px 8px;
                font-size: 16px;
            }
        }
        .crew button {
            flex: 1;
            display: grid;
            place-items: center;
            .planet {
                height: clamp(38px, 7.5vh, 76px);
                margin-block: -3px;
                width: 100%;
            }
        }
        .timebar {
            input[type='range'] {
                min-width: 0;
                flex: 1;
                accent-color: var(--accent);
                cursor: pointer;
            }
            button {
                min-width: 42px;
            }
            label {
                display: flex;
                align-items: center;
                gap: 4px;
            }
            input[type='number'] {
                width: 85px;
                color: var(--ink);
                border: 1px solid #cac7ec;
                border-radius: 8px;
                padding: 7px;
                font: 700 16px system-ui;
            }
        }
        @media (max-width: 1050px), (max-height: 610px) {
            .universe {
                grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
                padding: 8px 12px 20px 3px;
                .readings,
                .times,
                .moon-look {
                    padding: 10px;
                    font-size: 14px;
                }
                .times div {
                    padding: 5px;
                    margin-block: 1px;
                }
                h3 {
                    font-size: 21px;
                }
                small {
                    font-size: 12px;
                }
                dl {
                    padding-top: 6px;
                    margin-top: 6px;
                    gap: 4px;
                    font-size: 13px;
                }
            }
            .crew,
            .timebar {
                gap: 4px;
                button {
                    padding: 4px;
                    font-size: 14px;
                }
            }
            .crew button .planet {
                height: 38px;
            }
        }
        @media (max-width: 650px) and (min-height: 521px),
            (max-width: 480px),
            (max-width: 990px) and (min-height: 860px) {
            .universe {
                grid-template-columns: minmax(0, 1fr);
                grid-template-rows: minmax(0, 1fr) auto;
                padding: 12px 7px 6px;
                .scale {
                    top: 5px;
                    bottom: auto;
                    font-size: 10px;
                    left: 7px;
                }
                .readings {
                    h3 {
                        margin: 0;
                    }
                    small {
                        float: right;
                    }
                    p {
                        line-height: 1.4;
                        margin-top: 3px;
                        font-size: 13px;
                    }
                    dl {
                        grid-template-columns: auto auto auto;
                        dt,
                        dd {
                            text-align: center;
                        }
                        dt {
                            grid-row: 1;
                        }
                        dd {
                            font-size: 12px;
                        }
                    }
                }
                .times {
                    display: grid;
                    grid-template-columns: 1fr 1fr;
                    column-gap: 5px;
                    padding: 7px;
                    h3 {
                        font-size: 16px;
                    }
                    small {
                        align-self: center;
                    }
                }
                .moon-look {
                    grid-template-columns: auto 1fr;
                    grid-template-rows: auto auto auto;
                    align-items: center;
                    svg {
                        grid-area: 1/1/4/2;
                        height: 82px;
                        width: 82px;
                    }
                    h3 {
                        font-size: 18px;
                    }
                }
            }
            .timebar {
                gap: 4px;
                button {
                    min-width: 32px;
                }
                input[type='number'] {
                    width: 62px;
                    padding: 4px;
                }
            }
            .crew {
                display: grid;
                grid-template-columns: repeat(4, minmax(0, 1fr));
                button {
                    display: flex;
                    justify-content: center;
                    font-size: clamp(12px, 3.35vw, 14px);
                    padding-inline: 1px;
                    gap: 2px;
                    white-space: nowrap;
                    min-width: 0;
                    .planet {
                        height: clamp(20px, 7vw, 32px);
                        width: clamp(20px, 7vw, 32px);
                    }
                }
            }
        }
        @media (max-width: 360px) {
            .crew button {
                gap: 0;
                .planet {
                    height: 19px;
                    width: 19px;
                }
            }
        }
        @media (max-height: 660px) and (max-width: 480px) {
            .universe {
                padding: 8px 4px 4px;
                .readings,
                .moon-look,
                .times {
                    padding: 5px;
                }
                .readings {
                    h3 {
                        font-size: 17px;
                    }
                    p {
                        font-size: 12px;
                    }
                    dl {
                        margin-top: 3px;
                        padding-top: 3px;
                        gap: 2px;
                    }
                    dd {
                        font-size: 11px;
                    }
                }
                .moon-look svg {
                    height: 57px;
                    width: 57px;
                }
            }
            .timebar {
                font-size: 13px;
            }
        }
        @media (max-height: 530px) and (min-width: 481px) {
            .universe {
                overflow: auto;
                padding: 3px 12px 16px 4px;
                .readings,
                .times,
                .moon-look {
                    padding: 5px;
                    align-self: safe center;
                    font-size: 12px;
                }
                h3 {
                    margin: 0;
                    font-size: 16px;
                }
                dl {
                    font-size: 11px;
                }
                p {
                    line-height: 1.25;
                }
                .times div {
                    padding: 2px;
                }
            }
            .crew button {
                font-size: 12px;
                padding: 3px 1px;
                .planet {
                    height: 25px;
                }
            }
        }
    }
</style>
