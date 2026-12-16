import { ref, computed, onBeforeUnmount } from 'vue';

import { playNote } from '@/services/learning/piano';
import { hz } from '@/config/curriculum/studio';

// 课堂和分享会共用节拍与休止符，切页时结束播放并释放音频上下文。
export function useMelody() {
    const beat = ref(-1);
    const muted = ref(false);
    let timer;
    let audio;
    const playing = computed(() => beat.value !== -1);

    onBeforeUnmount(() => {
        melodyAction.stop();
        audio?.close().catch(() => {});
    });

    const melodyAction = {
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
        play(notes, speed) {
            melodyAction.stop();
            const tick = () => {
                if (beat.value + 1 >= notes.length) {
                    melodyAction.stop();
                    return;
                }
                beat.value++;
                melodyAction.sound(Number(notes[beat.value]));
                timer = setTimeout(tick, 60000 / speed);
            };
            tick();
        },
        stop() {
            clearTimeout(timer);
            beat.value = -1;
        }
    };
    return { beat, muted, playing, melodyAction };
}
