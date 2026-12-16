<template>
    <!-- 选站只切换展示，不改变学习记录 -->
    <div class="show">
        <nav aria-label="选择分享页">
            <button
                v-for="(item, i) in stations"
                :key="item.title"
                :aria-current="index === i ? 'step' : undefined"
                :aria-label="i + 1 + ' · ' + item.title"
                @click="showAction.go(i)"
            >
                <span>{{ i + 1 }}</span
                >{{ item.name }}
            </button>
        </nav>

        <!-- 先讲自己的发现，再邀请家人发问 -->
        <article :key="index" :style="{ '--paper': subject.tint, '--tone': subject.ink }">
            <div class="lead">
                <LessonToy :index="subject.toy" />
                <div aria-live="polite">
                    <small
                        >{{ index + 1 }} / {{ stations.length }}　{{
                            station.done ? '已探索' : '可以先试讲'
                        }}</small
                    >
                    <h3>{{ station.title }}</h3>
                    <p>{{ station.tip }}</p>
                </div>
                <button v-if="canSpeak" @click="showAction.listen(station.tip)">听提示</button>
            </div>

            <!-- 学生的原始证据和作品只在本机读取 -->
            <div class="stage">
                <WorkPreview v-if="preview" :record="preview" :beat="beat" />
                <p v-if="work?.writing" class="note">{{ work.writing }}</p>
                <p v-if="work?.note" class="note">{{ work.note }}</p>
                <p v-for="(line, i) in work?.evidence" :key="i" class="evidence">{{ line }}</p>
                <button v-if="preview?.tune" class="sound" @click="showAction.play">
                    {{ playing ? '停止播放' : songLabel }} · {{ preview.tempo || 96 }} 拍/分
                </button>
                <div v-if="station.cards" class="phrases">
                    <button
                        v-for="[english, chinese] in station.cards"
                        :key="english"
                        :disabled="!canSpeak"
                        @click="showAction.listen(english, 'en-US')"
                    >
                        <b lang="en">{{ english }}</b
                        ><small>{{ chinese }}</small>
                    </button>
                </div>
                <p v-if="!preview && !station.cards">可以讲一讲、演一演，或举起你的纸上作品。</p>
                <small role="status" v-if="speechError || muted">{{
                    speechError || '声音暂不可用，跟着亮起的节拍试试。'
                }}</small>
            </div>

            <button class="question" :aria-expanded="asking" @click="showAction.ask">
                <span>家人提问</span>
                <b>{{ asking ? station.question : '点开一张提问卡，换家人来问我' }}</b>
                <span aria-hidden="true">{{ asking ? '−' : '＋' }}</span>
            </button>
        </article>

        <!-- 允许带着问题回到原课 -->
        <footer>
            <button @click="emit('back')">看路线</button>
            <RouterLink :to="station.link">{{ station.done ? '回看本课' : '去做这站' }}</RouterLink>
            <button class="next" @click="showAction.advance">{{
                index === stations.length - 1 ? '分享结束 ✓' : '下一页 ›'
            }}</button>
        </footer>
    </div>
</template>

<script setup>
    import { ref, computed } from 'vue';

    import LessonToy from '../LessonToy.vue';
    import WorkPreview from './WorkPreview.vue';

    import { useMelody } from '@/hooks/useMelody';
    import { useLessonVoice } from '@/hooks/useLessonVoice';
    import { paths } from '@/config/curriculum/paths';

    const props = defineProps({ stations: { type: Array, required: true } });
    const index = ref(0);
    const asking = ref(false);
    const { canSpeak, speechError, voiceAction } = useLessonVoice();
    const { beat, playing, muted, melodyAction } = useMelody();
    const emit = defineEmits(['back', 'finish']);
    const station = computed(() => props.stations[index.value]);
    const subject = computed(() => paths.find((path) => path.id === station.value.link.name));
    const work = computed(() => station.value.work);
    const songLabel = computed(() => (work.value?.tune ? '听我的旋律' : '听课堂示范'));
    const preview = computed(() => {
        if (!station.value.score || work.value?.tune) return work.value;
        return { ...work.value, tune: station.value.score, tempo: 96 };
    });

    const showAction = {
        go(i) {
            voiceAction.stop();
            melodyAction.stop();
            index.value = i;
            asking.value = false;
        },
        advance() {
            if (index.value === props.stations.length - 1) emit('finish');
            else showAction.go(index.value + 1);
        },
        ask() {
            asking.value = !asking.value;
            if (asking.value) showAction.listen(station.value.question);
            else voiceAction.stop();
        },
        listen(text, language = 'zh-CN') {
            melodyAction.stop();
            voiceAction.play(text, false, language);
        },
        play() {
            voiceAction.stop();
            if (playing.value) melodyAction.stop();
            else melodyAction.play(preview.value.tune, preview.value.tempo || 96);
        }
    };
</script>

