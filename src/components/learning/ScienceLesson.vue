<template>
    <LessonFrame :temporary="!saved" class="science" title="小小科普馆" tools-label="探索清单">
        <!-- 观察、预测和自由操作 -->
        <template #settings>
            <div class="routes" role="group" aria-label="科普主题">
                <button
                    v-for="(name, i) in topics"
                    :key="name"
                    :aria-pressed="tab === i"
                    @click="labAction.switchTo(i)"
                    >{{ name }}</button
                >
            </div>
        </template>

        <!-- 材料预测、电路挑战、图鉴猜谜和自由探索 -->
        <MaterialLab
            v-if="experiment"
            :key="section.at + '-' + book.active"
            :group="experiment"
            :item="experiment.items[position]"
            :can-speak="canSpeak"
            @earn="progressAction.earn()"
            @retry="progressAction.retry()"
            @next="labAction.nextSample"
            @speak="voiceAction.play"
            @stop="voiceAction.stop"
        />
        <CircuitLab
            v-else-if="tab === 5"
            :key="position"
            :task="circuits[position]"
            :can-speak="canSpeak"
            @earn="progressAction.earn()"
            @retry="progressAction.retry()"
            @next="labAction.circuit((position + 1) % circuits.length)"
            @speak="voiceAction.play"
            @stop="voiceAction.stop"
        />
        <QuestTask
            v-else-if="quiz"
            :key="task.art + '-' + difficulty"
            :id="routes[tab]"
            :task="task"
            :solved="solved"
            @result="labAction.check"
        />
        <article v-else class="lab">
            <header
                ><h2>{{ title }}</h2
                ><button v-if="canSpeak" @click="voiceAction.play(title + '。' + note)"
                    ><el-icon><Headset /></el-icon> 听讲解</button
                ></header
            >
            <div class="window" :class="{ dark: tab === 1 || tab === 2 }">
                <template v-if="tab === 0">
                    <QuestToken :code="'a' + position" :key="position" />
                </template>
                <template v-else-if="tab === 1">
                    <QuestToken :code="'s' + position" :key="position" />
                    <small>天体示意图 · 大小和颜色仅供辨认</small>
                </template>
                <LightStage v-else-if="tab === 2" :lights="lights" />
                <svg
                    v-else-if="tab === 3"
                    class="shadow"
                    viewBox="0 0 320 198"
                    role="img"
                    :aria-label="note"
                >
                    <rect width="320" height="198" fill="#203558" />
                    <path fill="#f9d57c" opacity=".5" d="M24 99L286 0V198Z" />
                    <path fill="#ffe697" d="M24 99L286 15V183Z" />
                    <rect x="284" width="12" height="198" rx="5" fill="#fff9d0" />
                    <path
                        :d="`M${distance} 84L290 ${99 - shadow}V${99 + shadow}L${distance} 114Z`"
                        fill="#37466b"
                    />
                    <rect x="284" :y="99 - shadow" width="12" :height="2 * shadow" fill="#121f3f" />
                    <rect :x="distance - 2" y="99" width="4" height="99" fill="#775140" />
                    <circle :cx="distance" cy="99" r="15" fill="#fc714e" />
                    <path
                        :d="`M${distance - 10} 96q1 -6 8 -7`"
                        fill="none"
                        stroke="#ffbd90"
                        stroke-width="3"
                        stroke-linecap="round"
                    />
                    <circle cx="24" cy="99" r="10" fill="#fff" />
                    <g fill="#fff" font-size="11" font-weight="700" text-anchor="middle">
                        <text x="25" y="76">小灯</text>
                        <text :x="distance" y="36">圆片</text>
                        <text x="275" y="191">屏幕</text>
                    </g>
                </svg>
                <template v-else>
                    <QuestToken code="clock" :time="minutes" />
                </template>
            </div>
            <p role="status">{{ speechError || note }}</p>
            <footer>
                <template v-if="tab < 2">
                    <button @click="labAction.step(-1)">上一个</button>
                    <strong>{{ position + 1 }} / {{ deck.length }}</strong>
                    <button @click="labAction.step(1)">下一个</button>
                </template>
                <template v-else-if="tab === 2">
                    <button
                        v-for="bit in lamps"
                        :key="bit"
                        :aria-pressed="Boolean(bit & lights)"
                        @click="lights ^= bit"
                        ><i :style="{ background: colors[bit] }"></i>{{ lightNames[bit] }}</button
                    >
                    <button @click="lights = 0">关灯</button>
                </template>
                <template v-else-if="tab === 3">
                    <span>靠近灯</span
                    ><input
                        v-model.number="distance"
                        type="range"
                        min="82"
                        max="242"
                        step="2"
                        aria-label="移动圆片"
                    /><span>靠近屏幕</span>
                </template>
                <template v-else>
                    <button
                        v-for="delta in [-60, -5, 5, 60]"
                        :key="delta"
                        @click="minutes = (minutes + delta + 720) % 720"
                        >{{ delta > 0 ? '＋' : '−'
                        }}{{ Math.abs(delta) === 60 ? '1时' : '5分' }}</button
                    >
                </template>
            </footer>
        </article>

        <!-- 选图和实验预设都能反复操作 -->
        <template #tools>
            <section v-if="experiment" class="materials">
                <h2
                    >材料实验室
                    <small>★ {{ section.stars.length }} / {{ experiment.items.length }}</small></h2
                >
                <div class="kinds" role="group" aria-label="实验类别">
                    <button
                        v-for="entry in experiments"
                        :key="entry.kind"
                        :aria-pressed="experiment === entry"
                        @click="labAction.pickLab(entry)"
                        >{{ entry.name }}</button
                    >
                </div>
                <div class="objects">
                    <button
                        v-for="entry in experiment.items"
                        :key="entry.icon"
                        :aria-label="samples[entry.icon]"
                        :aria-pressed="samples[entry.icon] === section.at"
                        @click="labAction.pickLab(experiment, entry)"
                    >
                        <LabSample :index="entry.icon" />{{ samples[entry.icon]
                        }}<span
                            v-if="section.stars.includes(samples[entry.icon])"
                            aria-hidden="true"
                            >★</span
                        >
                    </button></div
                >
                <p>{{ speechError || experiment.tip }}</p>
            </section>
            <section v-else-if="tab === 5" class="wiring">
                <h2>小灯实验室 ★ {{ section.stars.length }} / {{ circuits.length }}</h2>
                <div>
                    <button
                        v-for="(item, i) in circuits"
                        :key="item.name"
                        :aria-pressed="i === position"
                        @click="labAction.circuit(i)"
                        >{{ item.name
                        }}<span v-if="section.stars.includes(item.name)"> ✓</span></button
                    >
                </div>
                <p>{{ speechError || '点开关，顺着金色的线找一找完整的回路。' }}</p>
            </section>
            <section v-else-if="quiz" class="detective">
                <div class="difficulty" role="group" aria-label="猜谜难度">
                    <button
                        v-for="(name, i) in tiers"
                        :key="name"
                        :aria-pressed="difficulty === i"
                        @click="labAction.challenge(i)"
                        >{{ name }}</button
                    >
                </div>
                <div class="brief">
                    <h2
                        >{{ solved ? '猜对啦' : topics[tab] + '小侦探' }}
                        <span>★ {{ section.stars.length }} / {{ deck.length }}</span></h2
                    >
                    <p role="status">{{ speechError || clue }}</p>
                </div>
                <div class="tools">
                    <button @click="labAction.switchTo(tab)">看图鉴</button>
                    <button
                        v-if="canSpeak"
                        @click="voiceAction.play(solved ? task.fact : task.prompt + '。' + clue)"
                        >听一听</button
                    >
                    <button class="sunny" @click="labAction.advance()">{{
                        solved ? '下一题' : '换一题'
                    }}</button>
                </div>
            </section>
            <section v-else class="catalog">
                <h2>{{ tab < 2 ? '探索图鉴' : '试试看' }}</h2>
                <div v-if="tab < 2" class="grid">
                    <button
                        v-for="(item, i) in deck"
                        :key="item[0]"
                        :aria-pressed="position === i"
                        @click="labAction.show(i)"
                    >
                        <QuestToken :code="(tab ? 's' : 'a') + i" />{{ item[0] }}
                    </button>
                </div>
                <div v-else class="recipes">
                    <button
                        v-for="[label, value] in presets[tab - 2]"
                        :key="label"
                        @click="labAction.set(value)"
                        >{{ label }}</button
                    >
                </div>
                <div class="tools">
                    <button v-if="tab < 2" class="sunny" @click="labAction.challenge(0)"
                        >猜一猜</button
                    >
                    <button :class="{ sunny: tab >= 2 }" @click="labAction.play"
                        >去闯关 · {{ islands[target].short }} →</button
                    >
                </div>
            </section>
        </template>
    </LessonFrame>
