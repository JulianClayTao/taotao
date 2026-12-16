<template>
    <!-- 题图和操作分开，换题时重建本轮临时状态 -->
    <article class="task" :class="['task-' + id, task.type]">
        <h2>{{ task.prompt }}</h2>
        <div class="scene" :class="{ cleared: solved }">
            <template v-if="task.growth">
                <svg
                    v-if="!task.cover || solved"
                    class="story"
                    viewBox="0 0 256 128"
                    aria-hidden="true"
                    stroke-linecap="round"
                    stroke-linejoin="round"
                >
                    <StoryScene
                        :story="natureStories[task.growth.chapter]"
                        :step="solved ? task.growth.next : task.growth.current"
                    />
                </svg>
                <div v-else class="mystery">?</div>
                <strong class="caption">{{
                    task.growth.current === task.growth.next
                        ? '看一看'
                        : natureStories[task.growth.chapter].title
                }}</strong>
            </template>
            <template v-else-if="task.type === 'memory'">
                <div class="row">
                    <div v-for="(card, i) in task.shown" :key="i" class="card">
                        <QuestToken
                            v-if="studying || chosen[i]"
                            :code="studying ? card : chosen[i]"
                        />
                        <b v-else>{{ i + 1 }}</b>
                    </div>
                </div>
                <button v-if="!solved" class="sunny" @click="playAction.study">{{
                    studying ? '记好了，开始找' : '再看一次'
                }}</button>
            </template>

            <!-- 计数、增减和补齐用三种水果操作演示 -->
            <template v-else-if="id === 'fruit'">
                <strong v-if="task.caption" class="caption">{{ task.caption }}</strong>
                <div class="orchard" :class="{ lots: task.total > 10 }">
                    <template v-if="task.type === 'count'">
                        <button
                            v-for="n in task.total"
                            :key="n"
                            :aria-label="'第 ' + n + ' 个水果'"
                            :disabled="solved"
                            @click="playAction.count(n)"
                        >
                            <MarketFruit :kind="task.kind" /><b v-if="chosen.includes(n)">{{
                                chosen.indexOf(n) + 1
                            }}</b>
                        </button>
                    </template>
                    <template v-else-if="task.type === 'basket'">
                        <button
                            v-for="n in task.total"
                            :key="n"
                            :aria-label="'第 ' + n + ' 格'"
                            :disabled="solved || n <= initial"
                            :aria-pressed="chosen.includes(n)"
                            @click="playAction.toggle(n)"
                        >
                            <MarketFruit
                                v-if="n <= initial || chosen.includes(n)"
                                :kind="task.kind"
                            />
                            <b v-else>＋</b>
                        </button>
                    </template>
                    <template v-else>
                        <span
                            v-for="n in task.total + (task.adding ? task.change : 0)"
                            :key="n"
                            :class="{
                                removed: !task.adding && n > task.total - task.change,
                                extra: n > task.total
                            }"
                            ><MarketFruit :kind="task.kind"
                        /></span>
                    </template>
                </div>
            </template>

            <!-- 模拟三原色光叠加，预测题先隐藏混色结果 -->
            <template v-else-if="id === 'lamp'">
                <LightStage :lights="lights" :hidden="hidden" />
            </template>
            <template v-else-if="id === 'time'">
                <QuestToken
                    code="clock"
                    :time="time"
                    :aria-label="clockText(time)"
                    aria-hidden="false"
                    role="img"
                />
                <strong v-if="task.type === 'clock'" class="caption">{{ clockText(time) }}</strong>
            </template>

            <!-- 观察动物、星球、字卡和水彩诗画 -->
            <template v-else>
                <div v-if="task.cover && !solved" class="mystery">?</div>
                <QuestToken
                    v-else
                    :code="task.art"
                    :class="{ shade: task.silhouette && !solved }"
                />
                <strong v-if="task.caption" class="caption">{{ task.caption }}</strong>
                <small v-if="id === 'space'">{{
                    task.cover && !solved ? '猜猜我是谁' : '天体示意图'
                }}</small>
                <div v-if="task.type === 'order'" class="parts">
                    <span v-for="(part, i) in task.answer" :key="i">{{ chosen[i] || '？' }}</span>
                </div>
            </template>
        </div>

        <!-- 答案区高度预留，答对时不自动跳题 -->
        <div class="controls" :class="{ tiles: task.type === 'memory', pictures: id === 'zoo' }">
            <template v-if="task.type === 'clock'">
                <button
                    v-for="delta in [-60, 60, -5, 5]"
                    :key="delta"
                    :disabled="solved"
                    @click="time = (time + delta + 720) % 720"
                    >{{ delta > 0 ? '＋' : '−'
                    }}{{ Math.abs(delta) === 60 ? '1时' : '5分' }}</button
                >
                <button class="sunny" :disabled="solved" @click="playAction.verify(time)"
                    >对表</button
                >
            </template>
            <template v-else-if="task.type === 'lamp'">
                <button
                    v-for="light in lamps"
                    :key="light"
                    :aria-pressed="Boolean(lights & light)"
                    :disabled="solved"
                    @click="lights = lights ^ light"
                    ><i :style="{ background: colors[light] }"></i>{{ lightNames[light] }}</button
                >
                <button class="sunny" :disabled="solved" @click="playAction.verify(lights)"
                    >试一试</button
                >
            </template>
            <button
                v-else-if="task.type === 'basket'"
                :disabled="solved"
                class="sunny"
                @click="playAction.verify(chosen.length)"
                >装好了 · 加了 {{ chosen.length }} 个</button
            >
            <p v-else-if="task.type === 'count'">已点亮 {{ chosen.length }} 个</p>
            <p v-else-if="studying">看清顺序，记好再开始。</p>
            <template v-else>
                <button
                    v-for="(choice, i) in task.choices"
                    :key="i"
                    :class="{ wrong: wrong === i, good: solved && choice === task.answer }"
                    :disabled="solved || used.includes(i)"
                    :aria-label="
                        task.type === 'memory' ? animals[Number(choice.slice(1))][0] : choice
                    "
                    @click="playAction.pick(choice, i)"
                >
                    <QuestToken v-if="task.type === 'memory'" :code="choice" />
                    <QuestToken
                        v-if="id === 'zoo'"
                        :code="'a' + animals.findIndex((row) => row[0] === choice)"
                    />
                    <span v-if="task.type !== 'memory'">{{ choice }}</span>
                </button>
            </template>
        </div>
    </article>
