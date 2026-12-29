<template>
    <!-- 实时验算与场景共用当前设计，不合格时可保留方案继续改 -->
    <section class="construction">
        <div class="yard">
            <div class="measure" v-if="mode === 'bridge'">
                <b>已用 {{ cost }} / {{ task.budget }} 枚</b><span>需求分 = 车重 × 跨度</span>
            </div>
            <div class="measure" v-else-if="mode === 'lift'">
                <b>需 {{ lift.force }} 牛</b><span>已升 {{ lift.height }} 米</span
                ><span>目标 {{ task.height }} 米</span>
            </div>
            <div class="measure" v-else>
                <b>需约 {{ Number(slope.needed.toFixed(2)) }} 牛</b
                ><span>最高 {{ task.force }} 牛</span><span>高 {{ task.height }} 米</span>
            </div>
            <BuildSite
                :mode="mode"
                :task="task"
                :sections="sections"
                :travel="travel"
                :lines="lines"
                :rise="lift?.height"
                :length="length"
                @swap="buildAction.swap"
            />
            <!-- 竖屏留出的位置用来对照材料和各绳段的受力 -->
            <div class="detail" v-if="mode === 'bridge'">
                <div v-for="beam in materials" :key="beam.name"
                    ><i :style="{ background: beam.color }"></i>{{ beam.name
                    }}<b>{{ beam.strength }} 分</b></div
                >
            </div>
            <div class="detail" v-else-if="mode === 'lift'">
                <div v-for="n in lines" :key="n"
                    ><span>第 {{ n }} 段</span><b>↑ {{ lift.force }} 牛</b></div
                >
            </div>
            <div class="detail" v-else>
                <div
                    ><span>还需增加推力</span
                    ><b>{{ Number(Math.max(0, slope.needed - push).toFixed(2)) }} 牛</b></div
                >
                <div
                    ><span>坡道还能加长</span><b>{{ task.limit - length }} 米</b></div
                >
            </div>
            <div class="explain">
                <p v-if="mode === 'lift'"
                    >货重 {{ task.load }} ÷ {{ lines }} 段 = {{ lift.force }} 牛<span
                        >目标要拉 {{ task.height * lines }} 米 · 可用 {{ task.limit }} 米</span
                    ></p
                >
                <p v-else-if="mode === 'slope'"
                    >推力 × 坡长 = {{ push * length
                    }}<span
                        >至少需要 {{ task.load }} × {{ task.height }} =
                        {{ task.load * task.height }}</span
                    ></p
                >
                <p v-else
                    ><span v-for="(part, i) in sections" :key="i" :class="{ ready: part.ready }"
                        >第 {{ i + 1 }} 跨 ·
                        {{
                            part.ready
                                ? '够稳了'
                                : '还差 ' + (part.demand - part.beam.strength) + ' 分'
                        }}</span
                    ></p
                >
                <small>{{
                    mode === 'bridge'
                        ? '课堂承重游戏 · 分数为模拟规则'
                        : '理想模型 · 忽略摩擦，牛是力的单位'
                }}</small></div
            >
        </div>

        <!-- 材料选择与成本预览 -->
        <div class="deck" v-if="mode === 'bridge'">
            <label v-for="(part, i) in sections" :key="i">
                <b>{{ i + 1 }} 跨 · {{ part.beam.strength }} / {{ part.demand }} 分</b>
                <select
                    :aria-label="'第' + (i + 1) + '跨'"
                    :value="deck[i]"
                    @change="buildAction.swap(i, Number($event.target.value))"
                >
                    <option v-for="(beam, n) in beamTypes" :key="beam.name" :value="n"
                        >{{ beam.name }} · {{ beam.price }} 枚</option
                    >
                </select>
            </label>
        </div>

        <!-- 拖动拉绳距离，直观看到省力和距离的关系 -->
        <div v-else-if="mode === 'lift'" class="machine">
            <div class="lines" aria-label="承重绳段">
                <button
                    v-for="n in [1, 2, 4]"
                    :key="n"
                    :aria-pressed="lines === n"
                    @click="buildAction.setLines(n)"
                    >{{ n }} 段绳</button
                >
            </div>
            <label
                >拉绳<input
                    type="range"
                    min="0"
                    :max="ropeLimit"
                    v-model.number="rope"
                    @input="buildAction.clear"
                /><b>{{ rope }} / {{ ropeLimit }} 米</b></label
            >
        </div>

        <!-- 沿坡推力大小和坡道长度独立调节 -->
        <div class="machine" v-else>
            <label
                >坡长<input
                    type="range"
                    :min="task.height + 1"
                    :max="task.limit"
                    v-model.number="length"
                    @input="buildAction.clear"
                /><b>{{ length }} 米</b></label
            >
            <label
                >推力<input
                    type="range"
                    min="1"
                    :max="task.force"
                    v-model.number="push"
                    @input="buildAction.clear"
                /><b>{{ push }} 牛</b></label
            >
        </div>
    </section>
