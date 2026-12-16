<template>
    <!-- 观察原图或按线索找图。翻动时间轴时保留题目起点 -->
    <div v-if="task.kind === 'field'" class="field">
        <FieldScene :story="task.story" :step="preview" />
        <div class="timeline">
            <b>{{ task.story.name }}</b>
            <button
                v-for="(item, i) in task.story.steps"
                :key="i"
                :aria-label="'观察第' + (i + 1) + '幅'"
                :aria-pressed="preview === i"
                @click="preview = i"
                >{{ i + 1 }}</button
            >
            <button v-if="task.level !== 2" @click="preview = task.index">回原图</button>
        </div>
    </div>

    <!-- 点亮灯泡后看到通过木棒顶端的光线，比较木棒和影子的高度 -->
    <div v-else-if="task.kind === 'shadow'" class="shadow">
        <svg viewBox="0 0 410 222" aria-label="木棒和光屏的侧面示意图">
            <rect x="16" y="202" width="380" height="8" rx="4" fill="#99816b" />
            <path
                v-if="lit"
                :d="'M34 199L349 ' + (199 - shadowHeight * 9) + ' L349 10Z'"
                fill="#fde57877"
                stroke="#e3a23b"
                stroke-width="2"
            />
            <text x="14" y="23" fill="#334f61" font-size="16">
                {{
                    moved
                        ? '原来 ' + task.height + ' 格 → 现在 ' + shadowHeight + ' 格'
                        : task.details
                }}
            </text>
            <rect x="349" y="12" width="20" height="188" fill="white" stroke="#779dae" />
            <rect
                class="beam"
                x="349"
                :y="199 - shadowHeight * 9"
                width="20"
                :height="shadowHeight * 9"
                :fill="lit ? '#455770' : 'transparent'"
            />
            <path v-for="i in 21" :key="i" :d="'M349 ' + (208 - i * 9) + 'h27'" stroke="#7692a3" />
            <text
                v-for="i in 5"
                :key="i"
                x="381"
                :y="203 - (i - 1) * 45"
                font-size="13"
                fill="#335359"
            >
                {{ (i - 1) * 5 }}
            </text>
            <path
                :d="'M' + (34 + 315 / ratio) + ' 199v-' + task.size * 9"
                stroke="#a45921"
                stroke-width="8"
            />
            <text
                :x="34 + 315 / ratio"
                :y="183 - task.size * 9"
                text-anchor="middle"
                fill="#74441e"
                font-size="16"
            >
                木棒
            </text>
            <text x="290" y="25" font-size="17" fill="#335359">光屏</text>
            <circle
                cx="34"
                cy="199"
                r="14"
                :fill="lit ? '#ffcd2b' : '#b5cecf'"
                stroke="#d98838"
                stroke-width="3"
            />
        </svg>
        <div class="tools"
            ><button @click="lit = !lit">{{ lit ? '关灯再试' : '点亮小灯' }}</button>
            <button v-if="solved" @click="labAction.move">{{ moveLabel }}</button></div
        >
    </div>

    <!-- 两件材料逐件预测，现象用位置和文字双重表示 -->
    <div v-else-if="task.kind === 'lab'" class="lab">
        <section
            v-for="(name, i) in task.names"
            :key="name"
            :class="{ active: !solved && task.level !== 2 && i === answers.length }"
        >
            <div
                class="apparatus"
                :class="[
                    task.experiment,
                    {
                        tested: solved || i < answers.length,
                        yes: task.results[i],
                        cork: task.icons[i] === 5
                    }
                ]"
            >
                <div v-if="task.experiment === 'magnet'" class="magnet"><i>N</i><i>S</i></div>
                <div v-else-if="task.experiment === 'wire'" class="lamp">☀</div>
                <div v-else class="beaker"></div>
                <LabSample :index="task.icons[i]" />
            </div>
            <b>{{ name }}</b>
            <small>{{ labAction.resultLabel(i) }}</small>
        </section>
    </div>

    <!-- 动物可放大观察，星球插画只作辨认，不表示实际比例 -->
    <div v-else class="observe">
        <button
            class="lens"
            :class="{ zoom }"
            :aria-pressed="zoom"
            aria-label="放大或缩小插画"
            @click="zoom = !zoom"
        >
            <QuestToken :code="task.code" />
        </button>
        <small
            >{{ task.space ? '天体示意图' : '动物观察镜' }} ·
            {{ zoom ? '点图缩小' : '点图放大' }}</small
        >
    </div>
