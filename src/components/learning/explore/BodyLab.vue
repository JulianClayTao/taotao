<template>
    <!-- 模型定位与路线、仪器演示 -->
    <section class="station">
        <div class="scene">
            <template v-if="mode === 'locate'">
                <div class="stage">
                    <BodyViewer
                        @flat="flat = true"
                        :layer="layer"
                        :focus="chosen"
                        :turn="turn"
                        @pick="bodyAction.pick"
                    />
                </div>
                <span class="tag">{{ flat ? '平面示意 · 点选部位' : '拖动旋转 · 部位示意' }}</span>
                <aside class="note">
                    <div class="rail">
                        <button
                            v-for="(name, i) in layers"
                            :key="name"
                            :aria-pressed="layer === i"
                            @click="bodyAction.layer(i)"
                            >{{ name }}</button
                        >
                    </div>
                    <div v-if="current" class="organ"><OrganArt :id="chosen" /></div>
                    <h3>{{ current?.name || '找找身体里的伙伴' }}</h3>
                    <p>{{ current?.fact || '试试点模型或下方的名称，点到的部位会亮起来。' }}</p>
                </aside>
            </template>
            <template v-else-if="mode === 'travel'">
                <div class="stage">
                    <span class="tag"
                        >{{ task.title }} · {{ route.length }} / {{ task.order.length }}</span
                    >
                    <div class="trail">
                        <div
                            v-for="(step, i) in task.order"
                            :key="step"
                            :class="{ lit: i < route.length, active: i === station }"
                            :style="{ '--shift': i % 2 === 0 ? '-9%' : '9%' }"
                        >
                            <b>{{ i + 1 }}</b
                            >{{ route[i] || '等待到站' }}<span v-if="i === station">●</span>
                        </div>
                    </div>
                </div>
                <aside class="note"
                    ><div class="organ"><OrganArt :id="task.organ.id" /></div
                    ><h3>{{ task.organ.name }}观察站</h3>
                    <p>{{ station >= 0 ? task.detail : task.organ.fact }}</p>
                    <button :disabled="!route.length" @click="bodyAction.undo">撤回一步</button>
                </aside>
            </template>
            <template v-else>
                <div class="stage">
                    <span class="tag">点模型加一格 · 数量为示例</span>
                    <button
                        class="operate"
                        :aria-label="task.unit.title + '增加一格'"
                        :disabled="amount === task.unit.limit"
                        @click="bodyAction.amount(amount + 1)"
                    >
                        <BodyInstrument
                            :lab="task.lab"
                            :amount="amount"
                            :current="actual"
                            :unit="task.unit"
                    /></button>
                </div>
                <aside class="note"
                    ><h3>{{ task.unit.title }}</h3>
                    <p>{{ labNotes[task.lab] }}</p>
                    <b>{{ task.unit.step }} {{ task.each }} {{ task.unit.measure }}</b>
                    <div class="score">{{ amount }} × {{ task.each }} = {{ actual }}</div>
                </aside>
            </template>
        </div>

        <!-- 图层筛选、站点候选和数量滑块 -->
        <div class="controls" v-if="mode === 'locate'">
            <button
                v-for="organ in visible"
                :key="organ.id"
                :aria-pressed="chosen === organ.id"
                @click="bodyAction.pick(organ.id)"
                >{{ organ.name }}</button
            >
        </div>
        <div class="controls" v-else-if="mode === 'travel'">
            <button
                v-for="stop in stops"
                :key="stop"
                :disabled="route.length === task.order.length && !route.includes(stop)"
                :aria-pressed="route.includes(stop)"
                @click="bodyAction.choose(stop)"
                >{{ stop }}</button
            >
        </div>
        <div class="controls amount" v-else>
            <button aria-label="减少" @click="bodyAction.amount(amount - 1)">−</button>
            <label
                >{{ task.unit.noun
                }}<input
                    aria-label="调节数量"
                    type="range"
                    :max="task.unit.limit"
                    :value="amount"
                    min="0"
                    @input="bodyAction.amount(Number($event.target.value))"
                /><b>{{ amount }} {{ task.unit.unit }}</b></label
            >
            <button aria-label="增加" @click="bodyAction.amount(amount + 1)">＋</button>
        </div>
    </section>
