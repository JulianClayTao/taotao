<template>
    <!-- 先用词句卡试讲，再把喜欢的版本改成自己的话 -->
    <section class="writer">
        <header class="prompt">
            <LessonToy :index="10" />
            <div
                ><small>{{ unit.title }} · 换个写法</small>
                <h3>{{ unit.writing }}</h3>
            </div>
            <button v-if="canSpeak" @click="voiceAction.play(unit.writing)">听任务</button>
        </header>

        <!-- 拼句时可以替换同一段，手写模式保留自由编辑的内容 -->
        <template v-if="!typing">
            <div class="fragments" v-for="(pair, i) in unit.phrases" :key="i">
                <b>{{ i + 1 }}</b>
                <button
                    v-for="piece in pair"
                    :key="piece"
                    :aria-pressed="chosen[i] === piece"
                    @click="writeAction.pick(i, piece)"
                    >{{ piece }}</button
                >
            </div>
            <p class="draft" aria-live="polite">
                <span v-for="(piece, i) in chosen" :key="i" :class="{ slot: !piece }">{{
                    piece || '第' + (i + 1) + '段'
                }}</span>
            </p>
        </template>
        <label v-else>
            <textarea
                v-model="draft"
                maxlength="360"
                aria-label="我的短文"
                placeholder="在这里写下自己的故事……"
                @input="writeAction.type"
            />
            <small>{{ draft.length }} / 360</small>
        </label>

        <!-- 手动收录，以便试写时可以随时找回上一版 -->
        <div class="tools">
            <button @click="writeAction.switchMode">{{ modeLabel }}</button>
            <button v-if="!typing && edited && draft" @click="writeAction.resume">回手稿</button>
            <button v-if="canSpeak" :disabled="!content" @click="voiceAction.play(content)"
                >听短文</button
            >
            <button v-if="text && content !== text" @click="writeAction.restore">读存稿</button>
            <button
                class="collect"
                :disabled="!ready || content === text"
                @click="emit('collect', content)"
                >收进作品展</button
            >
        </div>
        <p role="status">{{ speechError || message }}</p>
    </section>
</template>
<script setup>
    import { ref, watch, computed } from 'vue';

    import LessonToy from '../LessonToy.vue';

    import { useLessonVoice } from '@/hooks/useLessonVoice';

    const props = defineProps({
        unit: { type: Object, required: true },
        text: { type: String, required: true },
        saved: Boolean,
        visible: Boolean
    });
    const { canSpeak, speechError, voiceAction } = useLessonVoice();
    const chosen = ref(['', '', '']);
    const typing = ref(!!props.text);
    const draft = ref(props.text);
    const edited = ref(false);
    const emit = defineEmits(['collect']);
    const content = computed(() => (typing.value ? draft.value.trim() : chosen.value.join('')));
    const ready = computed(() => (typing.value ? !!content.value : chosen.value.every(Boolean)));
    const modeLabel = computed(() => {
        if (typing.value) return '试拼句';
        if (!content.value) return '自己写';
        return edited.value ? '用拼句替换手稿' : '改写拼句';
    });
    const message = computed(() => {
        if (content.value && content.value === props.text)
            return props.saved ? '已收进作品展。读给家人听听吧！' : '未能保存，请先保留本页。';
        if (!ready.value && !typing.value) return '每排选一句，可以换一换，试试不同的写法。';
        return '收录后会替换这篇短文的存稿。离开前记得收录。';
    });
    watch(
        () => props.visible,
        (visible) => {
            if (!visible) voiceAction.stop();
        }
    );

    const writeAction = {
        pick(i, piece) {
            chosen.value[i] = piece;
            if (canSpeak) voiceAction.play(piece);
        },
        type() {
            edited.value = true;
            voiceAction.stop();
        },
        switchMode() {
            voiceAction.stop();
            if (!typing.value && content.value) {
                draft.value = content.value;
                edited.value = false;
            }
            typing.value = !typing.value;
        },
        resume() {
            voiceAction.stop();
            typing.value = true;
        },
        restore() {
            voiceAction.stop();
            draft.value = props.text;
            edited.value = false;
            typing.value = true;
        }
    };
