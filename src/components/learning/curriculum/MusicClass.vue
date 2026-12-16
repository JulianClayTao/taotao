<template>
    <!-- 示范和原创各有一份乐谱，试听不会覆盖创作 -->
    <div class="band">
        <p>{{ creative ? unit.project : unit.guide }}</p>
        <div class="score">
            <div class="tools">
                <button :aria-pressed="!creative" @click="songAction.switchTo(false)">跟弹</button>
                <button :aria-pressed="creative" @click="songAction.switchTo(true)">创作</button>
                <button @click="songAction.tempo">{{ speed }} 拍/分</button>
            </div>
            <div class="slots"
                ><button
                    v-for="(value, i) in shown"
                    :key="i"
                    :aria-label="'第' + (i + 1) + '拍'"
                    :disabled="playing"
                    :class="{ selected: i === cursor, lit: i === beat, wrong: i === error }"
                    @click="cursor = i"
                    ><small>{{ i + 1 }}</small
                    ><b>{{ byEar ? '♪' : names[value] }}</b></button
                ></div
            >
            <div class="keys"
                ><button
                    v-for="n in [1, 2, 3, 4, 5, 6, 7, 0]"
                    :key="n"
                    :disabled="playing"
                    :style="{ '--key': colors[n] }"
                    :class="{ lit: !byEar && beat !== -1 && shown[beat] === n }"
                    @click="songAction.add(n)"
                    ><b>{{ names[n] }}</b
                    ><small>{{ n }}</small></button
                ></div
            >
        </div>
        <div class="tools bottom">
            <button @click="songAction.play(true)" :disabled="playing && !demo">{{
                playing && demo ? '停止' : '听示范'
            }}</button>
            <button @click="songAction.play(false)" :disabled="playing && demo">{{
                playing && !demo ? '停止' : '播我的'
            }}</button>
            <button @click="songAction.erase" :disabled="playing">退一拍</button>
            <button class="sunny" @click="songAction.check" :disabled="playing">{{
                creative ? '保存作品' : '检查'
            }}</button>
        </div>
        <footer role="status">{{ muted ? '设备无法播放声音，可看亮起的拍子。' : message }}</footer>
    </div>
</template>
<script setup>
    import { ref, computed, onBeforeUnmount } from 'vue';

    import { playNote } from '@/services/learning/piano';
    import { hz, tones as names } from '@/config/curriculum/studio';

    const props = defineProps({
        unit: { type: Object, required: true },
        record: { type: Object, required: true },
        challenge: Boolean,
        compose: Boolean
    });
    const colors = [
        '#edd9bd',
        '#ffb9ac',
        '#ffd390',
        '#ffec91',
        '#aeefb3',
        '#99eeea',
        '#acd7ff',
        '#d4bafa'
    ];
    const target = [...props.unit.score].map(Number);
    const creative = ref(props.compose);
    const demo = ref(false);
    const beat = ref(-1);
    const cursor = ref(0);
    const error = ref(-1);
    const speed = ref(props.record.tempo || 96);
    const exercise = ref(target.map(() => 0));
    const melody = ref(
        props.record.tune?.length === target.length
            ? [...props.record.tune].map(Number)
            : target.map(() => 0)
    );
    const muted = ref(false);
    const message = ref(
        props.challenge
            ? '听音挑战 · 只看拍子，听完试着弹一弹。'
            : '听一听示范，再按琴键。休表示空一拍。'
    );
    if (props.compose) message.value = '点选一拍，再按键改写。点「播我的」听听看。';
    let timer;
    let audio;
    const emit = defineEmits(['edit', 'assist', 'solve']);
    const playing = computed(() => beat.value !== -1);
    // 挑战时只给出节拍，无法发声时仍能看键学习。
    const byEar = computed(() => props.challenge && playing.value && demo.value && !muted.value);
    const score = computed(() => (creative.value ? melody.value : exercise.value));
    const shown = computed(() => (playing.value && demo.value ? target : score.value));
    onBeforeUnmount(() => {
        clearTimeout(timer);
        audio?.close().catch(() => {});
    });
    const songAction = {
        switchTo(create) {
            songAction.stop();
            creative.value = create;
            error.value = -1;
            cursor.value = 0;
            message.value = create
                ? '每次改动都会在本机保留。换一拍试试！'
                : '点选一拍，再按键替换。';
        },
        tempo() {
            songAction.stop();
            speed.value = { 96: 120, 120: 72, 72: 96 }[speed.value];
            if (creative.value) emit('edit', { tempo: speed.value });
        },
        sound(n) {
            if (!n) return;
            try {
                audio ??= new AudioContext();
                if (audio.state === 'suspended')
                    audio.resume().catch(() => {
                        muted.value = true;
                    });
                playNote(audio, hz[n]);
            } catch {
                muted.value = true;
            }
        },
        add(n) {
            error.value = -1;
            score.value[cursor.value] = n;
            cursor.value = (cursor.value + 1) % target.length;
            songAction.sound(n);
            if (creative.value) emit('edit', { tune: melody.value.join(''), tempo: speed.value });
        },
        erase() {
            cursor.value = (cursor.value + target.length - 1) % target.length;
            const at = cursor.value;
            songAction.add(0);
            cursor.value = at;
        },
        play(example) {
            if (playing.value) {
                songAction.stop();
                return;
            }
            demo.value = example;
            songAction.tick();
        },
        tick() {
            if (beat.value + 1 === target.length) {
                songAction.stop();
                return;
            }
            beat.value++;
            songAction.sound(shown.value[beat.value]);
            timer = setTimeout(songAction.tick, 60000 / speed.value);
        },
        stop() {
            clearTimeout(timer);
            beat.value = -1;
        },
        check() {
            if (creative.value) {
                message.value = '作品已记在本课，随时回来点创作试听。';
                return;
            }
            error.value = target.findIndex((n, i) => n !== exercise.value[i]);
            if (error.value !== -1) {
                cursor.value = error.value;
                message.value =
                    '第 ' +
                    (cursor.value + 1) +
                    ' 拍试试「' +
                    names[target[cursor.value]] +
                    '」，再听听。';
                emit('assist');
                return;
            }
            emit('solve');
        }
    };
