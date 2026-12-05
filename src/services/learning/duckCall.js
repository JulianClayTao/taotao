export function playDuckCall(audio) {
    const at = audio.currentTime;
    const reed = audio.createOscillator();
    const throat = audio.createBiquadFilter();
    const volume = audio.createGain();
    reed.type = 'sawtooth';
    reed.frequency.setValueAtTime(265, at);
    reed.frequency.exponentialRampToValueAtTime(145, at + 0.16);
    throat.type = 'bandpass';
    throat.frequency.setValueAtTime(1550, at);
    throat.frequency.exponentialRampToValueAtTime(740, at + 0.16);
    throat.Q.value = 1.6;
    volume.gain.setValueAtTime(0.001, at);
    volume.gain.exponentialRampToValueAtTime(0.19, at + 0.018);
    volume.gain.exponentialRampToValueAtTime(0.001, at + 0.18);
    reed.connect(throat).connect(volume).connect(audio.destination);
    reed.onended = () => {
        reed.disconnect();
        throat.disconnect();
        volume.disconnect();
    };
    reed.start(at);
    reed.stop(at + 0.19);
}
