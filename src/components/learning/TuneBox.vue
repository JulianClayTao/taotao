<template>
    <div class="game music">
        <!-- 每一列是一拍。播放示范暂时显示乐谱，结束后回到孩子自己的作品 -->
        <div class="scene">
            <div class="score" :style="{ '--beats': puzzle.length }">
                <div class="caption">
                    <strong>{{ caption }}</strong>
                    <button :aria-pressed="slow" :disabled="playing" @click="slow = !slow">{{
                        slow ? '慢速' : '常速'
                    }}</button>
                </div>
                <div class="line counter">
                    <span>拍</span>
                    <b
                        v-for="n in puzzle.length"
                        :key="n"
                        :class="{ lit: beat === n - 1, wrong: wrong === n - 1 }"
                        >{{ n }}</b
                    >
                </div>
                <div
                    v-for="note in notes"
                    :key="note.name"
                    class="line"
                    :style="{ '--tone': note.color }"
                >
                    <span>{{ note.name }}</span>
                    <button
                        v-for="(pitch, i) in score"
                        :key="i"
                        :aria-label="'第' + (i + 1) + '拍，' + note.name"
                        :aria-pressed="pitch === note.number"
                        :disabled="playing"
                        :class="{ lit: beat === i, wrong: wrong === i }"
                        @click="musicAction.toggle(i, note.number)"
                        >{{ pitch === note.number ? '♪' : '' }}</button
                    >
                </div>
            </div>
        </div>

        <!-- 孩子可以反复试听自己的旋律，只有主动检查才会判题 -->
        <div class="controls">
            <button :disabled="mode === 'mine'" @click="musicAction.play('demo')">{{
                mode === 'demo' ? '停止' : '听示范'
            }}</button>
            <button :disabled="mode === 'demo'" @click="musicAction.play('mine')">{{
                mode === 'mine' ? '停止' : '播我的'
            }}</button>
            <button :disabled="playing" @click="musicAction.clear">清空</button>
            <button class="sunny" :disabled="playing" @click="musicAction.check">检查</button>
        </div>
    </div>
</template>
<script setup>
    import { ref, computed, onBeforeUnmount } from 'vue';

    import { notes } from '@/config/playground';

    const props = defineProps({ puzzle: { type: String, required: true } });
    const demo = [...props.puzzle].map(Number);
    const mine = ref(demo.map(() => 0));
    const mode = ref('');
    const beat = ref(-1);
    const wrong = ref(-1);
    const slow = ref(false);
    const muted = ref(false);
    let timer;
    let audio;
    const emit = defineEmits(['finish', 'notice']);
    const playing = computed(() => Boolean(mode.value));
    const score = computed(() => (mode.value === 'demo' ? demo : mine.value));
    const caption = computed(() => {
        if (muted.value) return '声音不可用，跟着亮灯看';
        if (mode.value === 'demo') return '小乐队在示范';
        if (mode.value === 'mine') return '我的小曲';
        return '一拍一个音，空格就休息';
    });

    onBeforeUnmount(() => {
        clearTimeout(timer);
        audio?.close();
    });

    const musicAction = {
        sound(number) {
            if (!number) return;
            try {
                audio ??= new AudioContext();
                if (audio.state === 'suspended') {
                    audio.resume().catch(() => {
                        muted.value = true;
                    });
                }
                const now = audio.currentTime;
                const oscillator = audio.createOscillator();
                const gain = audio.createGain();
                oscillator.frequency.value = notes.find((item) => item.number === number).hz;
                gain.gain.setValueAtTime(0, now);
                gain.gain.linearRampToValueAtTime(0.18, now + 0.015);
                gain.gain.exponentialRampToValueAtTime(0.001, now + 0.36);
                oscillator.connect(gain).connect(audio.destination);
                oscillator.start();
                oscillator.stop(now + 0.37);
            } catch {
                muted.value = true;
            }
        },

        toggle(i, pitch) {
            wrong.value = -1;
            mine.value[i] = mine.value[i] === pitch ? 0 : pitch;
            musicAction.sound(mine.value[i]);
            emit('notice', '点「播我的」听听你的曲子。和示范一样了吗？');
        },

        play(source) {
            wrong.value = -1;
            if (playing.value) {
                musicAction.stop();
                return;
            }
            mode.value = source;
            musicAction.tick();
        },

        tick() {
            if (beat.value + 1 === demo.length) {
                musicAction.stop();
                return;
            }
            beat.value++;
            musicAction.sound(score.value[beat.value]);
            timer = setTimeout(musicAction.tick, slow.value ? 900 : 540);
        },

        stop() {
            clearTimeout(timer);
            mode.value = '';
            beat.value = -1;
        },

        clear() {
            mine.value.fill(0);
            wrong.value = -1;
            emit('notice', '');
        },

        check() {
            wrong.value = demo.findIndex((pitch, i) => pitch !== mine.value[i]);
            if (wrong.value < 0) emit('finish');
            else {
                const clue = demo[wrong.value]
                    ? '再听听，这里亮起的是哪一个音？'
                    : '这里要休息，留空一拍。';
                emit('notice', '看看第 ' + (wrong.value + 1) + ' 拍。' + clue);
            }
        }
    };
</script>
<style scoped lang="scss">
    .game.music {
        .scene {
            background: radial-gradient(ellipse at top, #497494, #293859 85%);
            color: #fff;
            .score {
                width: 95%;
                height: 90%;
                display: grid;
                grid-template-rows: auto auto repeat(3, minmax(0, 1fr));
                gap: min(2cqh, 1.3cqw);
                .caption {
                    display: flex;
                    align-items: center;
                    justify-content: space-between;
                    font-size: clamp(13px, 3.4cqw, 25px);
                    button {
                        min-height: 28px;
                        font-size: clamp(13px, 2.6cqw, 18px);
                    }
                }
            }
        }
        .score .line {
            display: grid;
            grid-template-columns: 10% repeat(var(--beats), minmax(0, 1fr));
            gap: min(1.1cqw, 10px);
            font-size: clamp(14px, 3.2cqw, 30px);
            font-weight: 800;
            text-align: center;
            b,
            span {
                display: grid;
                place-items: center;
                border-radius: 10px;
                line-height: 1.25;
            }
            b.lit {
                color: #533504;
                background: #ffdc72;
            }
            b.wrong {
                background: #ff776b;
            }
            &.counter {
                font-size: clamp(13px, 2.8cqw, 23px);
            }
            &:not(.counter) span {
                border-bottom: 4px solid var(--tone);
            }
            button {
                &:disabled {
                    opacity: 1;
                }
                padding: 0;
                min-height: 0;
                font: bold min(9cqw, 11cqh)/1 system-ui;
                background: #ffffff21;
                border: 1px solid #fff4;
                box-shadow: inset 0 -4px #11183e44;
                &:hover {
                    background: #ffffff47;
                }
                &[aria-pressed='true'] {
                    background: var(--tone);
                    color: white;
                }
                &.lit {
                    border: 3px solid #ffe69d;
                    background-color: #ffdb7c35;
                }
                &.lit[aria-pressed='true'] {
                    background: #ffde80;
                    color: #312653;
                }
                &.wrong {
                    border: 2px dashed #ff9688;
                }
            }
        }
    }
    @media (max-width: 380px), (max-height: 520px) {
        .music .controls button {
            font-size: 13px;
        }
    }
</style>