</template>

<script setup>
    import { ref, watch, computed, defineAsyncComponent } from 'vue';

    import OrganArt from './OrganArt.vue';
    import BodyInstrument from './BodyInstrument.vue';

    import { shuffled } from '@/utils/games/session';
    import { layers, organs } from '@/config/explore/anatomy';
    import { useMotionPreview } from '@/hooks/useMotionPreview';

    const props = defineProps({ mode: String, task: Object, turn: Number });
    const labNotes = [
        '每次心室收缩都把一部分血液送出去。',
        '一次呼吸有吸气和呼气，这里只累计吸入量。',
        '白细胞是免疫系统的成员。把观察点分给巡逻小队。',
        '肘关节像铰链，肌肉收缩带动前臂。',
        '小肠内壁上的绒毛让吸收面积变大。'
    ];
    const BodyViewer = defineAsyncComponent(() => import('./BodyViewer.vue'));
    const layer = ref(0);
    const flat = ref(false);
    const chosen = ref(-1);
    const amount = ref(0);
    const route = ref([]);
    const stops = ref([]);
    const { progress, play, seek } = useMotionPreview();

    const emit = defineEmits(['change']);

    const current = computed(() => organs[chosen.value]);
    const visible = computed(() => organs.filter((organ) => organ.layer === layer.value));
    const actual = computed(() => amount.value * props.task.each);
    const station = computed(() =>
        progress.value
            ? Math.min(route.value.length - 1, Math.floor(progress.value * route.value.length))
            : -1
    );

    watch(
        () => props.turn,
        () => {
            if (props.mode !== 'locate') flat.value = false;
            layer.value = props.task.startLayer ?? 0;
            chosen.value = -1;
            amount.value = props.task.initial ?? 0;
            stops.value = shuffled(props.task.choices || []);
            route.value = [];
            seek();
        },
        { immediate: true }
    );

    const bodyAction = {
        pick(id) {
            emit('change');
            chosen.value = id;
        },

        layer(index) {
            if (layer.value === index) return;
            layer.value = index;
            bodyAction.pick(-1);
        },

        amount(n) {
            emit('change');
            amount.value = Math.max(0, Math.min(props.task.unit.limit, n));
        },

        choose(stop) {
            emit('change');
            seek();
            if (route.value.includes(stop))
                route.value = route.value.filter((item) => item !== stop);
            else if (route.value.length < props.task.order.length) route.value.push(stop);
        },

        undo() {
            emit('change');
            seek();
            route.value.pop();
        },

        check() {
            const task = props.task;
            if (props.mode === 'locate') {
                if (chosen.value === task.organ.id)
                    return { ok: true, message: '找到了！' + task.organ.fact };
                if (layer.value !== task.organ.layer)
                    return {
                        ok: false,
                        message: '换到「' + layers[task.organ.layer] + '」层再找一找。'
                    };
                return {
                    ok: false,
                    message: current.value
                        ? current.value.name + '还有别的工作。' + task.organ.fact
                        : '先点一个部位。'
                };
            }
            if (props.mode === 'test') {
                if (amount.value !== task.value)
                    return {
                        ok: false,
                        message:
                            actual.value < task.target
                                ? '还没到目标，增加数量再试一次。'
                                : '超过目标了，往回调一调。'
                    };
                return {
                    ok: true,
                    message:
                        '刚刚好！' +
                        task.unit.result +
                        '是 ' +
                        actual.value +
                        ' ' +
                        task.unit.measure +
                        '。'
                };
            }
            const miss = task.order.findIndex((name, i) => route.value[i] !== name);
            if (miss >= 0)
                return {
                    ok: false,
                    message:
                        '第 ' + (miss + 1) + ' 站要去' + task.order[miss] + '。可以点已选站点撤回。'
                };
            if (matchMedia('(prefers-reduced-motion: reduce)').matches) seek(1);
            else play(2.2);
            return { ok: true, message: '顺利到站！' + task.detail };
        }
    };

    defineExpose({ check: bodyAction.check });
