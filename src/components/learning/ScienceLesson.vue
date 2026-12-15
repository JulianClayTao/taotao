<template>
    <LessonFrame class="science" title="小小科普馆" tools-label="探索清单">
        <!-- 观察、预测和自由操作 -->
        <template #settings>
            <div class="routes" role="group" aria-label="科普主题">
                <button
                    v-for="(name, i) in topics"
                    :key="name"
                    :aria-pressed="tab === i"
                    @click="tab = i"
                    >{{ name }}</button
                >
            </div>
        </template>

        <article class="lab">
            <header
                ><h2>{{ title }}</h2
                ><button v-if="canSpeak" @click="voiceAction.play(title + '。' + note)"
                    ><el-icon><Headset /></el-icon> 听讲解</button
                ></header
            >
            <div class="window" :class="{ dark: tab === 1 || tab === 2 }">
                <template v-if="tab === 0">
                    <QuestToken :code="'a' + positions[0]" :key="positions[0]" />
                </template>
                <template v-else-if="tab === 1">
                    <QuestToken :code="'s' + positions[1]" :key="positions[1]" />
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
                    <strong>{{ positions[tab] + 1 }} / {{ deck.length }}</strong>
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
            <section class="catalog">
                <h2>{{ tab < 2 ? '探索图鉴' : '试试看' }}</h2>
                <div v-if="tab < 2" class="grid">
                    <button
                        v-for="(item, i) in deck"
                        :key="item[0]"
                        :aria-pressed="positions[tab] === i"
                        @click="positions[tab] = i"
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
                <button class="sunny" @click="labAction.play"
                    >去闯关 · {{ islands[target].short }} →</button
                >
            </section>
        </template>
    </LessonFrame>
</template>
<script setup>
    import { ref, watch, computed } from 'vue';
    import { useRouter } from 'vue-router';
    import { Headset } from '@element-plus/icons-vue';

    import LightStage from './LightStage.vue';
    import QuestToken from './QuestToken.vue';
    import LessonFrame from './LessonFrame.vue';

    import { lamps, colors, lightNames } from '@/config/lightLab';
    import { islands } from '@/config/adventure';
    import { sky, animals } from '@/config/discovery';
    import { useLessonVoice } from '@/hooks/useLessonVoice';
    import { clockText } from '@/utils/learning/mission';

    const topics = ['动物', '太空', '混光', '影子', '时间'];
    const routes = ['zoo', 'space', 'lamp', 'lamp', 'time'];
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
    const router = useRouter();
    const tab = ref(0);
    const positions = ref([0, 0]);
    const lights = ref(3);
    const distance = ref(156);
    const minutes = ref(420);
    const { canSpeak, speechError, voiceAction } = useLessonVoice();
    const target = computed(() => islands.findIndex((item) => item.id === routes[tab.value]));
    const deck = computed(() => (tab.value === 0 ? animals : sky));
    // 固定光源和屏幕，使用相似三角形求出投在屏幕上的影子半高。
    const shadow = computed(() => (15 * (290 - 24)) / (distance.value - 24));
    const title = computed(() => {
        if (tab.value < 2) return deck.value[positions.value[tab.value]][0];
        if (tab.value === 2) return '彩光实验室';
        if (tab.value === 3) return '会变的影子';
        return '现在是' + clockText(minutes.value);
    });
    const note = computed(() => {
        if (tab.value < 2) {
            const row = deck.value[positions.value[tab.value]];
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
    watch([tab, positions, lights, minutes, distance], voiceAction.stop, { deep: true });

    const labAction = {
        step(delta) {
            const size = deck.value.length;
            positions.value[tab.value] = (positions.value[tab.value] + delta + size) % size;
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
                    padding: 3px;
                    min-width: 0;
                    min-height: 0;
                    .token {
                        width: min(100%, 10vh);
                        max-height: calc(17vh - 42px);
                        background: white;
                        border-radius: 13px;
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
