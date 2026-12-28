// 用短促的噪声和衰减振动模拟棋具撞击，不加载音频资源。
const materials = {
    go: [880, 2700, 0.065],
    gomoku: [1180, 4600, 0.085],
    chess: [340, 1800, 0.11],
    xiangqi: [530, 2300, 0.1],
    junqi: [260, 1500, 0.085],
    kingdoms: [180, 5000, 0.14],
    werewolf: [125, 1250, 0.19]
};

export function createArcadeSound(id) {
    let context, noise;
    const [pitch, cutoff, length] = materials[id];

    function enable() {
        try {
            if (!context) {
                context = new AudioContext();
                noise = context.createBuffer(1, context.sampleRate, context.sampleRate);
                const data = noise.getChannelData(0);
                for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
            }
            if (context.state === 'suspended') context.resume().catch(() => {});
        } catch {
            // 没有音频设备时，棋局与视觉反馈仍然可用。
        }
    }

    function impact(time, hz, duration, volume) {
        const resonance = context.createOscillator();
        const filter = context.createBiquadFilter();
        const strike = context.createBufferSource();
        const gain = context.createGain();
        resonance.frequency.setValueAtTime(hz, time);
        resonance.frequency.exponentialRampToValueAtTime(hz * 0.54, time + duration);
        strike.buffer = noise;
        filter.type = 'bandpass';
        filter.frequency.value = cutoff;
        strike.connect(filter).connect(gain);
        resonance.connect(gain);
        gain.gain.setValueAtTime(0, time);
        gain.gain.linearRampToValueAtTime(volume, time + 0.004);
        gain.gain.exponentialRampToValueAtTime(0.0001, time + duration);
        gain.connect(context.destination);
        for (const node of [resonance, strike]) {
            node.start(time);
            node.stop(time + duration);
        }
    }

    function play(kind, count = 1) {
        if (context?.state !== 'running') return;
        const time = context.currentTime;
        if (kind === 'select') return impact(time, pitch * 1.4, 0.06, 0.045);
        if (kind === 'rewind') return impact(time, pitch * 0.65, 0.16, 0.08);
        if (['win', 'loss', 'draw'].includes(kind)) {
            impact(time, 110, 0.45, 0.13);
            if (kind === 'win') impact(time + 0.125, 840, 0.65, 0.075);
            return;
        }
        // 易位、换色都移动两个棋子。提子按实际颗数模拟落入棋笥的轻响。
        if (['易位', '换色', '联星', '冲六', '验影', '对证'].includes(kind)) {
            impact(time, pitch, length, 0.075);
            impact(time + 0.095, pitch * 0.86, length, 0.09);
            return;
        }
        if (['提子', '抢提', '夹珠', '连夹', '夺五'].includes(kind)) {
            impact(time, pitch, length, 0.095);
            const stones = Math.min(6, count);
            for (let i = 0; i < stones; i++) {
                impact(time + 0.075 + i * 0.031, pitch * (0.72 + (i % 2) * 0.04), 0.055, 0.05);
            }
            return;
        }
        if (kind === '揭棋' || kind === '暗获') {
            impact(time, pitch * 0.68, 0.13, 0.085);
            impact(time + 0.14, pitch * 1.12, 0.21, 0.095);
            return;
        }
        if (
            ['破军', '固守', '调粮', '同策', '列盾', '运粮', '借风', '盾守', '破釜'].includes(kind)
        ) {
            impact(time, 110, 0.28, 0.11);
            impact(time + 0.105, kind === '借风' ? 330 : 160, 0.36, 0.08);
            return;
        }
        if (
            ['封气', '潜入', '警徽', '翻牌', '守护', '墓讯', '狼啸', '占站', '控站'].includes(kind)
        ) {
            impact(time, pitch * 0.6, length, 0.07);
            impact(time + 0.04, cutoff * 0.9, 0.08, 0.045);
            return;
        }
        impact(time, pitch, length, 0.09);
        if (
            [
                '交锋',
                '吃子',
                '将军',
                '二将',
                '三将',
                '反击',
                '制霸',
                '伤害',
                '枪响',
                '五连',
                '六连',
                '绝路',
                '破围',
                '破阵',
                '登顶',
                '升变',
                '司令阵亡'
            ].includes(kind)
        )
            impact(time + 0.05, pitch * 0.42, length * 2.4, 0.12);
    }

    function close() {
        context?.close().catch(() => {});
        context = null;
        noise = null;
    }

    return { enable, play, close };
}