</script>

<style scoped lang="scss">
    @use './station';
    .station {
        .scene {
            background: radial-gradient(circle at 32% 44%, #f9ffff 0, #bde9ef 59%, #f4d3da);
            color: #295670;
            &::before {
                position: absolute;
                inset: 0;
                z-index: -1;
                content: '';
                background:
                    linear-gradient(#fff8 1px, transparent 1px),
                    linear-gradient(90deg, #fff8 1px, transparent 1px);
                background-size: 52px 52px;
            }
            .note {
                background: #fffafaed;
                .organ {
                    height: clamp(74px, 15vh, 175px);
                    display: grid;
                    place-items: center;
                    svg {
                        width: 100%;
                        height: 100%;
                        min-height: 0;
                    }
                    @media (max-width: 760px),
                        (max-height: 670px),
                        (max-width: 990px) and (min-height: 850px) {
                        display: none;
                    }
                }
            }
            .score {
                font-size: clamp(17px, 1.7vw, 27px);
                background: #ffe6de;
                padding: 6px;
                border-radius: 9px;
                text-align: center;
                font-weight: 900;
            }
        }
        .stage button.operate {
            width: 100%;
            height: 100%;
            min-height: 0;
            padding: 0;
            border: 0;
            background: transparent;
            box-shadow: none;
            display: grid;
            grid-template: minmax(0, 1fr) / minmax(0, 1fr);
            place-items: center;
            touch-action: manipulation;
            &:disabled {
                opacity: 1;
            }
            &:focus-visible {
                outline-offset: -4px;
            }
        }
        .trail {
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: space-evenly;
            height: 100%;
            max-height: 540px;
            padding: 35px 0 6px;
            width: 100%;
            position: relative;
            &::before {
                position: absolute;
                content: '';
                top: 20%;
                bottom: 11%;
                width: 12px;
                background: #e8978d;
                border-radius: 12px;
            }
            div {
                display: flex;
                align-items: center;
                gap: 12px;
                translate: var(--shift);
                background: #fffcf6;
                color: #466275;
                border-radius: 12px;
                font-weight: 800;
                width: min(72%, 320px);
                padding: clamp(2px, 1.2vh, 14px);
                font-size: clamp(14px, 1.54vw, 23px);
                border: 2px dashed #9cb8c4;
                box-shadow: 0 4px 0 #48657612;
                b {
                    width: 1.65em;
                    line-height: 1.65;
                    text-align: center;
                    background: #deeff2;
                    border-radius: 50%;
                }
                &.lit {
                    border: 2px solid #cc5b59;
                    color: #a73340;
                    background: #fff0df;
                    b {
                        background: #e06467;
                        color: white;
                    }
                }
                &.active {
                    background: #ffd566;
                }
            }
        }
        .controls.amount {
            label {
                flex: 1;
                display: flex;
                align-items: center;
                gap: 9px;
                font-weight: bold;
            }
            input {
                flex: 1;
                min-width: 0;
                accent-color: var(--accent);
                height: 36px;
            }
            button {
                flex: 0 0 44px;
                font-size: 21px;
            }
        }
        @media (max-width: 760px), (max-height: 640px) {
            .note .score {
                padding: 2px;
                font-size: 14px;
            }
            .trail div {
                padding: 3px 8px;
            }
            .controls button {
                flex: 1 1 22%;
            }
        }
        @media (max-height: 640px) {
            .trail {
                padding-top: 32px;
                div {
                    font-size: 12px;
                    padding: 1px 6px;
                }
            }
        }
    }
</style>