</script>
<style scoped lang="scss">
    .writer {
        display: grid;
        gap: 10px;
        color: #284e50;
        grid-template-columns: minmax(0, 1fr);
        font:
            600 16px/1.45 'Microsoft Yahei',
            sans-serif;
        header.prompt,
        .tools {
            display: flex;
            align-items: center;
            gap: 8px;
        }
        header.prompt {
            background: linear-gradient(105deg, #ffe6bf, #fff5db);
            border-radius: 18px;
            padding: 8px 12px;
            color: #78441d;
            svg {
                width: 56px;
                flex-shrink: 0;
            }
            div {
                flex: 1;
            }
            h3 {
                font-size: 18px;
                margin: 0;
            }
            button {
                flex-shrink: 0;
            }
        }
        button {
            border: 1px solid #b2d6cb;
            background: #f1faf5;
            padding: 6px 10px;
            color: #24544b;
            border-radius: var(--control-radius);
            font: inherit;
            cursor: pointer;
            min-height: 42px;
            &[aria-pressed='true'],
            &.collect {
                color: white;
                background: #147362;
                border-color: #147362;
            }
            &:disabled {
                opacity: 0.54;
                cursor: default;
            }
            &:hover:enabled {
                border-color: #247d6f;
            }
        }
        .fragments {
            display: grid;
            gap: 8px;
            grid-template-columns: 24px 1fr 1fr;
            b {
                align-self: center;
                text-align: center;
                color: #955c2a;
            }
            button {
                text-align: left;
            }
        }
        .draft,
        textarea {
            background: repeating-linear-gradient(
                    transparent 0 calc(1.8em - 1px),
                    #d8dfda calc(1.8em - 1px) 1.8em
                )
                #fffcf1;
            background-origin: content-box;
            border: 1px solid #ead7b7;
            font:
                600 19px/1.8 'Microsoft Yahei',
                sans-serif;
            border-radius: var(--control-radius);
            margin: 0;
            color: #284e50;
            overflow-wrap: anywhere;
            padding: 10px;
            min-height: 5em;
            width: 100%;
            box-sizing: border-box;
            .slot {
                color: #886948;
                font-size: 0.8em;
                margin-inline: 5px;
            }
        }
        textarea {
            height: clamp(150px, 34dvh, 320px);
            resize: vertical;
        }
        label small {
            display: block;
            text-align: right;
        }
        .tools {
            flex-wrap: wrap;
            .collect {
                margin-left: auto;
                background: #ffda77;
                border-color: #ffc352;
                color: #644313;
            }
        }
        p[role] {
            font-size: 14px;
            color: #486560;
            margin: 0;
        }
        @media (max-width: 540px) {
            gap: 7px;
            font-size: 14px;
            header.prompt {
                padding: 7px;
                h3 {
                    font-size: 16px;
                }
                svg {
                    width: 38px;
                }
            }
            .draft,
            textarea {
                font-size: 16px;
            }
            button {
                padding: 4px 6px;
                min-height: 38px;
            }
            .tools {
                gap: 4px;
            }
            .fragments {
                grid-template-columns: 16px 1fr 1fr;
                gap: 5px;
            }
        }
        @media (max-height: 660px) {
            gap: 5px;
            font-size: 13px;
            header.prompt {
                padding: 4px 6px;
                svg,
                small {
                    display: none;
                }
                h3 {
                    font-size: 15px;
                }
            }
            .draft,
            textarea {
                background: #fffcf1;
                min-height: 3.6em;
                line-height: 1.4;
                padding: 6px;
            }
            .draft {
                font-size: 15px;
            }
            .tools button,
            button {
                min-height: 34px;
                padding: 3px 5px;
            }
            p[role] {
                font-size: 12px;
            }
        }
    }
</style>
