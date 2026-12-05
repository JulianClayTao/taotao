<template>
    <!-- 人物和斜切光带共享牌桌区域，文字独立排版以保持小屏可读性 -->
    <div
        class="battle-cut"
        :class="{ quiet, attack: cue.attack, thunder: cue.name === '雷杀', preview }"
        :style="colors"
        aria-hidden="true"
    >
        <div class="speed-panel"></div>
        <div v-if="portrait" class="fighter" :class="{ pose }"><i :style="portrait"></i></div>
        <div class="brush-fire"></div>

        <!-- 只显示实际发动者、技能或打出的牌 -->
        <div class="lettering">
            <span class="hero-name">{{ hero.label }}</span>
            <strong>{{ cue.name }}</strong>
            <small v-if="cue.convertedTo">化{{ cue.convertedTo }}</small>
        </div>
    </div>
</template>

<script setup>
    import { computed } from 'vue';

    import { skillShows } from '@/config/skillShows';
    import { actionPoses } from '@/config/kingdomsArt';
    import { cueMotionMs, getCueDuration } from '@/config/kingdomsDeck';
    import { portraitStyle } from '@/utils/games/portraits';

    const props = defineProps({
        hero: { type: Object, required: true },
        cue: { type: Object, required: true },
        preview: Boolean
    });
    const pose = computed(() => {
        if (props.hero.label === '华佗' && props.cue.attack) return null;
        return actionPoses[props.hero.label];
    });
    const quiet = computed(() =>
        ['bloom', 'join', 'orbit', 'gather', 'balance'].includes(skillShows[props.cue.name]?.motion)
    );
    const colors = computed(() => {
        let accent = skillShows[props.cue.name]?.color ?? '#ffc05a';
        if (props.cue.name === '雷杀') accent = '#bb9cff';
        if (props.cue.name === '火杀') accent = '#ff824f';
        return {
            '--rim': accent,
            '--motion': cueMotionMs[props.cue.kind] + 'ms',
            '--duration': getCueDuration(props.cue.kind, props.cue.attack) + 'ms'
        };
    });
    const portrait = computed(() => {
        if (pose.value) return { backgroundPosition: pose.value };
        return portraitStyle(props.hero.portrait);
    });
</script>