</template>
<script setup>
    import { ref, computed } from 'vue';

    import LightStage from './LightStage.vue';
    import QuestToken from './QuestToken.vue';
    import StoryScene from './StoryScene.vue';
    import MarketFruit from './MarketFruit.vue';

    import { lamps, colors, lightNames } from '@/config/lightLab';
    import { animals } from '@/config/discovery';
    import { natureStories } from '@/config/natureStories';
    import { clockText } from '@/utils/learning/mission';

    const props = defineProps({
        task: { type: Object, required: true },
        id: { type: String, required: true },
        solved: Boolean
    });
    const chosen = ref([]);
    const used = ref([]);
    const wrong = ref(-1);
    const studying = ref(props.task.type === 'memory');
    const time = ref(props.task.time);
    const lights = ref(props.task.start ?? 7 - (props.task.blocked ?? 0));
    const emit = defineEmits(['result', 'count']);
    const initial = computed(() => props.task.total - props.task.answer);
    const hidden = computed(() => props.task.type === 'shadow' && !props.solved);
    const playAction = {
        verify(value) {
            if (!props.solved) emit('result', value === props.task.answer);
        },

        pick(choice, i) {
            if (props.solved || used.value.includes(i)) return;
            const answer = props.task.answer;
            wrong.value = -1;
            if (!Array.isArray(answer)) {
                if (choice !== answer) wrong.value = i;
                playAction.verify(choice);
                return;
            }
            if (choice !== answer[chosen.value.length]) {
                wrong.value = i;
                emit('result', false);
                return;
            }
            chosen.value.push(choice);
            used.value.push(i);
            if (chosen.value.length === answer.length) emit('result', true);
        },

        study() {
            studying.value = !studying.value;
            chosen.value = [];
            used.value = [];
            wrong.value = -1;
        },

        count(n) {
            if (props.solved || chosen.value.includes(n)) return;
            chosen.value.push(n);
            emit('count', chosen.value.length);
            if (chosen.value.length === props.task.answer) emit('result', true);
        },

        toggle(n) {
            if (props.solved || n <= initial.value) return;
            if (chosen.value.includes(n)) chosen.value = chosen.value.filter((item) => item !== n);
            else chosen.value.push(n);
        }
    };
