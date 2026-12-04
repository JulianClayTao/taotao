<template>
    <!-- 濒死状态持续到救回或阵亡，经过求桃席位时不会重置 -->
    <div class="battle-effects">
        <template v-if="snapshot.rescue">
            <i
                class="distress-ring"
                :style="effectAction.anchor(snapshot.rescue.victim)"
                aria-hidden="true"
            ></i>
            <div class="distress-note" role="status">
                <strong>濒死求桃 · {{ snapshot.board[snapshot.rescue.victim].label }}</strong>
                <span
                    >还需回复 {{ snapshot.rescue.needed }} 点 · 等待{{
                        snapshot.board[snapshot.rescue.responder].label
                    }}</span
                >
            </div>
        </template>

        <!-- 无三维画布时仍显示从出牌席到目标席的飞牌 -->
        <div
            v-if="current?.kind === 'card' && !rendered"
            :key="current.serial"
            class="flying-card"
            :style="trajectory"
            aria-hidden="true"
        >
            <small>出牌</small>
            <strong>{{ current.name }}</strong>
        </div>

        <!-- 技能、群体锦囊与救援都在牌桌内部结算 -->
        <div
            v-if="spotlight"
            :key="current.serial"
            class="kingdom-spotlight"
            :class="current.kind"
            :data-skill="current.kind === 'skill' ? current.name : null"
            :style="{ '--duration': duration + 'ms' }"
            aria-hidden="true"
        >
            <SkillEmblem v-if="current.kind === 'skill'" :cue="current" />
            <div class="ribbon">
                <i class="portrait" :style="portraitStyle"></i>
                <div class="inscription">
                    <span>{{ spotlight.label }} · {{ labels[current.kind] }}</span>
                    <strong>{{ current.name }}</strong>
                </div>
            </div>
        </div>
    </div>
</template>

<script setup>
    import { watch, computed, onMounted, shallowRef, onBeforeUnmount } from 'vue';

    import SkillEmblem from './SkillEmblem.vue';

    import { getCueDuration } from '@/config/kingdomsDeck';

    const props = defineProps({
        snapshot: { type: Object, required: true },
        rendered: Boolean,
        seats: { type: Array, required: true }
    });
    const labels = { card: '群体锦囊', skill: '发动武将技', dying: '濒死', saved: '救援成功' };
    const GROUP_TRICKS = ['南蛮入侵', '万箭齐发', '桃园结义', '五谷丰登'];
    const queue = [];
    const current = shallowRef(null);
    let timer,
        last = 0;
    const emit = defineEmits(['cue']);
    const duration = computed(() => getCueDuration(current.value?.kind));
    const spotlight = computed(() => {
        const cue = current.value;
        if (!cue || (cue.kind === 'card' && !GROUP_TRICKS.includes(cue.name))) return null;
        return props.snapshot.board[cue.seat];
    });
    const portraitStyle = computed(() => {
        const index = spotlight.value?.portrait;
        if (index == null) return {};
        // 与牌桌共用四列七行的标准武将图集。
        return {
            backgroundPosition:
                ((index % 4) / 3) * 100 + '% ' + (Math.floor(index / 4) / 6) * 100 + '%'
        };
    });
    const trajectory = computed(() => {
        const cue = current.value;
        if (!cue) return {};
        const start = effectAction.point(cue.seat),
            end = effectAction.point(cue.target);
        const selfCard = cue.kind === 'card' && cue.seat === cue.target;
        return {
            '--sx': start.x + '%',
            '--sy': start.y + '%',
            '--tx': (selfCard ? 50 : end.x) + '%',
            '--ty': (selfCard ? 50 : end.y) + '%',
            '--duration': duration.value + 'ms'
        };
    });
    watch(
        () => props.snapshot,
        () => effectAction.collect()
    );
    onMounted(() => effectAction.collect());
    onBeforeUnmount(() => clearTimeout(timer));

    const effectAction = {
        point(i) {
            return props.seats[i] ?? { x: 50, y: 50 };
        },

        anchor(i) {
            const { x, y } = effectAction.point(i);
            return { left: x + '%', top: y + '%' };
        },

        collect() {
            for (const cue of props.snapshot.cues) {
                if (cue.serial <= last) continue;
                queue.push(cue);
                last = cue.serial;
            }
            if (!current.value) effectAction.next();
        },

        next() {
            current.value = queue.shift() ?? null;
            emit('cue', current.value);
            if (current.value) timer = setTimeout(effectAction.next, duration.value);
        }
    };
</script>