<style scoped lang="scss">
    .show.show {
        display: grid;
        gap: var(--gap);
        grid-template-columns: minmax(0, 1fr);
        color: #234653;
        button,
        a {
            background: white;
            color: #235559;
            border: 1px solid #c7e0d9;
            border-radius: 15px;
            padding: 8px 12px;
            font: 700 15px/1.4 sans-serif;
            min-height: 42px;
            cursor: pointer;
            &:hover,
            &:focus-visible {
                outline: 2px solid #257d71;
                outline-offset: -2px;
            }
        }
        nav,
        footer,
        .phrases {
            display: flex;
            gap: 8px;
            align-items: stretch;
        }
        nav button {
            flex: 1;
            padding: 4px;
            span {
                display: inline-grid;
                place-items: center;
                width: 22px;
                height: 22px;
                border-radius: 50%;
                margin-right: 5px;
                color: #246353;
                background: #e4f4ef;
            }
            &[aria-current] {
                color: white;
                background: #147567;
                span {
                    background: #ffdc80;
                    color: #623800;
                }
            }
        }
        article {
            background: linear-gradient(150deg, var(--paper), #fff9e9);
            border-radius: 22px;
            padding: 16px;
            display: grid;
            grid-template-columns: minmax(0, 1fr);
            gap: var(--gap);
        }
        .lead {
            display: flex;
            gap: 12px;
            align-items: center;
            color: var(--tone);
            svg {
                width: clamp(74px, 9vw, 110px);
                flex-shrink: 0;
            }
            div {
                flex: 1;
            }
            h3 {
                margin: 0;
                font-size: clamp(20px, 2.2vw, 28px);
            }
            p {
                margin: 3px 0;
                color: #244552;
                font-size: 17px;
            }
            button {
                flex-shrink: 0;
            }
        }
        .stage {
            --preview-height: min(32dvh, 270px);
            text-align: center;
            display: grid;
            gap: 10px;
            grid-template-columns: minmax(0, 1fr);
            padding: 14px;
            background: #fffffff0;
            border-radius: 18px;
            max-height: 42dvh;
            overflow: auto;
            p {
                margin: 0;
                overflow-wrap: anywhere;
            }
            .note {
                white-space: pre-wrap;
                font-size: 17px;
                color: #254968;
            }
            .evidence {
                text-align: left;
                border-left: 4px solid #73bfab;
                padding-left: 9px;
            }
            .sound {
                justify-self: center;
            }
        }
        .phrases button {
            flex: 1;
            background: #f0f8ff;
            color: #204e6c;
            small {
                display: block;
                font-weight: 400;
                margin-top: 4px;
            }
        }
        .question {
            display: flex;
            gap: 10px;
            align-items: center;
            background: #fff1c9;
            border-color: #edce84;
            color: #784909;
            text-align: left;
            span {
                flex-shrink: 0;
                font-size: 14px;
            }
            b {
                flex: 1;
                font-size: 16px;
            }
            &[aria-expanded='true'] {
                background: #fff9e9;
            }
        }
        footer {
            a {
                display: grid;
                place-items: center;
            }
            .next {
                margin-left: auto;
                background: #146d61;
                color: white;
            }
        }
        @media (max-width: 560px) {
            nav,
            footer {
                gap: 4px;
            }
            button,
            a {
                padding: 7px;
                font-size: 14px;
            }
            nav button {
                font-size: 13px;
                span {
                    display: grid;
                    margin: 0 auto 3px;
                }
            }
            article {
                padding: 10px;
            }
            .lead {
                gap: 6px;
                display: grid;
                grid-template-columns: 54px 1fr;
                svg {
                    width: 54px;
                }
                div {
                    grid-area: 1 / 2 / 3 / 3;
                }
                p {
                    font-size: 15px;
                }
                button {
                    padding: 2px;
                    font-size: 13px;
                    min-height: 36px;
                }
            }
            .stage {
                padding: 9px;
                --preview-height: min(49vw, 24dvh);
                max-height: 37dvh;
                .note {
                    font-size: 15px;
                }
            }
            .phrases {
                flex-direction: column;
                gap: 6px;
                button {
                    display: flex;
                    justify-content: space-between;
                    align-items: center;
                    flex-wrap: wrap;
                    gap: 3px;
                    text-align: left;
                    small {
                        margin: 0;
                        font-size: 13px;
                    }
                }
            }
            .question {
                gap: 5px;
                b {
                    font-size: 14px;
                }
                span {
                    font-size: 12px;
                }
            }
        }
        @media (max-width: 560px) and (max-height: 650px) {
            nav button span {
                display: none;
            }
            .stage {
                --preview-height: min(44vw, 20dvh);
                gap: 5px;
                padding: 5px;
            }
            .lead {
                svg {
                    width: 39px;
                    justify-self: center;
                }
                p {
                    font-size: 14px;
                }
            }
        }
        @media (max-height: 520px) {
            .stage {
                max-height: none;
            }
        }
    }
</style>