</template>
<script setup>
    import { ref, watch, computed } from 'vue';

    import BuildSite from './BuildSite.vue';

    import { useMotionPreview } from '@/hooks/useMotionPreview';
    import {
        liftTest,
        beamTypes,
        slopeTest,
        bridgeCost,
        bridgeTest,
        bridgeSections
    } from '@/utils/learning/explore/mechanics';

    const props = defineProps({ mode: String, task: Object, turn: Number });
    const materials = beamTypes.slice(1);
    const deck = ref([0, 0, 0]);
    const lines = ref(1);
    const rope = ref(0);
    const length = ref((props.task.height || 1) + 1);
    const push = ref(1);
    const distance = ref(0);
    const { progress, play, seek } = useMotionPreview();
    const emit = defineEmits(['change']);
    const travel = computed(() => distance.value * progress.value);
    const sections = computed(() =>
        props.mode === 'bridge' ? bridgeSections(props.task, deck.value) : []
    );
    const cost = computed(() => bridgeCost(sections.value));
    // 最高刻度是 5 米，同时不能超过本关可拉出的绳长。
    const ropeLimit = computed(() => Math.min(props.task.limit, lines.value * 5));
    const lift = computed(() =>
        props.mode === 'lift' ? liftTest(props.task, lines.value, rope.value) : null
    );
    const slope = computed(() =>
        props.mode === 'slope' ? slopeTest(props.task, length.value, push.value) : null
    );

    watch(
        () => props.turn,
        () => {
            seek();
            distance.value = 0;
            deck.value = [0, 0, 0];
            lines.value = 1;
            rope.value = 0;
            length.value = (props.task.height || 1) + 1;
            push.value = 1;
        }
    );

    const buildAction = {
        clear() {
            seek();
            emit('change');
        },

        swap(index, value) {
            buildAction.clear();
            deck.value[index] = value ?? (deck.value[index] + 1) % beamTypes.length;
        },

        setLines(n) {
            buildAction.clear();
            lines.value = n;
            rope.value = 0;
        },

        check() {
            if (props.mode === 'lift') return lift.value;
            const result = slope.value || bridgeTest(props.task, sections.value);
            distance.value = result.travel;
            seek();
            if (result.travel > 0) {
                if (matchMedia('(prefers-reduced-motion: reduce)').matches) seek(1);
                else play(1.65 * result.travel);
            }
            return result;
        }
    };
    defineExpose({ check: buildAction.check });