<style scoped lang="scss">
    @font-face {
        font-family: 'Battle Brush';
        src: url('@/assets/arcade/skills/battleBrush.woff2') format('woff2');
        font-display: swap;
    }
    .battle-cut {
        position: absolute;
        z-index: 1;
        inset: 0;
        isolation: isolate;
        overflow: hidden;
        container-type: size;
        pointer-events: none;
        --cut: polygon(3% 30%, 100% 4%, 100% 74%, 0 95%, 9% 84%, 0 85%, 14% 71%, 6% 71%, 19% 57%);
        animation: cut-exposure var(--duration) ease-out both;
        .speed-panel {
            position: absolute;
            inset: 5% -2% 9% 3%;
            clip-path: var(--cut);
            background:
                repeating-linear-gradient(
                    -12deg,
                    transparent 0 9px,
                    #ffffff0d 10px,
                    transparent 12px 22px
                ),
                linear-gradient(
                    100deg,
                    transparent 4%,
                    #17122b75 24%,
                    #21172fdd 56%,
                    color-mix(in srgb, var(--rim) 44%, #231b34) 97%
                );
        }
        .fighter {
            position: absolute;
            width: min(61%, 139cqh);
            height: 91%;
            right: 1%;
            top: 1%;
            clip-path: polygon(14% 14%, 100% 0, 99% 76%, 0 100%, 9% 81%, 3% 81%);
            mask-image: linear-gradient(106deg, transparent 2%, #000 30% 85%, transparent);
            animation: fighter-entry var(--motion) cubic-bezier(0.12, 0.7, 0.24, 1) both;
            i {
                position: absolute;
                width: 100%;
                aspect-ratio: 1;
                top: 48%;
                transform: translateY(-46%);
                background-image: url('@/assets/arcade/standardGenerals.webp');
                background-size: 400% 700%;
            }
        }
        .brush-fire {
            position: absolute;
            inset: 5% 20% 0 4%;
            background: url('@/assets/arcade/skills/flameArc.webp') center / contain no-repeat;
            transform-origin: 28% 65%;
            animation: ink-sweep var(--motion) cubic-bezier(0.17, 0.85, 0.23, 1) both;
        }
        .lettering {
            position: absolute;
            left: 33%;
            top: 51%;
            transform: translate(-50%, -50%) rotate(-7deg);
            display: grid;
            justify-items: center;
            color: #fff0cb;
            .hero-name,
            small {
                color: #fff3cb;
                font:
                    800 clamp(11px, 3.8cqmin, 22px)/1.25 'KaiTi',
                    serif;
                letter-spacing: 0.14em;
                padding: 0.04em 0.45em;
                background: #331e2dee;
                border-left: 3px solid var(--rim);
            }
            .hero-name {
                justify-self: start;
            }
            small {
                justify-self: end;
            }
            strong {
                font:
                    400 clamp(43px, 25cqmin, 142px)/1 'Battle Brush',
                    'KaiTi',
                    serif;
                letter-spacing: -0.08em;
                padding-right: 0.12em;
                color: #fff2cb;
                -webkit-text-stroke: 0.055em #48211f;
                paint-order: stroke fill;
                text-shadow:
                    0.015em 0.033em #ffb63d,
                    0.036em 0.064em #341720,
                    0 0 0.13em #e35d16;
            }
        }
        &.quiet {
            .brush-fire {
                background:
                    radial-gradient(ellipse at 34% 65%, #fff2b8a8 0, transparent 3%),
                    radial-gradient(ellipse at 52% 50%, #ffd18d66 0, transparent 28%),
                    radial-gradient(ellipse at 70% 40%, #ffdfbb99 0, transparent 4%),
                    radial-gradient(ellipse at 43% 64%, #f1ac693d 0, transparent 55%);
                animation-name: healing-ink;
            }
            .fighter {
                animation-name: healing-entry;
            }
        }
        &.thunder .brush-fire {
            filter: hue-rotate(235deg);
        }
        &.attack {
            .speed-panel {
                inset: 13% -2% 19% 22%;
            }
            .fighter {
                height: 76%;
                top: 8%;
                width: min(49%, 103cqh);
            }
            .lettering {
                left: 52%;
            }
            .brush-fire {
                inset: 8% 16% 4% 25%;
            }
        }
        &.preview {
            animation-name: preview-exposure;
        }
        .fighter.pose {
            top: auto;
            right: 4%;
            bottom: 3%;
            height: auto;
            width: min(58%, 96cqh);
            aspect-ratio: 1;
            clip-path: none;
            mask-image: linear-gradient(#000 83%, transparent);
            i {
                inset: 0;
                transform: none;
                background-image: url('@/assets/arcade/skills/actionPoses.webp');
                background-size: 200% 200%;
            }
        }
        @media (prefers-reduced-motion: reduce) {
            &,
            .fighter,
            .brush-fire {
                animation: none;
            }
        }
    }
    @keyframes cut-exposure {
        0% {
            opacity: 0;
        }
        12%,
        78% {
            opacity: 1;
        }
        100% {
            opacity: 0;
        }
    }
    @keyframes preview-exposure {
        from {
            opacity: 0;
        }
        17%,
        to {
            opacity: 1;
        }
    }
    @keyframes fighter-entry {
        from {
            transform: translateX(34%) skewX(-6deg);
            opacity: 0;
        }
        25% {
            transform: translateX(-2%);
            opacity: 1;
        }
        to {
            transform: translateX(1%);
        }
    }
    @keyframes healing-entry {
        from {
            transform: translateX(6%);
            opacity: 0;
        }
        45%,
        to {
            opacity: 1;
            transform: none;
        }
    }
    @keyframes ink-sweep {
        from {
            transform: scale(0.4, 0.76) rotate(-8deg);
        }
        36% {
            transform: scale(1.08, 1);
        }
        to {
            transform: scale(1.1, 1.04);
        }
    }
    @keyframes healing-ink {
        from {
            transform: translateY(8%) scale(0.84);
        }
        to {
            transform: none;
        }
    }
</style>
