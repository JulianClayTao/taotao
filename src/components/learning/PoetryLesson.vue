<template>
    <LessonFrame title="古诗启蒙" tools-label="诗目">
        <!-- 左页读诗、补句，右页从诗目直接切换 -->
        <template #default>
            <article class="verse">
                <h2>{{ poem.title }}</h2>
                <p class="author">唐 · {{ poem.author }}</p>
                <p v-for="(line, i) in poem.lines" :key="line" class="line">
                    <span
                        v-if="quiz && i === blank && !solved"
                        class="blank"
                        aria-label="待补诗句"
                    ></span>
                    <span v-else>{{ line }}</span>
                </p>
            </article>
            <div class="practice">
                <button @click="poemAction.toggle">{{ quiz ? '回到原诗' : '试试补诗句' }}</button>
                <p role="status">{{ feedback }}</p>
                <div v-if="quiz" class="answers">
                    <button
                        v-for="line in choices"
                        :key="line"
                        :disabled="solved"
                        @click="poemAction.answer(line)"
                        >{{ line }}</button
                    >
                </div>
            </div>
        </template>

        <template #tools>
            <h2>选一首诗</h2>
            <div class="poem-index">
                <button
                    v-for="(entry, i) in poems"
                    :key="entry.title"
                    :aria-pressed="index === i"
                    @click="poemAction.choose(i)"
                >
                    <strong>{{ entry.title }}</strong
                    ><small>{{ entry.author }}</small>
                </button>
            </div>
        </template>
    </LessonFrame>
</template>
<script setup>
    import { ref, computed } from 'vue';

    import LessonFrame from './LessonFrame.vue';

    import { poems } from '@/config/learning';

    const index = ref(0),
        quiz = ref(false),
        blank = ref(1),
        solved = ref(false),
        feedback = ref('');
    const poem = computed(() => poems[index.value]);
    const choices = computed(() =>
        [
            poem.value.lines[blank.value],
            poems[(index.value + 1) % poems.length].lines[blank.value],
            poems[(index.value + 2) % poems.length].lines[blank.value]
        ].sort()
    );
    const poemAction = {
        choose(i) {
            if (index.value === i) return;
            index.value = i;
            poemAction.reset();
        },
        reset() {
            quiz.value = false;
            solved.value = false;
            feedback.value = '';
        },
        toggle() {
            if (quiz.value) {
                poemAction.reset();
                return;
            }
            blank.value = Math.floor(Math.random() * 3) + 1;
            quiz.value = true;
            feedback.value = '哪一句应该填在空白处？';
        },
        answer(line) {
            solved.value = line === poem.value.lines[blank.value];
            feedback.value = solved.value
                ? '答对了！把整首诗连起来读一遍吧。'
                : '再听听上下句的意思，试试另一句。';
        }
    };
</script>
<style scoped lang="scss">
    .verse {
        position: relative;
        overflow: hidden;
        padding: clamp(22px, 4vw, 42px) 8px;
        text-align: center;
        background: linear-gradient(160deg, #f7efcd, #f5f2df 55%, #dae9d3);
        border: 1px solid #c4ceb0;
        border-radius: 8px;
        font-family: 'Songti SC', SimSun, serif;
        &::before,
        &::after {
            content: '';
            position: absolute;
            bottom: 0;
            width: 42%;
            height: 22%;
            background: #95b99b;
            opacity: 0.34;
            clip-path: polygon(0 20%, 22% 50%, 35% 38%, 69% 82%, 79% 68%, 100% 100%, 0 100%);
            pointer-events: none;
        }
        &::before {
            left: 0;
        }
        &::after {
            right: 0;
            transform: scaleX(-1);
            height: 16%;
        }
        h2 {
            font-size: clamp(30px, 4vw, 46px);
            letter-spacing: 0.08em;
        }
        .author {
            margin: 8px 0 20px;
            color: #4e6b56;
        }
        .line {
            position: relative;
            z-index: 1;
            font-size: clamp(22px, 3.1vw, 32px);
            line-height: 1.7;
            letter-spacing: 0.08em;
        }
        .blank {
            display: inline-block;
            width: 5em;
            border-bottom: 2px dashed #739c79;
        }
    }
    .practice {
        margin-top: 16px;
        [role='status']:empty {
            margin: 0;
            min-height: 0;
        }
        .answers {
            display: flex;
            flex-wrap: wrap;
            gap: 8px;
            margin-top: 10px;
        }
    }
    .poem-index {
        display: grid;
        gap: 9px;
        button {
            display: flex;
            justify-content: space-between;
            align-items: center;
            gap: 5px;
            text-align: left;
            small {
                font-size: 12px;
            }
        }
        @media (max-width: 720px) {
            grid-template-columns: repeat(2, minmax(0, 1fr));
            button {
                flex-wrap: wrap;
            }
        }
    }
</style>