</script>
<style scoped lang="scss">
    .task {
        height: 100%;
        display: grid;
        grid-template-rows: auto minmax(0, 1fr) auto;
        gap: var(--gap);
        h2 {
            font-size: clamp(20px, 2.1vw, 34px);
            text-align: center;
            line-height: 1.35;
        }
        .scene {
            container-type: size;
            display: flex;
            align-items: center;
            justify-content: center;
            flex-direction: column;
            position: relative;
            gap: min(10px, 2cqw);
            background: #73c8f3 url('@/assets/learning/hills.webp') center / cover;
            border-radius: calc(var(--curve) * 0.75);
            overflow: hidden;
            .story {
                width: min(96%, 145cqh);
                border-radius: 22px;
                box-shadow: 0 6px #49676129;
            }
            > .token,
            .mystery {
                width: min(68cqh, 75cqw);
                border-radius: 25%;
                background: white;
                padding: 1.6cqh;
                box-shadow: 0 6px 0 #30436222;
            }
            .shade {
                filter: contrast(1.6) grayscale(1);
                background: #fff;
                :deep(image) {
                    filter: grayscale(1) brightness(0.55) contrast(4);
                }
                :deep(svg) {
                    filter: contrast(4);
                }
            }
            .mystery {
                aspect-ratio: 1;
                display: grid;
                place-items: center;
                font: bold min(50cqh, 42cqw)/1 var(--type);
                color: var(--accent);
            }
            .caption,
            .parts span,
            small {
                padding: 5px 14px;
                background: #fffae7;
                color: #473a38;
                border-radius: 16px;
                font-size: clamp(16px, min(8cqh, 6cqw), 40px);
            }
            small {
                font-size: 12px;
            }
            .parts,
            .row {
                display: flex;
                align-items: center;
                justify-content: center;
                gap: 1cqw;
            }
            .parts span {
                color: var(--accent);
                min-width: 10cqw;
                text-align: center;
                background: white;
            }
            .row {
                width: 95%;
            }
            .card {
                flex: 1;
                max-width: min(44cqh, 23cqw);
                border-radius: 16%;
                background: white;
                display: grid;
                place-items: center;
                aspect-ratio: 1;
                box-shadow: 0 4px 0 #4c613e33;
                overflow: hidden;
                .token {
                    width: 100%;
                }
                b {
                    font-size: min(8cqw, 24cqh);
                    color: #cc9c54;
                }
            }
        }
        &.order .scene > .token {
            width: min(52cqh, 63cqw);
        }
        &.task-poem .scene {
            background: linear-gradient(120deg, #faf1d6, #e8f0dc);
            .token {
                border-radius: 12%;
                padding: 0;
            }
        }
        &.task-space .scene,
        &.task-lamp .scene {
            background:
                radial-gradient(circle at 19% 35%, #edf3ff 1px, transparent 2px) 0 0/91px 75px,
                radial-gradient(circle at 45% 50%, #f4d484 1px, transparent 2px) 0 0/137px 123px,
                radial-gradient(ellipse at 70% 108%, #4867ae, #302d67 54%, #12193a);
            > .token {
                background: transparent;
                box-shadow: none;
            }
            small {
                background: #15133166;
                color: #dedff3;
            }
        }
        &.task-space .scene .mystery {
            color: #ffdb73;
            background: #ffffff22;
        }
        &.task-time .scene > .token {
            background: none;
            box-shadow: none;
            width: min(75cqw, 76cqh);
            padding: 0;
        }
        &.task-time.pick .scene > .token {
            width: min(85cqw, 91cqh);
        }
        .orchard {
            display: flex;
            flex-wrap: wrap;
            align-items: center;
            justify-content: center;
            gap: min(1cqw, 1cqh);
            width: 95%;
            max-width: 180cqh;
            &:has(> :nth-child(6)) {
                display: grid;
                grid-template-columns: repeat(5, minmax(0, 1fr));
                justify-items: center;
            }
            > span,
            > button {
                position: relative;
                display: grid;
                place-items: center;
                width: min(100%, 16cqw, 32cqh);
                aspect-ratio: 1;
                min-height: 0;
                padding: 0;
                background: #ffffffe8;
                border-radius: 25%;
                font-size: clamp(17px, 5cqw, 45px);
                color: var(--accent);
                svg {
                    width: 96%;
                    height: 96%;
                }
                b {
                    position: absolute;
                }
                svg + b {
                    inset: auto 1% 0 auto;
                    color: white;
                    background: var(--accent);
                    padding: 0 0.3em;
                    border-radius: 1em;
                    font-size: min(6cqw, 10cqh);
                }
                &:disabled {
                    opacity: 1;
                }
                &.removed::after {
                    content: '';
                    position: absolute;
                    background: #ac3f34;
                    width: 100%;
                    height: 6%;
                    border-radius: 2em;
                    transform: rotate(-45deg);
                }
                &.extra {
                    background: #ffed9b;
                }
            }
            &.lots {
                max-width: 108cqh;
                button {
                    width: min(100%, 15cqw, 18cqh);
                }
            }
        }
        .controls {
            display: flex;
            align-items: stretch;
            justify-content: center;
            gap: var(--gap);
            min-width: 0;
            p {
                font-weight: 700;
                align-self: center;
            }
            button {
                display: flex;
                align-items: center;
                justify-content: center;
                gap: 5px;
                flex: 1;
                min-width: 0;
                padding: 5px;
                font-size: clamp(17px, 2vw, 28px);
                min-height: clamp(46px, 8vh, 76px);
                &.wrong {
                    background: #ffebce;
                    color: #843901;
                    border-color: #f6a037;
                }
                &.good {
                    background: #cef4d2;
                    border-color: #319e6b;
                    color: #225745;
                }
                .token {
                    width: min(100%, 9vh, 102px);
                }
                i {
                    width: 1em;
                    height: 1em;
                    border-radius: 50%;
                }
            }
            &.tiles button,
            &.pictures button {
                background: white;
                &.wrong {
                    box-shadow: inset 0 0 0 3px #f59632;
                }
            }
        }
        @media (prefers-reduced-motion: no-preference) {
            .cleared > .token {
                animation: happy 0.45s ease-in-out;
            }
        }
        @media (max-width: 900px), (max-height: 580px) {
            h2 {
                font-size: clamp(16px, 3.8vw, 21px);
            }
            .controls {
                gap: 5px;
                button {
                    font-size: 16px;
                    gap: 2px;
                    padding: 4px 1px;
                    min-height: 38px;
                }
                &.pictures button {
                    flex-direction: column;
                    font-size: 14px;
                    .token {
                        width: min(85%, 7vh);
                    }
                }
            }
            .scene {
                gap: 4px;
                .caption,
                .parts span {
                    font-size: 16px;
                    padding: 3px 10px;
                }
            }
        }
        @media (max-width: 550px) {
            &.task-poem.pick .controls {
                display: grid;
                grid-template-columns: repeat(2, minmax(0, 1fr));
                button:last-child:nth-child(3) {
                    grid-column: 1/-1;
                }
            }
            .controls button {
                font-size: 14px;
            }
        }
        @media (max-height: 520px) and (orientation: landscape) {
            .scene {
                flex-direction: row;
                > .token,
                .mystery {
                    width: min(80cqh, 43cqw);
                }
                .parts {
                    flex-wrap: wrap;
                }
                .caption {
                    padding: 4px 6px;
                }
            }
            &.order .scene {
                flex-wrap: wrap;
                align-content: center;
                .parts {
                    width: 100%;
                }
            }
            &.task-fruit .scene,
            &.task-memory .scene {
                flex-direction: column;
            }
            .controls.pictures button {
                flex-direction: row;
            }
        }
    }
    @keyframes happy {
        50% {
            transform: translateY(-5%) rotate(-4deg);
        }
    }
</style>
