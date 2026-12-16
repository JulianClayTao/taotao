import { ref, onBeforeUnmount } from 'vue';

export function useLessonVoice() {
    const canSpeak = Boolean(window.speechSynthesis && window.SpeechSynthesisUtterance);
    const speechError = ref('');
    let utterance = null;

    const voiceAction = {
        play(text, enqueue = false, language = 'zh-CN', rate = 0.85, onFinish) {
            if (!enqueue) voiceAction.stop();
            if (!canSpeak) return;
            const content = String(text).replace(/([。！？!?])。+/g, '$1');
            const speech = new SpeechSynthesisUtterance(content);
            speech.lang = language;
            speech.rate = rate;
            speech.onend = () => {
                if (utterance !== speech) return;
                utterance = null;
                onFinish?.();
            };
            speech.onerror = () => {
                if (utterance !== speech) return;
                utterance = null;
                speechError.value =
                    language === 'en-US'
                        ? '当前设备暂时无法朗读英文。'
                        : '当前设备暂时无法朗读中文。';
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
