import { ref, onBeforeUnmount } from 'vue';

export function useLessonVoice() {
    const canSpeak = Boolean(window.speechSynthesis && window.SpeechSynthesisUtterance);
    const speechError = ref('');
    let utterance = null;

    const voiceAction = {
        play(text, enqueue = false) {
            if (!enqueue) voiceAction.stop();
            if (!canSpeak) return;
            const speech = new SpeechSynthesisUtterance(text);
            speech.lang = 'zh-CN';
            speech.rate = 0.85;
            speech.onend = () => {
                if (utterance === speech) utterance = null;
            };
            speech.onerror = () => {
                if (utterance !== speech) return;
                utterance = null;
                speechError.value = '当前设备暂时无法朗读中文。';
            };
            utterance = speech;
            window.speechSynthesis.speak(speech);
        },

        stop() {
            speechError.value = '';
            if (!utterance) return;
            utterance = null;
            window.speechSynthesis.cancel();
        }
    };

    onBeforeUnmount(voiceAction.stop);
    return { canSpeak, speechError, voiceAction };
}