</script>
<style scoped lang="scss">
    .band.band {
        display: grid;
        grid-template: auto minmax(0, 1fr) auto auto/minmax(0, 1fr);
        gap: var(--gap);
        height: 100%;
        text-align: center;
        font-size: clamp(15px, 2.6cqw, 23px);
        .tools,
        .slots,
        .keys {
            display: flex;
            justify-content: center;
            gap: clamp(3px, 1cqw, 12px);
        }
        button {
            padding: 4px 6px;
            font-size: clamp(14px, 2.6cqw, 21px);
            min-height: 30px;
        }
        .score {
            display: grid;
            grid-template: auto minmax(0, 1fr) minmax(0, 1.5fr) / minmax(0, 1fr);
            gap: var(--gap);
            padding: 2cqw;
            border-radius: 22px;
            background: radial-gradient(ellipse at top, #497494, #293859 85%);
        }
        .slots,
        .keys {
            button {
                min-height: 0;
                flex: 1;
                min-width: 0;
                display: grid;
                place-content: center;
                padding: 0;
                gap: 3px;
                font-size: clamp(15px, 3cqw, 30px);
                small {
                    font-size: 0.7em;
                }
                &.lit {
                    background: #ffdc56;
                    transform: translateY(4px);
                }
                &.selected {
                    outline: 3px solid #ffbb36;
                }
                &.wrong {
                    background: #ffb5b5;
                }
            }
        }
        .keys button:not(:disabled),
        .keys button:disabled {
            border: 0;
            background: var(--key);
            color: #203e52;
            &.lit {
                background: #ffe84b;
            }
            box-shadow: inset 0 -6px #31245926;
            &:active {
                transform: translateY(4px);
            }
        }
        footer {
            color: var(--accent);
            font-weight: bold;
            font-size: 0.9em;
        }
    }
    @container (max-height:310px) {
        .band.band {
            gap: 4px;
            font-size: 12px;
            .score {
                padding: 4px;
                gap: 6px;
            }
            button {
                font-size: 12px;
                padding: 2px 6px;
                min-height: 23px;
            }
            .keys button,
            .slots button {
                font-size: 13px;
                small {
                    display: none;
                }
            }
        }
    }
</style>
