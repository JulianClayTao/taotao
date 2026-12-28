<template>
    <!-- 听字母名，再到完整单词中定位字母。重复字母允许连续点同一键 -->
    <CodeDialog title="字母探险" class="letters" @close="emit('close')">
        <div class="switch">
            <button :aria-pressed="!spell" @click="letterAction.mode(false)">认识字母</button>
            <button :aria-pressed="spell" @click="letterAction.mode(true)">看图拼词</button>
            <select
                aria-label="选择字母"
                :value="index"
                @change="letterAction.go(Number($event.target.value))"
            >
                <option v-for="(entry, i) in alphabet" :key="i" :value="i"
                    >{{ letters[i] }} {{ spell ? entry[1] : entry[0] }}
                    {{ earned.includes(entry[0]) ? '★' : '' }}</option
                >
            </select>
        </div>

        <div class="picture">
            <WordPicture v-if="typeof card[2] === 'number'" :index="card[2]" />
            <span v-else>{{ card[2] }}</span>
            <div>
                <button
                    class="letter"
                    lang="en"
                    aria-label="听字母名"
                    @click="voiceAction.play(letter, false, 'en-US')"
                    >{{ letter }} {{ letter.toLowerCase() }}</button
                >
                <strong lang="en"
                    ><i
                        v-for="(char, i) in card[0]"
                        :key="i"
                        :class="{ highlight: letter.toLowerCase() === char }"
                        >{{ !spell || at > i || hint ? char : '_' }}</i
                    ></strong
                >
                <b>{{ card[1] }}</b>
            </div>
        </div>
        <div v-if="spell && !complete" class="tiles">
            <button lang="en" v-for="key in choices" :key="key" @click="letterAction.add(key)">{{
                key
            }}</button>
        </div>
        <p role="status">{{ speechError || message }}</p>
        <div class="switch">
            <button v-if="canSpeak" @click="voiceAction.play(card[0], false, 'en-US', 0.74)"
                >听单词</button
            >
            <button v-if="spell && !complete" @click="letterAction.help">看一看</button>
            <button class="sunny" @click="letterAction.go((index + 1) % 26)">下一个 ›</button>
        </div>
        <small>{{ saved ? '已拼出 ' + earned.length + ' / 26 个单词' : '仅在本页保留' }}</small>
    </CodeDialog>
</template>
<script setup>
    import { ref, computed } from 'vue';

    import WordPicture from '../WordPicture.vue';
    import CodeDialog from '../coding/CodeDialog.vue';

    import { useLessonVoice } from '@/hooks/useLessonVoice';
    import { useLessonProgress } from '@/hooks/useLessonProgress';
    import { arrange } from '@/utils/learning/curriculum';
    import { alphabet } from '@/config/curriculum/alphabet';

    const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
    const chapters = [{ id: '字母', keys: alphabet.map((pair) => pair[0]) }];
    const { canSpeak, speechError, voiceAction } = useLessonVoice();
    const {
        section,
        position: index,
        progressAction,
        saved
    } = useLessonProgress('english.abc', chapters);
    const spell = ref(false);
    const hint = ref(false);
    const miss = ref(false);
    const at = ref(0);
    const emit = defineEmits(['close']);
    const letter = computed(() => letters[index.value]);
    const card = computed(() => alphabet[index.value]);
    const earned = computed(() => section.value.stars);
    const choices = computed(() => arrange([...new Set(card.value[0])]));
    const complete = computed(() => at.value === card.value[0].length);
    const message = computed(() => {
        if (!spell.value)
            return index.value === 23
                ? 'X 在 box 的结尾。听一听，跟着念。'
                : '点大字母听名字，再听它所在的单词。';
        if (complete.value) return '拼出来啦！试着用这个词说一句话。';
        if (miss.value) return '再找找第 ' + (at.value + 1) + ' 个字母。';
        return '从左往右拼，同一个字母可以点好几次。';
    });
    const letterAction = {
        go(i) {
            progressAction.open('字母', alphabet[i][0]);
            letterAction.mode(spell.value);
        },
        mode(value) {
            voiceAction.stop();
            spell.value = value;
            hint.value = false;
            miss.value = false;
            at.value = 0;
        },
        help() {
            progressAction.retry();
            hint.value = true;
        },
        add(key) {
            if (card.value[0][at.value] !== key) {
                if (!miss.value) progressAction.retry();
                miss.value = true;
                return;
            }
            at.value++;
            miss.value = false;
            hint.value = false;
            if (complete.value) {
                progressAction.earn();
                voiceAction.play(card.value[0], false, 'en-US');
            }
        }
    };
</script>
<style scoped lang="scss">
    .letters {
        --ink: #23425b;
        --accent: #176b83;
        --gap: 12px;
        --tap: 38px;
        .switch,
        .picture,
        .tiles {
            display: flex;
            gap: 6px;
            justify-content: center;
            align-items: center;
        }
        button {
            border: 1px solid #c0e2eb;
            border-radius: var(--control-radius);
            background: white;
            color: var(--ink);
            min-height: 40px;
            padding: 6px 10px;
            cursor: pointer;
            font-weight: 700;
        }
        select {
            min-width: 0;
            flex: 1;
        }
        @media (max-width: 440px) {
            .switch {
                display: grid;
                grid-template-columns: repeat(2, minmax(0, 1fr));
                select {
                    grid-column: 1/-1;
                    width: 100%;
                }
            }
        }
        button[aria-pressed='true'],
        .sunny {
            color: white;
            background: #176b83;
        }
        .picture {
            border-radius: 20px;
            text-align: center;
            background: #e2f7ff;
            padding: 14px;
            svg,
            span {
                width: 35%;
                font-size: clamp(54px, 14vw, 110px);
            }
            div {
                display: grid;
                gap: 8px;
            }
            .letter {
                font: 800 clamp(32px, 9vw, 54px) sans-serif;
                color: #174b69;
            }
            strong {
                font-size: clamp(18px, 5vw, 30px);
                i {
                    font-style: normal;
                    &.highlight {
                        color: #a74426;
                    }
                }
            }
        }
        .tiles {
            flex-wrap: wrap;
            button {
                min-width: 36px;
                font-size: 21px;
            }
        }
        p {
            margin: 0;
            font-weight: 700;
        }
    }
</style>
