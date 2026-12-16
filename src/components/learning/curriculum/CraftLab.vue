<template>
    <!-- 仿作与自由创作分开，挑战中的尝试不覆盖已经保存的作品 -->
    <div class="craft">
        <header>
            <button :aria-pressed="!free" @click="craftAction.mode(false)">跟做</button>
            <p>{{ free ? freeTip : unit.guide }}</p>
            <button :aria-pressed="free" @click="craftAction.mode(true)">自由创作</button>
        </header>
        <div class="exhibit">
            <CraftPreview
                :kind="unit.kind"
                :code="display"
                :grade="grade"
                :progress="preview"
                :editable="!show"
                @edit="craftAction.edit"
            />
            <div class="transport">
                <button @click="craftAction.play" class="sunny">{{
                    playing ? '暂停' : actionLabel
                }}</button>
                <button @click="craftAction.tempo">{{ speed === 1 ? '正常速度' : '慢速' }}</button>
                <button v-if="!free" :aria-pressed="show" @click="craftAction.example">{{
                    show ? '自己做' : '看示范'
                }}</button>
                <button v-else @click="craftAction.undo" :disabled="!history.length">撤销</button>
            </div>
        </div>
        <div class="strip" :style="{ '--count': unit.pattern.length }">
            <button
                v-for="(n, i) in code"
                :key="i"
                :aria-label="craftAction.label(n, i)"
                :disabled="show"
                :class="{ lit: playing && i === current, miss: incorrect === i }"
                @click="craftAction.edit(i)"
            >
                <small>{{ i + 1 }}</small
                ><b>{{ craftAction.mark(n) }}</b>
                <em v-if="!free && (!challenge || show)">{{
                    craftAction.mark(unit.pattern[i])
                }}</em>
            </button>
        </div>
        <footer>
            <p aria-live="polite">{{ message }}</p>
            <button v-if="!free" :disabled="show" @click="craftAction.check" class="sunny"
                >检查</button
            >
            <button v-else :disabled="!changed" @click="craftAction.save" class="sunny"
                >收进作品展</button
            >
        </footer>
    </div>
</template>
<script setup>
    import { ref, computed } from 'vue';

    import CraftPreview from './CraftPreview.vue';

    import { useMotionPreview } from '@/hooks/useMotionPreview';

    const props = defineProps({
        unit: { type: Object, required: true },
        grade: Number,
        challenge: Boolean,
        record: { type: Object, required: true },
        creating: Boolean,
        saved: Boolean
    });
    const { unit } = props;
    const loom = unit.kind === 'loom';
    const empty = '0'.repeat(unit.pattern.length);
    const freeTip = loom ? '创作一条自己的花边。' : '给小鸟编一段新的飞行路线。';
    const hint = loom ? '点彩带或卡片切换上下。' : '点画面定高度，或点卡片升一格。';
    const actionLabel = loom ? '织一遍' : '播放';
    const free = ref(props.creating);
    const exercise = ref(empty);
    const work = ref(props.record.scratch || props.record.draft?.code || empty);
    const history = ref(props.record.scratch ? [props.record.draft?.code || empty] : []);
    const show = ref(false);
    const speed = ref(1);
    const paused = ref(false);

    const incorrect = ref(-1);
    const notice = ref('');
    const { playing, progress, seek, play } = useMotionPreview();
    const emit = defineEmits(['solve', 'assist', 'edit', 'mode']);
    const code = computed(() => (free.value ? work.value : exercise.value));
    const display = computed(() => (show.value ? unit.pattern : code.value));
    const changed = computed(() => work.value !== (props.record.draft?.code || empty));
    const current = computed(() =>
        Math.min(code.value.length - 1, Math.floor(progress.value * code.value.length))
    );
    const preview = computed(() =>
        loom && !progress.value && !playing.value ? 1 : progress.value
    );
    const message = computed(() => {
        if (free.value && !props.saved) return '暂时无法存到本机，离开本页会丢失改动。';
        if (notice.value) return notice.value;
        if (show.value) return '这是示范，记住顺序再点「自己做」。';
        if (changed.value && free.value) return '已留草稿，点「收进作品展」更新作品。';
        if (changed.value && !props.challenge) return '有草稿，点「自由创作」接着做。';
        if (free.value) return hint;
        if (props.challenge) return hint + ' 看示范后凭记忆还原。';
        return hint + ' 下方虚线框是目标。';
    });

    const speech = computed(() => {
        const prompts = [free.value ? freeTip : unit.guide, message.value];
        if (!free.value && (show.value || !props.challenge)) {
            const marks = [...unit.pattern].map((n) => craftAction.mark(n));
            prompts.push('目标顺序是' + marks.join('，'));
        }
        return prompts.join('。');
    });

    const craftAction = {
        mark(n) {
            if (!loom) return n;
            return n === '1' ? '上' : '下';
        },
        label(n, i) {
            return '第 ' + (i + 1) + (loom ? ' 根，' : ' 帧，') + craftAction.mark(n);
        },
        reset() {
            seek();
            paused.value = false;
            show.value = false;
            incorrect.value = -1;
            notice.value = '';
        },
        mode(value) {
            craftAction.reset();
            free.value = value;
            emit('mode', value);
        },
        play() {
            notice.value = '';
            if (!playing.value && !loom && progress.value < 1 && !paused.value) seek();
            paused.value = playing.value;
            play(code.value.length * 0.38 * speed.value);
        },
        tempo() {
            seek();
            speed.value = speed.value === 1 ? 2 : 1;
        },
        example() {
            seek();
            notice.value = '';
            show.value = !show.value;
            if (show.value) craftAction.play();
        },
        edit(i, level) {
            craftAction.reset();
            const value = code.value;
            const n = level ?? (Number(value[i]) + 1) % (loom ? 2 : 5);
            if (n === Number(value[i])) {
                if (!loom) seek(i / unit.pattern.length);
                return;
            }
            const next = value.slice(0, i) + n + value.slice(i + 1);
            if (free.value) {
                history.value = [...history.value.slice(-39), value];
                craftAction.sketch(next);
            } else exercise.value = next;
            if (!loom) seek(i / unit.pattern.length);
        },
        undo() {
            if (!history.value.length) return;
            craftAction.reset();
            craftAction.sketch(history.value.pop());
        },
        sketch(value) {
            work.value = value;
            emit('edit', { scratch: changed.value ? value : undefined });
        },
        save() {
            emit('edit', {
                scratch: undefined,
                draft: { kind: unit.kind, code: work.value, grade: props.grade }
            });
            notice.value = '作品已加入本课，可以继续修改。';
        },
        check() {
            craftAction.reset();
            const i = [...unit.pattern].findIndex((n, j) => n !== exercise.value[j]);
            if (i !== -1) {
                incorrect.value = i;
                notice.value = '再看看第 ' + (i + 1) + (loom ? ' 根彩带。' : ' 帧的高度。');
                emit('assist');
                return;
            }

            if (!props.record.draft && !changed.value) {
                work.value = exercise.value;
                emit('edit', {
                    draft: { kind: unit.kind, code: exercise.value, grade: props.grade }
                });
            }
            emit('solve');
        }
    };
    defineExpose({ speech });