</script>
<style scoped lang="scss">
    .construction {
        height: 100%;
        display: grid;
        gap: var(--gap);
        grid-template: minmax(0, 1fr) auto/minmax(0, 1fr);
        .yard {
            display: grid;
            grid-template-rows: auto minmax(0, 1fr) auto;
            gap: 6px;
            border-radius: 14px;
            overflow: hidden;
            color: #224956;
            background: linear-gradient(#a6def9, #effefb 71%, #99dacc);
            .measure {
                display: flex;
                justify-content: center;
                align-items: center;
                flex-wrap: wrap;
                gap: 6px;
                font-size: clamp(14px, 1.35vw, 22px);
                padding: 12px 4px 0;
                b,
                span {
                    padding: 7px 14px;
                    border-radius: 8px;
                    background: #ffffffd6;
                }
                b {
                    background: #ffebac;
                    color: #743b17;
                }
            }
            .detail {
                display: none;
            }
            .explain {
                text-align: center;
                p {
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    flex-wrap: wrap;
                    gap: 5px 14px;
                    background: #ffffffd6;
                    border-radius: 10px;
                    margin: 0 auto;
                    width: fit-content;
                    padding: 6px 12px;
                    font-size: clamp(13px, 1.15vw, 18px);
                    font-weight: 700;
                    .ready {
                        color: #167048;
                    }
                }
            }
            small {
                display: block;
                text-align: center;
                padding: 4px 0 6px;
                font-size: 13px;
            }
        }
        .deck,
        .machine,
        .lines {
            display: flex;
            gap: 10px;
        }
        .deck label,
        .machine label {
            flex: 1;
            min-width: 0;
            display: grid;
            gap: 7px;
            font-weight: bold;
            select {
                width: 100%;
                min-width: 0;
                color: var(--ink);
            }
        }
        .machine {
            align-items: center;
            label {
                background: #fff5da;
                padding: 10px 14px;
                border-radius: 10px;
                grid-template-columns: auto minmax(0, 1fr) auto;
                align-items: center;
                input {
                    width: 100%;
                    min-width: 0;
                    accent-color: #ac5120;
                    height: 28px;
                    cursor: pointer;
                }
            }
        }
        @media (max-width: 900px), (max-height: 610px) {
            .yard {
                .measure {
                    font-size: 13px;
                    padding-top: 6px;
                    b,
                    span {
                        padding: 5px 7px;
                    }
                }
                small {
                    font-size: 12px;
                }
            }
            .deck,
            .machine,
            .lines {
                gap: 5px;
            }
            .deck label,
            .machine label {
                font-size: 13px;
                gap: 4px;
                select {
                    font-size: 13px;
                    --text-inset: 6px;
                    --arrow-inset: 6px;
                    --arrow-size: 12px;
                }
            }
            .machine {
                label {
                    padding: 5px 8px;
                }
                .lines button {
                    padding: 4px 7px;
                    font-size: 14px;
                }
            }
        }
        @media (max-width: 760px) and (min-height: 521px), (max-width: 480px) {
            .yard {
                background: linear-gradient(#b8e8ff, #fbfff1 65%, #ace4dd);
                .measure {
                    padding: 10px 4px 0;
                }
            }
            .machine {
                display: grid;
                .lines button {
                    flex: 1;
                }
            }
            .deck label {
                font-size: clamp(11px, 3.3vw, 14px);
                select {
                    font-size: clamp(11px, 3.2vw, 14px);
                }
            }
        }
        @media (max-width: 480px) and (min-height: 750px),
            (min-width: 761px) and (max-width: 990px) and (min-height: 870px) {
            .yard {
                grid-template-rows: auto minmax(0, 1fr) auto auto;
                .detail {
                    display: flex;
                    align-items: stretch;
                    justify-content: space-evenly;
                    gap: 5px;
                    padding-inline: 6px;
                    div {
                        display: grid;
                        flex: 1;
                        grid-template-columns: auto auto;
                        justify-content: center;
                        align-items: center;
                        gap: 4px;
                        padding: 6px 2px;
                        text-align: center;
                        font-size: clamp(12px, 3.4vw, 16px);
                        background: #ffffffad;
                        border-radius: 9px;
                        i {
                            width: 12px;
                            height: 12px;
                            border-radius: 3px;
                        }
                        b,
                        span {
                            grid-column: 1 / -1;
                        }
                    }
                }
            }
        }
        @media (max-width: 520px) {
            .yard .explain p {
                font-size: 12px;
                gap: 5px;
                padding: 5px 6px;
            }
        }
        @media (max-height: 660px) {
            .yard {
                gap: 2px;
                .measure {
                    padding-top: 3px;
                    font-size: 12px;
                }
                .explain p {
                    font-size: 12px;
                    padding: 4px;
                }
                small {
                    padding: 2px;
                }
            }
        }
        @media (max-height: 520px) {
            .yard .explain p {
                display: none;
            }
        }
        @media (max-width: 600px) and (max-height: 520px) {
            .machine {
                flex-wrap: wrap;
                font-size: 12px;
                label {
                    min-width: 122px;
                }
                .lines button {
                    font-size: 12px;
                    padding: 3px;
                }
            }
        }
    }
</style>
