<template>
    <!-- 调号旁的小鸟沿着四条不同的轨迹飞行 -->
    <div v-if="task.kind === 'sound'" class="sound">
        <WordPicture :index="task.index" />
        <div class="phoneme">
            <strong>{{ task.level === 2 ? task.word : task.symbol }}</strong>
            <div class="phonics">
                <template v-if="task.level && !solved">
                    <b v-for="(label, i) in parts" :key="i">{{ answers[i] || label }}</b>
                </template>
                <span v-else>{{ task.reading }}{{ task.level === 2 ? ' ' + task.last : '' }}</span>
            </div>
            <button v-if="showTone" class="tone" @click="flight++" aria-label="播放声调轨迹">
                <svg :key="flight" viewBox="0 0 172 94" aria-hidden="true">
                    <path
                        :d="tone[2]"
                        stroke="#c4ded8"
                        stroke-width="8"
                        fill="none"
                        stroke-linecap="round"
                    />
                    <path
                        class="stroke"
                        :d="tone[2]"
                        stroke="#007c75"
                        stroke-width="6"
                        fill="none"
                        stroke-linecap="round"
                        pathLength="1"
                    />
                    <g class="bird" :style="{ '--route': 'path(&quot;' + tone[2] + '&quot;)' }">
                        <path d="M-9 0L-17 -6L-15 3L-6 5" fill="#1271a3" />
                        <ellipse rx="11" ry="9" fill="#2f9ed5" />
                        <path d="M-2 1Q-10 -11 -14 -4Q-12 5 -2 4" fill="#80d7ee" />
                        <circle cx="5" cy="-3" r="1.6" fill="#193345" />
                        <path d="M10 -2L17 1L10 3Z" fill="#ffaf3d" />
                    </g>
                </svg>
                <small>{{ tone[1] }} ↻</small>
            </button>
            <p v-else>第 {{ answers.length + 1 }} 步 · {{ parts[answers.length] }}</p>
        </div>
    </div>

    <!-- 每一个诗句槽位只收一个字，对照插画逐字还原原句 -->
    <div v-else-if="task.kind === 'verse'" class="verse">
        <PoemScene :scene="task.poem.scene" :line="task.line" />
        <div>
            <small>{{ task.poem.title }} · {{ task.poem.author }}</small>
            <div class="line">
                <b
                    v-for="(char, i) in verse"
                    :key="i"
                    :class="{ missing: !char, fresh: task.blanks.includes(i) && char }"
                >
                    <span :key="char">{{ char || '·' }}</span>
                </b>
            </div>
            <p>第 {{ task.line + 1 }} 句　{{ answers.length }} / {{ task.steps.length }} 字</p>
        </div>
    </div>

    <!-- 指法提示跟随实体键盘输入，完成后信件起飞 -->
    <div v-else class="mail">
        <div class="letter" :class="{ sent: solved }">
            <WordPicture :index="task.index" />
            <strong>{{ task.target }}</strong>
            <b v-if="task.level < 2 || guide || solved">{{ task.spelling }}</b>
            <span>{{ answers.join('') }}{{ '·'.repeat(task.steps.length - answers.length) }}</span>
        </div>
        <div class="keys">
            <div v-for="row in rows" :key="row">
                <kbd
                    v-for="key in row"
                    :key="key"
                    :class="{
                        next: next === key && (task.level < 2 || guide),
                        home: key === 'F' || key === 'J'
                    }"
                    >{{ key }}</kbd
                >
            </div>
        </div>
        <p>{{
            solved ? '信件送达' : fingerFor(next) + ' · 第 ' + (answers.length + 1) + ' 个字母'
        }}</p>
    </div>
</template>
<script setup>
    import { ref, computed } from 'vue';

    import PoemScene from '../PoemScene.vue';
    import WordPicture from '../WordPicture.vue';

    import { rows } from '@/config/typing';
    import { tones } from '@/config/wordPairs';
    import { fingerFor } from '@/utils/learning/keyboard';

    const props = defineProps({
        task: { type: Object, required: true },
        answers: { type: Array, required: true },
        guide: Number
    });
    const { task } = props;
    const syllable = task.whole ? ['整体认读'] : ['声母', '韵母'];
    const parts = task.level === 2 ? ['第一个字', '第二个字'] : syllable;
    const tone = tones[task.tone];
    const flight = ref(0);
    const solved = computed(() => props.answers.length === task.steps.length);
    const next = computed(() => task.steps[props.answers.length]?.answer);
    const showTone = computed(
        () => !task.level || props.answers.length >= task.steps.length - 1 || props.guide
    );
    const verse = computed(() =>
        task.chars.map((char, index) => {
            const slot = task.blanks.indexOf(index);
            if (slot < 0) return char;
            return props.answers[slot];
        })
    );