</script>
<style scoped lang="scss">
    .craft.craft {
        height: 100%;
        display: grid;
        min-height: 0;
        gap: clamp(6px, 1.8cqh, 16px);
        grid-template: auto minmax(0, 1fr) auto auto / minmax(0, 1fr);
        header,
        footer,
        .transport {
            display: flex;
            align-items: center;
            justify-content: center;
            gap: 1cqw;
        }
        p {
            font-size: clamp(14px, 2.2cqw, 21px);
            margin: 0;
            text-align: center;
            flex: 1;
            line-height: 1.32;
        }
        button {
            padding: 4px 8px;
            font-size: clamp(13px, 2cqw, 18px);
        }
        .exhibit {
            border-radius: 20px;
            background: linear-gradient(135deg, #f9efcf, #daf8ed);
            display: grid;
            gap: 5px;
            min-height: 0;
            padding: 8px;
            grid-template: minmax(0, 1fr) / minmax(0, 1fr) auto;
            svg {
                width: 100%;
                height: 100%;
                min-height: 0;
            }
            .transport {
                flex-direction: column;
                button {
                    width: 100%;
                }
            }
        }
        .strip {
            display: grid;
            grid-template-columns: repeat(var(--count), minmax(0, 1fr));
            gap: clamp(3px, 1cqw, 12px);
            button {
                padding: 3px 0;
                display: grid;
                justify-items: center;
                gap: 2px;
                min-width: 0;
                &.lit {
                    background: #ffdc80;
                }
                &.miss {
                    border: 2px solid #d45f48;
                    background: #ffebe1;
                }
                small {
                    font-size: 12px;
                    color: #487773;
                }
                b {
                    font-size: clamp(17px, 3cqw, 26px);
                }
                em {
                    font-style: normal;
                    font-size: clamp(12px, 1.8cqw, 17px);
                    color: #235879;
                    border: 1px dashed #5096ab;
                    border-radius: 7px;
                    width: 80%;
                    background: #e3f7ff;
                }
            }
        }
        @container (max-width:520px) and (min-height:355px) {
            .exhibit {
                grid-template: minmax(0, 1fr) auto/minmax(0, 1fr);
                .transport {
                    flex-direction: row;
                }
            }
            button {
                padding-inline: 5px;
            }
        }
        @container (max-height:355px) {
            header,
            footer {
                p {
                    font-size: 12px;
                }
            }
            button {
                font-size: 12px;
                min-height: 24px;
                padding: 3px;
            }
            .exhibit {
                padding: 2px;
            }
            .strip button {
                padding: 1px;
                small {
                    display: none;
                }
                b {
                    font-size: 14px;
                }
            }
        }
    }
</style>