</template>
<script setup>
    import { ref, watch, computed, shallowRef } from 'vue';
    import { useRouter } from 'vue-router';
    import { Headset } from '@element-plus/icons-vue';

    import LabSample from './LabSample.vue';
    import QuestTask from './QuestTask.vue';
    import CircuitLab from './CircuitLab.vue';
    import LightStage from './LightStage.vue';
    import QuestToken from './QuestToken.vue';
    import LessonFrame from './LessonFrame.vue';
    import MaterialLab from './MaterialLab.vue';

    import { circuits } from '@/config/circuits';
    import { lamps, colors, lightNames } from '@/config/lightLab';
    import { islands } from '@/config/adventure';
    import { sky, animals } from '@/config/discovery';
    import { samples, experiments } from '@/config/materialLabs';
    import { shuffled } from '@/utils/games/session';
    import { useLessonVoice } from '@/hooks/useLessonVoice';
    import { clockText, discovery } from '@/utils/learning/mission';
    import { useLessonProgress } from '@/hooks/useLessonProgress';

    const topics = ['动物', '太空', '混光', '影子', '时间', '电路', '材料'];
    const routes = ['zoo', 'space', 'lamp', 'lamp', 'time'];
    const tiers = ['看图', '线索', '推理'];
    const presets = [
        [
            ['红光和绿光', 3],
            ['红光和蓝光', 5],
            ['绿光和蓝光', 6],
            ['三盏一起开', 7]
        ],
        [
            ['靠近小灯', 82],
            ['放在中间', 156],
            ['靠近屏幕', 242]
        ],
        [
            ['早上起床', 420],
            ['吃午饭', 0],
            ['下午放学', 270],
            ['睡前故事', 495]
        ]
    ];
    const chapters = [animals, sky].flatMap((items, i) => {
        const keys = items.map((item) => item[0]);
        return ['', ...tiers].map((name) => ({ id: topics[i] + name, keys }));
    });
    chapters.push({ id: topics[5], keys: circuits.map((item) => item.name) });
    for (const group of experiments) {
        chapters.push({
            id: topics[6] + group.kind,
            keys: group.items.map(({ icon }) => samples[icon])
        });
    }
    const router = useRouter();
    const { book, section, position, saved, progressAction } = useLessonProgress(
        'science',
        chapters
    );
    const tab = ref(topics.findIndex((name) => book.active.startsWith(name)));
    const lastLab = shallowRef(
        experiments.find((entry) => book.active === topics[6] + entry.kind) || experiments[0]
    );
    const solved = ref(false);
    const missed = ref(false);
    const lights = ref(3);
    const distance = ref(156);
    const minutes = ref(420);
    const { canSpeak, speechError, voiceAction } = useLessonVoice();
    const experiment = computed(() => (tab.value === 6 ? lastLab.value : null));
    const target = computed(() => islands.findIndex((item) => item.id === routes[tab.value]));
    const deck = computed(() => (tab.value === 0 ? animals : sky));
    const difficulty = computed(() =>
        tiers.findIndex((name) => book.active === topics[tab.value] + name)
    );
    const quiz = computed(() => difficulty.value >= 0);
    const task = computed(() => {
        if (!quiz.value) return null;
        return discovery(routes[tab.value], difficulty.value, position.value);
    });
    const clue = computed(() => {
        if (solved.value) return task.value.fact;
        if (missed.value) return '再试试。' + task.value.hint;
        if (difficulty.value === 0) return '看看轮廓和形状，选出对应的名字。';
        return '读一读线索，选出最符合的答案。';
    });
    // 固定光源和屏幕，使用相似三角形求出投在屏幕上的影子半高。
    const shadow = computed(() => (15 * (290 - 24)) / (distance.value - 24));
    const title = computed(() => {
        if (tab.value < 2) return deck.value[position.value][0];
        if (tab.value === 2) return '彩光实验室';
        if (tab.value === 3) return '会变的影子';
        return '现在是' + clockText(minutes.value);
    });
    const note = computed(() => {
        if (tab.value < 2) {
            const row = deck.value[position.value];
            return row[tab.value === 0 ? 3 : 4];
        }
        if (tab.value === 2) {
            if (!lights.value) return '点一盏灯，再试试两盏灯一起开。这里混合的是光。';
            const mix = lamps.filter((bit) => lights.value & bit).map((bit) => lightNames[bit]);
            if (mix.length === 1) return '现在只有' + mix[0] + '。再开一盏，光斑会变成什么颜色？';
            return mix.join('、') + '叠在一起变成' + lightNames[lights.value] + '。试试关掉一盏。';
        }
        if (tab.value === 3)
            return (
                '拖动滑杆。圆片离灯越近，屏幕上的影子越大。现在影子约是圆片高度的 ' +
                (shadow.value / 15).toFixed(1) +
                ' 倍。'
            );
        return '短针指小时，长针指分钟。长针走完一圈，短针刚好走一大格。';
    });
    watch([tab, position, lights, minutes, distance], voiceAction.stop);

    const labAction = {
        pickLab(group, item) {
            voiceAction.stop();
            lastLab.value = group;
            progressAction.open(topics[6] + group.kind, item ? samples[item.icon] : undefined);
        },

        nextSample() {
            const items = experiment.value.items;
            labAction.pickLab(experiment.value, items[(position.value + 1) % items.length]);
        },

        circuit(index) {
            voiceAction.stop();
            progressAction.open(topics[5], circuits[index].name);
        },

        switchTo(i) {
            voiceAction.stop();
            if (i < 2) {
                const at =
                    tab.value === i && quiz.value && solved.value ? section.value.at : undefined;
                progressAction.open(topics[i], at);
            }
            if (i === 5) progressAction.open(topics[i]);
            if (i === 6) labAction.pickLab(lastLab.value);
            tab.value = i;
        },

        show(index) {
            voiceAction.stop();
            solved.value = false;
            missed.value = false;
            progressAction.open(book.active, deck.value[index][0]);
        },

        challenge(i) {
            const id = topics[tab.value] + tiers[i];
            if (book.active === id) return;
            progressAction.open(id);
            labAction.advance(true);
        },

        advance(begin = false) {
            const others = shuffled(
                deck.value.map((_, i) => i).filter((i) => begin || i !== position.value)
            );
            const fresh = others.find((i) => !section.value.stars.includes(deck.value[i][0]));
            labAction.show(fresh ?? others[0]);
        },

        check(correct) {
            solved.value = correct;
            missed.value = !correct;
            if (correct) progressAction.earn();
            else progressAction.retry();
            voiceAction.play(clue.value);
        },

        step(delta) {
            const size = deck.value.length;
            labAction.show((position.value + delta + size) % size);
        },

        set(value) {
            if (tab.value === 2) lights.value = value;
            else if (tab.value === 3) distance.value = value;
            else minutes.value = value;
        },

        play() {
            router.push({ name: 'adventure', query: { island: routes[tab.value] } });
        }
    };
