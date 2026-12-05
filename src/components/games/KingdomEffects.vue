<template>
    <!-- 濒死状态持续到救回或阵亡，经过求桃席位时不会重置 -->
    <div class="battle-effects">
        <i
            v-if="distressSeat != null"
            class="distress-ring"
            :class="{ recovering: current?.kind === 'saved' && current.seat === distressSeat }"
            :style="{ ...effectAction.anchor(distressSeat), '--duration': duration + 'ms' }"
            aria-hidden="true"
        ></i>
        <div v-if="snapshot.rescue" class="distress-note" role="status">
            <strong>濒死求桃 · {{ snapshot.board[snapshot.rescue.victim].label }}</strong>
            <span
                >还需回复 {{ snapshot.rescue.needed }} 点 · 等待{{
                    snapshot.board[snapshot.rescue.responder].label
                }}</span
            >
        </div>

        <!-- 无三维画布时仍显示从出牌席到目标席的飞牌 -->
        <div
            v-if="current?.kind === 'card' && !rendered"
            :key="current.serial"
            class="flying-card"
            :style="trajectory"
            aria-hidden="true"
        >
            <KingdomCardFace :card="current" />
        </div>

        <!-- 技能、群体锦囊与救援都在牌桌内部结算 -->
        <template v-if="spotlight && (current.kind === 'skill' || current.attack)">
            <SkillEmblem
                v-if="current.kind === 'skill' && !rendered"
                :key="current.serial"
                :cue="current"
                :style="{ '--duration': cueMotionMs.skill + 'ms' }"
            />
            <BattleCutIn :key="'cut-' + current.serial" :cue="current" :hero="spotlight" />
        </template>
        <div
            v-else-if="spotlight"
            :key="current.serial"
            class="kingdom-spotlight"
            :class="current.kind"
            :style="{ '--duration': duration + 'ms', '--motion': cueMotionMs[current.kind] + 'ms' }"
            aria-hidden="true"
        >
            <div class="ribbon">
                <i class="portrait" :style="portraitStyle(spotlight.portrait)"></i>
                <div class="inscription">
                    <span>{{ spotlight.label }} · {{ labels[current.kind] }}</span>
                    <strong
                        >{{ current.name
                        }}<small v-if="current.convertedTo">
                            · {{ current.convertedTo }}</small
                        ></strong
                    >
                </div>
            </div>
        </div>
    </div>
</template>

<script setup>
    import { watch, computed, nextTick, onMounted, shallowRef, onBeforeUnmount } from 'vue';

    import BattleCutIn from './BattleCutIn.vue';
    import SkillEmblem from './SkillEmblem.vue';
    import KingdomCardFace from './KingdomCardFace.vue';

    import { cueMotionMs, getCueDuration } from '@/config/kingdomsDeck';
    import { portraitStyle } from '@/utils/games/portraits';

    const props = defineProps({
        snapshot: { type: Object, required: true },
        rendered: Boolean,
        seats: { type: Array, required: true }
    });
    const labels = { card: '群体锦囊', dying: '濒死', saved: '救援成功' };
    const GROUP_TRICKS = ['南蛮入侵', '万箭齐发', '桃园结义', '五谷丰登'];
    const queue = [];
    const current = shallowRef(null);
    const dyingSeat = shallowRef(null);
    let timer,
        last = 0;
    const emit = defineEmits(['cue']);
    const distressSeat = computed(() => dyingSeat.value ?? props.snapshot.rescue?.victim);
    const spotlight = computed(() => {
        const cue = current.value;
        if (!cue || (cue.kind === 'card' && !cue.attack && !GROUP_TRICKS.includes(cue.name)))
            return null;
        return props.snapshot.board[cue.seat];
    });
    const duration = computed(() => getCueDuration(current.value?.kind, !!spotlight.value));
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
            '--duration': cueMotionMs.card + 'ms'
        };
    });
    watch(
        () => props.snapshot,
        () => effectAction.collect()
    );
    onMounted(() => effectAction.collect());
    onBeforeUnmount(() => {
        clearTimeout(timer);
        current.value = null;
    });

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

        async next() {
            if (current.value?.kind === 'saved') dyingSeat.value = null;
            current.value = queue.shift() ?? null;
            if (current.value?.kind === 'dying' || current.value?.kind === 'saved')
                dyingSeat.value = current.value.seat;
            if (!current.value && !props.snapshot.rescue) dyingSeat.value = null;
            emit('cue', current.value);
            const cue = current.value;
            if (!cue) return;
            // 首次创建三维道具和更新牌面后开始计时，保留完整的展示时间。
            await nextTick();
            if (current.value === cue) timer = setTimeout(effectAction.next, duration.value);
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
        // 对局演出收在回合标记下方，立绘和字效按同一画幅缩放。
        .battle-cut {
            inset: max(34px, 6%) 3% auto auto;
            width: clamp(210px, 55%, 560px);
            max-width: 78%;
            max-height: 36%;
            aspect-ratio: 2.3;
        }
        .flying-card {
            position: absolute;
            left: var(--tx);
            top: var(--ty);
            transform: translate(-50%, -50%);
            width: clamp(50px, 9%, 95px);
            filter: drop-shadow(0 2px 4px var(--ui-base));
            animation: deal var(--duration) ease-out both;
            canvas {
                display: block;
                width: 100%;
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
            &.recovering {
                animation: relief var(--duration) ease-out both;
            }
        }
        @keyframes relief {
            to {
                opacity: 0;
                transform: translate(-50%, -50%) scale(0.72);
                border-color: #ffc38c;
            }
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
            .flying-card {
                animation: flight-end 0s var(--duration) forwards;
            }
            .distress-ring,
            .distress-ring.recovering {
                animation: none;
            }
            .distress-ring.recovering {
                opacity: 0;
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
        &.card {
            --ink: #b7d4fc;
            --glow: #5175b26b;
            --band: #182842;
            .ribbon {
                animation: formation-sweep var(--motion) ease-out both;
            }
        }
        &.dying {
            --ink: #ffada6;
            --glow: #b3223f99;
            --band: #461921;
            .ribbon {
                animation: distress-beat var(--motion) ease-out both;
            }
        }
        &.saved {
            --ink: #adeac8;
            --glow: #319b756b;
            --band: #123d32;
            .ribbon {
                animation: rescue-rise var(--motion) ease-out both;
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
    @keyframes flight-end {
        to {
            visibility: hidden;
        }
    }
    @keyframes deal {
        0% {
            left: var(--sx);
            top: var(--sy);
            transform: translate(-50%, -50%) rotate(-18deg) scale(0.68);
        }
        to {
            visibility: hidden;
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