</script>
<style scoped lang="scss">
    .sound,
    .verse {
        width: 96%;
        height: 94%;
        display: grid;
        align-items: center;
        grid-template: minmax(0, 1fr) / minmax(0, 1fr) minmax(0, 1.22fr);
        gap: 2cqw;
        > svg {
            width: 100%;
            height: auto;
            aspect-ratio: 1;
            max-height: 90cqh;
            max-width: 90cqh;
            justify-self: center;
            overflow: hidden;
            border-radius: 6%;
        }
        p,
        small {
            font: 700 clamp(12px, min(4cqw, 6cqh), 22px)/1.3 var(--type);
            margin: 0;
        }
    }
    .sound {
        .phoneme {
            display: grid;
            justify-items: center;
            gap: 2cqh;
            strong {
                font-size: min(11cqw, 22cqh);
                line-height: 1.1;
            }
            .phonics {
                display: flex;
                justify-content: center;
                gap: 1cqw;
                span {
                    font: 800 min(8cqw, 15cqh)/1.2 var(--type);
                    color: var(--accent);
                }
                b {
                    background: #fff7d3;
                    color: #713b1c;
                    font-size: min(5cqw, 9cqh);
                    padding: 0 1cqw;
                    border-radius: 8px;
                }
            }
            button.tone {
                display: flex;
                align-items: center;
                gap: 1cqw;
                min-height: 0;
                background: #ffffffc9;
                border-radius: 20px;
                padding: 0 1cqw;
                svg {
                    width: min(25cqw, 57cqh);
                    overflow: visible;
                }
                small {
                    width: 6em;
                }
                .bird {
                    offset-path: var(--route);
                    offset-rotate: 0deg;
                    offset-distance: 100%;
                }
                @media (prefers-reduced-motion: no-preference) {
                    .bird {
                        animation: fly 1.6s ease-in-out;
                    }
                    .stroke {
                        stroke-dasharray: 1;
                        animation: draw 1.6s ease-in-out;
                    }
                    @keyframes fly {
                        from {
                            offset-distance: 0;
                        }
                    }
                    @keyframes draw {
                        from {
                            stroke-dashoffset: 1;
                        }
                    }
                }
            }
        }
    }
    .verse {
        grid-template-columns: minmax(0, 1fr) minmax(0, 1.53fr);
        .line {
            display: flex;
            justify-content: center;
            gap: 0.6cqw;
            margin: 3cqh 0;
            b {
                background: white;
                color: #345547;
                display: grid;
                place-items: center;
                width: min(7.4cqw, 19cqh);
                height: min(9cqw, 21cqh);
                border-radius: 18%;
                border: 1px solid #b4cdbb;
                font:
                    800 min(6.4cqw, 15cqh)/1 KaiTi,
                    STKaiti,
                    serif;
                &.missing {
                    background: #fff5c8;
                    border: 2px dashed #c4934d;
                }
                &.fresh {
                    color: #087469;
                    background: #d2f6e5;
                }
                @media (prefers-reduced-motion: no-preference) {
                    &.fresh span {
                        animation: land 0.35s ease-out;
                    }
                    @keyframes land {
                        from {
                            transform: translateY(-35%) scale(0.65);
                            opacity: 0.3;
                        }
                    }
                }
            }
        }
    }
    @container (aspect-ratio < 1.2) {
        .sound,
        .verse {
            grid-template: minmax(0, 1fr) auto/minmax(0, 1fr);
            > svg {
                max-height: 100%;
                width: auto;
                height: 100%;
                max-width: 90cqw;
            }
            .line b {
                width: 12cqw;
                height: 13cqw;
                font-size: 10cqw;
            }
        }
        .sound .phoneme {
            gap: 1.2cqh;
            button.tone svg {
                width: 32cqw;
            }
        }
    }
    .mail {
        display: grid;
        justify-items: center;
        align-content: center;
        gap: 3cqh;
        height: 100%;
        width: 100%;
        .letter {
            display: flex;
            align-items: center;
            gap: 2cqw;
            font-size: min(4cqw, 10cqh);
            svg {
                width: min(14cqw, 23cqh);
                aspect-ratio: 1;
                overflow: hidden;
            }
            span {
                color: var(--accent);
                letter-spacing: 0.14em;
            }
            @media (prefers-reduced-motion: no-preference) {
                &.sent svg {
                    animation: post 0.6s ease-out;
                }
                @keyframes post {
                    50% {
                        transform: translate(80%, -25%) rotate(15deg);
                    }
                }
            }
        }
        .keys div {
            display: flex;
            gap: 0.7cqw;
            justify-content: center;
            margin-bottom: 1cqh;
            kbd {
                display: grid;
                place-items: center;
                width: min(8cqw, 16cqh);
                height: min(7cqw, 13cqh);
                font-size: min(3.8cqw, 8cqh);
                background: white;
                border-radius: 0.3em;
                box-shadow: 0 3px #ccd7d0;
                &.home {
                    text-decoration: underline;
                }
                &.next {
                    background: #ffce53;
                    transform: translateY(-4px);
                    box-shadow: 0 6px #d9932c;
                }
            }
        }
        p {
            margin: 0;
            font-size: min(3cqw, 6cqh);
        }
    }
</style>