</template>
<script setup>
    import { ref, watch, computed } from 'vue';

    import LabSample from '../LabSample.vue';
    import FieldScene from './FieldScene.vue';
    import QuestToken from '../QuestToken.vue';

    import { experiments } from '@/config/materialLabs';

    const props = defineProps({
        task: { type: Object, required: true },
        answers: { type: Array, required: true },
        guide: Number
    });
    const { task } = props;
    const preview = ref(task.level === 2 ? 0 : task.index);
    const lit = ref(false);
    const zoom = ref(false);
    const moved = ref(false);
    const emit = defineEmits(['compare']);
    const solved = computed(() => props.answers.length === task.steps.length);
    const ratio = computed(() => {
        if (!moved.value) return task.ratio;
        return task.ratio === 5 ? 4 : task.ratio + 1;
    });
    const shadowHeight = computed(() => task.size * ratio.value);
    const moveLabel = computed(() => {
        if (moved.value) return '回到原位';
        return task.ratio === 5 ? '木棒远离灯' : '木棒靠近灯';
    });

    const experiment = computed(() => experiments.find((item) => item.kind === task.experiment));

    watch(
        () => props.answers.length,
        () => {
            if (task.kind === 'shadow' && solved.value) lit.value = true;
            if (task.kind !== 'field') return;
            if (!props.answers.length) {
                preview.value = task.index;
                return;
            }
            preview.value = task.story.steps.findIndex(
                (item) => item.name === props.answers.at(-1)
            );
        }
    );
    watch(
        () => props.guide,
        (guide) => {
            if (!guide) return;
            if (task.kind === 'shadow') lit.value = true;
            if (task.kind === 'field' && !props.answers.length) preview.value = task.index;
        }
    );

    const labAction = {
        move() {
            lit.value = true;
            moved.value = !moved.value;
            if (!moved.value) {
                emit('compare', '');
                return;
            }
            const change =
                ratio.value > task.ratio ? '靠近小灯，影子变高了' : '远离小灯，影子变矮了';
            emit(
                'compare',
                '木棒' + change + '。' + task.height + ' 格变成了 ' + shadowHeight.value + ' 格。'
            );
        },

        resultLabel(i) {
            if (solved.value || i < props.answers.length)
                return experiment.value.options[Number(!task.results[i])];
            return experiment.value.name + ' · 待预测';
        }
    };
</script>
<style scoped lang="scss">
    .field,
    .observe,
    .shadow {
        display: grid;
        width: 99%;
        height: 96%;
        place-items: center;
        grid-template: minmax(0, 1fr) auto/minmax(0, 1fr);
        gap: 1.5cqh;
        > svg {
            width: 96%;
            height: 100%;
            max-width: 142cqh;
            border-radius: 16px;
            overflow: hidden;
        }
        button {
            min-height: clamp(22px, 10cqh, 43px);
            font-size: clamp(12px, 5cqh, 18px);
            padding: 2px clamp(5px, 2cqw, 16px);
        }
    }
    .shadow .tools {
        display: flex;
        gap: 1cqw;
    }
    .field {
        .timeline {
            display: flex;
            align-items: center;
            gap: 1cqw;
            b {
                font-size: clamp(12px, 3.75cqw, 20px);
            }
        }
    }
    .observe {
        .lens {
            width: min(78cqw, 76cqh);
            height: min(78cqw, 76cqh);
            padding: 0;
            border-radius: 50%;
            overflow: hidden;
            border: 5px solid #ffffffc7;
            background: radial-gradient(#fff, #f4faff);
            box-shadow:
                0 5px 0 #396c8e42,
                0 9px 24px #37588214;
            .token {
                width: 100%;
                height: 100%;
            }
            &.zoom .token {
                transform: scale(1.52);
            }
        }
        small {
            font-size: clamp(12px, 5cqh, 20px);
        }
    }
    .lab {
        display: flex;
        justify-content: space-evenly;
        align-items: center;
        gap: 2cqw;
        width: 98%;
        height: 98%;
        section {
            display: grid;
            justify-items: center;
            grid-template: minmax(0, 1fr) auto auto / minmax(0, 1fr);
            padding: 2cqh 1cqw 1cqh;
            border-radius: 24px;
            width: min(46cqw, 70cqh);
            height: 94%;
            background: #ffffffa3;
            border: 2px solid #fff;
            &.active {
                border-color: #e7ab46;
            }
            b {
                font-size: clamp(14px, min(6cqw, 8cqh), 30px);
            }
            small {
                font-size: clamp(12px, min(5cqw, 6cqh), 22px);
            }
        }
        .apparatus {
            position: relative;
            display: flex;
            align-items: center;
            justify-content: center;
            width: 100%;
            height: 100%;
            .sample-icon {
                position: absolute;
                width: min(29cqw, 30cqh);
                height: min(29cqw, 30cqh);
                transform: translateY(-40%);
            }
            .beaker {
                position: absolute;
                bottom: 6%;
                width: 84%;
                height: 46%;
                border: 3px solid #558bb4;
                border-top: none;
                border-radius: 0 0 20% 20%;
                background: linear-gradient(white 14%, #74ceed99 14%);
            }
            .magnet {
                position: absolute;
                top: 0;
                display: flex;
                color: white;
                font-size: min(6cqw, 9cqh);
                i {
                    padding: 0 1em;
                    background: #d04b39;
                    border-radius: 8px 0 0 8px;
                }
                i + i {
                    background: #396eb8;
                    border-radius: 0 8px 8px 0;
                }
            }
            .lamp {
                position: absolute;
                top: 0;
                display: grid;
                place-items: center;
                line-height: 1;
                color: #6f808d;
                font-size: min(16cqw, 23cqh);
            }
            &:is(.magnet, .wire) .sample-icon {
                transform: translateY(54%);
            }
            &.tested {
                &.float .sample-icon,
                &.mix .sample-icon {
                    transform: translateY(55%) scale(0.75);
                }
                &.mix.cork .sample-icon,
                &.float.yes .sample-icon {
                    transform: translateY(21%) scale(0.75);
                }
                &.mix.yes .sample-icon {
                    transform: translateY(58%) scale(0.1);
                    opacity: 0.06;
                }
                &.magnet.yes .sample-icon {
                    transform: translateY(-21%) scale(0.9);
                }
                &.wire.yes .lamp {
                    color: #fc9b18;
                    text-shadow: 0 0 12px #ffca28;
                }
            }
        }
    }
    @media (prefers-reduced-motion: no-preference) {
        .token,
        .apparatus .sample-icon {
            transition:
                transform 0.55s ease,
                opacity 0.55s ease;
        }
        .beam {
            transition:
                fill 0.35s,
                y 0.35s,
                height 0.35s;
        }
    }
</style>