</script>
<style scoped lang="scss">
    .school.science {
        --wash: #f9f0e5;
        --tint: #ebe5ff;
        --accent: #654ca4;
        --ink: #3c3961;
        .materials {
            height: 100%;
            display: grid;
            grid-template-rows: auto auto minmax(0, 1fr) auto;
            gap: var(--gap);
            h2 {
                display: flex;
                align-items: center;
                justify-content: space-between;
                small {
                    font-size: 16px;
                    color: #965007;
                }
            }
            .kinds,
            .objects {
                display: grid;
                gap: 6px;
                grid-template-columns: repeat(4, minmax(0, 1fr));
            }
            button {
                padding: 3px;
                font-size: clamp(14px, 1.3vw, 19px);
            }
            .objects {
                grid-template-columns: repeat(2, minmax(0, 1fr));
                grid-template-rows: repeat(4, minmax(0, 1fr));
                button {
                    display: flex;
                    flex-direction: column;
                    justify-content: center;
                    align-items: center;
                    position: relative;
                    min-height: 0;
                    gap: 2px;
                    span {
                        position: absolute;
                        right: 3px;
                        top: 0;
                        color: #f8ac20;
                        text-shadow: 0 1px 2px #924015;
                    }
                    svg {
                        height: 70%;
                        min-height: 0;
                        width: auto;
                        aspect-ratio: 1;
                        max-width: 100%;
                    }
                }
            }
            p {
                font-size: 15px;
                line-height: 1.5;
            }
            @media (max-width: 760px) and (min-height: 521px), (max-width: 480px) {
                grid-template-rows: auto auto auto;
                .objects {
                    grid-template-columns: repeat(4, minmax(0, 1fr));
                    grid-template-rows: repeat(2, clamp(52px, 8.5vh, 82px));
                    button {
                        font-size: clamp(12px, 3.3vw, 16px);
                        padding: 1px;
                    }
                }
                p {
                    display: none;
                }
            }
            @media (max-height: 660px) and (max-width: 760px), (max-height: 520px) {
                gap: 5px;
                .kinds button {
                    min-height: 31px;
                }
                .objects button {
                    font-size: 12px;
                }
                h2 {
                    font-size: 16px;
                }
                p {
                    display: none;
                }
            }
            @media (max-height: 520px) and (min-width: 481px) {
                h2 small {
                    font-size: 12px;
                }
                .kinds button {
                    padding: 1px;
                    font-size: 13px;
                }
                .objects button {
                    flex-direction: row;
                    gap: 0;
                    padding: 1px;
                    svg {
                        width: 32%;
                    }
                }
            }
        }
        .wiring {
            display: grid;
            align-content: center;
            height: 100%;
            gap: var(--gap);
            div {
                display: grid;
                grid-template-columns: repeat(2, 1fr);
                gap: var(--gap);
            }
            button {
                min-height: clamp(38px, 8vh, 72px);
                font-size: clamp(13px, 1.2vw, 19px);
                padding-inline: 2px;
            }
            p {
                font-size: 15px;
                line-height: 1.6;
            }
            @media (max-width: 760px) and (min-height: 521px), (max-width: 480px) {
                div {
                    grid-template-columns: repeat(4, minmax(0, 1fr));
                    gap: 6px;
                }
                button {
                    min-height: 36px;
                    font-size: clamp(11px, 3.2vw, 15px);
                }
                p {
                    display: none;
                }
            }
            @media (max-height: 520px) {
                button {
                    min-height: 32px;
                }
                p {
                    display: none;
                }
            }
        }
        @media (max-width: 990px) {
            .routes button {
                padding-inline: clamp(5px, 1.15vw, 11px);
                font-size: clamp(12px, 1.6vw, 15px);
            }
        }
        .tools,
        .difficulty {
            display: flex;
            gap: 5px;
            button {
                flex: 1;
                padding-inline: 7px;
                font-size: clamp(13px, 1.2vw, 18px);
                white-space: nowrap;
            }
        }
        .catalog .tools button {
            flex: auto;
        }
        .detective {
            height: 100%;
            display: grid;
            gap: var(--gap);
            grid-template-rows: auto minmax(0, 1fr) auto;
            .brief {
                align-self: center;
                h2 {
                    display: flex;
                    align-items: center;
                    justify-content: space-between;
                    gap: 4px;
                    span {
                        font-size: 15px;
                        white-space: nowrap;
                        color: #995110;
                    }
                }
                p {
                    font-size: clamp(15px, 1.65vw, 22px);
                    margin-top: var(--gap);
                    line-height: 1.5;
                }
            }
        }
        .lab,
        .catalog {
            display: grid;
            gap: var(--gap);
            height: 100%;
            min-height: 0;
        }
        .lab {
            grid-template-rows: auto minmax(0, 1fr) auto auto;
            header,
            footer {
                display: flex;
                align-items: center;
                justify-content: space-between;
                gap: 6px;
                button {
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    gap: 5px;
                }
            }
            h2 {
                font-size: clamp(19px, 2vw, 34px);
            }
            .window {
                position: relative;
                container-type: size;
                border-radius: calc(0.8 * var(--curve));
                overflow: hidden;
                display: grid;
                place-items: center;
                background: url('@/assets/learning/hills.webp') center / cover;
                .token {
                    width: min(81cqh, 85cqw);
                    background: white;
                    border-radius: 25%;
                    padding: 2cqh;
                }
                &.dark {
                    background:
                        radial-gradient(circle at 19% 35%, #edf3ff 1px, transparent 2px) 0 0/91px
                            75px,
                        radial-gradient(circle at 45% 50%, #f4d484 1px, transparent 2px) 0 0/137px
                            123px,
                        radial-gradient(ellipse at 70% 108%, #4867ae, #302d67 54%, #12193a);

                    .token {
                        background: none;
                        width: min(79cqh, 88cqw);
                    }
                    small {
                        position: absolute;
                        bottom: 5px;
                        color: white;
                        font-size: 12px;
                    }
                }
                &:has(.shadow) {
                    background: #203558;
                }
                .shadow {
                    height: 100cqh;
                    width: 100cqw;
                }
            }
            p {
                font-size: clamp(16px, 1.8vw, 24px);
                font-weight: 600;
                line-height: 1.5;
            }
            footer {
                button {
                    min-width: 18%;
                    padding-inline: 5px;
                    i {
                        width: 1em;
                        height: 1em;
                        border-radius: 50%;
                    }
                }
                input {
                    min-width: 0;
                    flex: 1;
                    height: var(--tap);
                    accent-color: var(--accent);
                    cursor: pointer;
                }
            }
        }
        .catalog {
            grid-template-rows: auto minmax(0, 1fr) auto;
            .grid {
                display: grid;
                grid-template-columns: repeat(3, minmax(0, 1fr));
                gap: 7px;
                button {
                    display: flex;
                    flex-direction: column;
                    align-items: center;
                    justify-content: center;
                    gap: 3px;
                    font-size: clamp(14px, 1.25vw, 19px);
                    padding: 4px 6px;
                    min-width: 0;
                    min-height: 0;
                    .token {
                        width: min(100%, 10vh);
                        max-height: calc(17vh - 42px);
                        background: white;
                        border-radius: var(--control-radius);
                        min-height: 0;
                    }
                }
            }
            .recipes {
                display: flex;
                flex-direction: column;
                justify-content: center;
                gap: var(--gap);
            }
        }
        @media (max-width: 760px) and (min-height: 521px), (max-width: 480px) {
            .detective {
                grid-template-rows: auto;
                .brief p {
                    margin-top: 4px;
                }
            }
            .lab p {
                font-size: 15px;
            }
            .catalog {
                display: flex;
                flex-direction: column;
                h2 {
                    display: none;
                }
                .grid {
                    grid-template-columns: repeat(4, minmax(0, 1fr));
                    gap: 5px;
                    button {
                        min-height: 34px;
                        flex-direction: row;
                        font-size: 13px;
                        gap: 2px;
                        .token {
                            width: min(7vw, 38px);
                        }
                    }
                }
                .recipes {
                    display: grid;
                    grid-template-columns: 1fr 1fr;
                    button {
                        padding-inline: 3px;
                        font-size: 14px;
                    }
                }
            }
        }
        @media (max-height: 710px) and (max-width: 760px), (max-width: 365px) {
            .catalog .grid button .token {
                display: none;
            }
        }
        @media (max-height: 520px) and (min-width: 481px) {
            --side: max(192px, 32%);
            .tools button,
            .difficulty button {
                font-size: 12px;
                padding-inline: 5px;
            }
            .detective {
                .brief p {
                    font-size: 13px;
                }
            }
            .lab {
                p,
                footer button {
                    font-size: 13px;
                    line-height: 1.3;
                }
            }
            .catalog {
                .grid {
                    gap: 4px;
                    button {
                        font-size: 13px;
                        white-space: nowrap;
                    }
                }
                .recipes button {
                    min-height: 29px;
                    font-size: 13px;
                }
                > button {
                    font-size: 14px;
                    padding: 3px;
                }
            }
        }
    }
</style>
