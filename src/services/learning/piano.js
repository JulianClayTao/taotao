// 调用方管理音频上下文，短音结束后由浏览器释放节点。
export function playNote(audio, frequency, volume = 0.18) {
    const now = audio.currentTime;
    const oscillator = audio.createOscillator();
    const gain = audio.createGain();
    oscillator.frequency.value = frequency;
    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.36);
    oscillator.connect(gain).connect(audio.destination);
    oscillator.start();
    oscillator.stop(now + 0.37);
}