<style scoped lang="scss">
    .battle-effects {
        position: absolute;
        inset: 0;
        pointer-events: none;
        overflow: hidden;
        container-type: size;
        .flying-card {
            position: absolute;
            left: var(--tx);
            top: var(--ty);
            transform: translate(-50%, -50%);
            display: grid;
            place-content: center;
            justify-items: center;
            min-width: 49px;
            min-height: 61px;
            padding: 5px 8px;
            color: #46290c;
            border: 3px double #bf8639;
            border-radius: 4px;
            background: linear-gradient(135deg, #fff2c5, #d79e5a);
            box-shadow: 0 3px 10px #21160e99;
            animation: deal var(--duration) ease-out both;
            small {
                font-size: 10px;
            }
            strong {
                font:
                    bold clamp(16px, 2vw, 26px) Georgia,
                    serif;
            }
        }
        .distress-ring {
            position: absolute;
            transform: translate(-50%, -50%);
            width: clamp(62px, 11%, 135px);
            aspect-ratio: 1;
            border-radius: 50%;
            border: 3px dashed #ff9a95;
            box-shadow:
                0 0 15px #fb395b,
                inset 0 0 24px #df304cb3;
            animation: heartbeat 1.3s ease-in-out infinite;
        }
        .distress-note {
            position: absolute;
            z-index: 3;
            top: 34px;
            left: 50%;
            transform: translateX(-50%);
            width: max-content;
            max-width: 94%;
            padding: 5px 14px;
            border-left: 4px solid #ff8984;
            background: #421a24f2;
            color: #ffded2;
            display: grid;
            text-align: center;
            line-height: 1.45;
            span {
                font-size: 12px;
            }
        }
        @media (prefers-reduced-motion: reduce) {
            .flying-card,
            .distress-ring {
                animation: none;
            }
        }
    }
    .kingdom-spotlight {
        --ink: #f6c979;
        --glow: #cb84366b;
        --band: #332017;
        position: absolute;
        inset: 0;
        pointer-events: none;
        overflow: hidden;
        display: grid;
        place-items: center;
        padding-bottom: 10cqh;
        color: var(--ink);
        background: radial-gradient(ellipse at 50% 44%, transparent 40%, var(--glow));
        animation: spotlight-fade var(--duration) linear both;
        .ribbon {
            position: relative;
            isolation: isolate;
            display: flex;
            align-items: center;
            justify-content: center;
            gap: clamp(10px, 3cqw, 44px);
            width: 100%;
            &::before {
                content: '';
                position: absolute;
                z-index: -1;
                inset: 8% -2%;
                transform: rotate(-3deg);
                background: linear-gradient(90deg, transparent, var(--band) 33% 67%, transparent);
                border-block: 1px solid var(--ink);
                box-shadow: 0 5px 24px var(--glow);
            }
        }
        .portrait {
            width: clamp(44px, 16cqmin, 116px);
            aspect-ratio: 1;
            background: url('@/assets/arcade/standardGenerals.webp') 0 0 / 400% 700%;
            border: 2px solid var(--ink);
            outline: 1px solid var(--ink);
            outline-offset: 3px;
            transform: rotate(-3deg);
            box-shadow: 0 6px 18px #0a101dcc;
        }
        .inscription {
            display: grid;
            text-shadow: 0 2px 5px #080d14;
            span {
                font: 600 clamp(12px, 1.4cqw, 18px) var(--arcade-mono);
                letter-spacing: 0.12em;
            }
            strong {
                font:
                    800 clamp(24px, 7cqmin, 64px)/1.12 'KaiTi',
                    'STKaiti',
                    serif;
                letter-spacing: 0.12em;
                color: #fff4d5;
            }
        }
        &.skill {
            --glow: color-mix(in srgb, var(--ink) 32%, transparent);
            &[data-skill='武圣'],
            &[data-skill='急救'] {
                --ink: #a5e7ba;
                --band: #17352e;
            }
            &[data-skill='龙胆'],
            &[data-skill='集智'],
            &[data-skill='英姿'] {
                --ink: #b5deef;
                --band: #142c40;
            }
            &[data-skill='苦肉'],
            &[data-skill='枭姬'] {
                --ink: #f5afad;
                --band: #401e29;
            }
            .ribbon {
                animation: seal-strike var(--duration) ease-out both;
            }
        }
        &.card {
            --ink: #b7d4fc;
            --glow: #5175b26b;
            --band: #182842;
            .ribbon {
                animation: formation-sweep var(--duration) ease-out both;
            }
        }
        &.dying {
            --ink: #ffada6;
            --glow: #b3223f99;
            --band: #461921;
            .ribbon {
                animation: distress-beat var(--duration) ease-out both;
            }
        }
        &.saved {
            --ink: #adeac8;
            --glow: #319b756b;
            --band: #123d32;
            .ribbon {
                animation: rescue-rise var(--duration) ease-out both;
            }
        }
        @media (prefers-reduced-motion: reduce) {
            background: none;
            &,
            .ribbon {
                animation: none !important;
            }
        }
    }

    @keyframes spotlight-fade {
        0%,
        100% {
            opacity: 0;
        }
        16%,
        82% {
            opacity: 1;
        }
    }
    @keyframes seal-strike {
        from {
            transform: scale(1.14) rotate(-2deg);
        }
        32% {
            transform: scale(0.98);
        }
        60%,
        to {
            transform: none;
        }
    }
    @keyframes formation-sweep {
        from {
            transform: translateX(-24%);
        }
        40%,
        to {
            transform: none;
        }
    }
    @keyframes distress-beat {
        0%,
        52% {
            transform: scale(1.05);
        }
        28%,
        to {
            transform: none;
        }
    }
    @keyframes rescue-rise {
        from {
            transform: translateY(26px);
        }
        55%,
        to {
            transform: none;
        }
    }
    @keyframes deal {
        0% {
            left: var(--sx);
            top: var(--sy);
            transform: translate(-50%, -50%) rotate(-18deg) scale(0.68);
        }
        75%,
        100% {
            left: var(--tx);
            top: var(--ty);
            transform: translate(-50%, -50%) rotate(3deg);
        }
    }
    @keyframes heartbeat {
        50% {
            transform: translate(-50%, -50%) scale(1.12);
        }
    }
</style>
