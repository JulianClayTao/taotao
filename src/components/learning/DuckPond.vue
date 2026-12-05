<template>
    <!-- 立体观察窗；同一条时间线也驱动无 WebGL 时的十格池塘 -->
    <div class="pond" role="group" :aria-label="description">
        <span class="sun" aria-hidden="true"></span>
        <div ref="host" class="viewport" aria-hidden="true"></div>
        <div v-if="fallback" class="ten-frame">
            <div v-for="slot in 10" :key="slot">
                <button
                    v-if="slot <= visible && interactive"
                    class="duck-cell"
                    :class="{ invite: slot === 1 && !counted.length }"
                    :aria-label="stageAction.label(slot)"
                    @click="emit('pick', slot)"
                    >🦆<b v-if="counted.includes(slot)">{{ counted.indexOf(slot) + 1 }}</b></button
                >
                <span v-else-if="slot <= visible" aria-hidden="true">🦆</span>
            </div>
        </div>
        <template v-else-if="interactive">
            <button
                v-for="(position, index) in targets"
                :key="index"
                class="duck-target"
                :class="{ invite: index === 0 && !counted.length }"
                :style="position"
                :aria-label="stageAction.label(index + 1)"
                @click="emit('pick', index + 1)"
            >
                <b v-if="counted.includes(index + 1)">{{ counted.indexOf(index + 1) + 1 }}</b>
            </button>
        </template>
        <span class="tag">{{ cue }}</span>
        <strong v-if="interactive && (counted.length || !visible)" class="counter"
            >已数 {{ counted.length }} 只</strong
        >
    </div>
</template>
<script setup>
    import { ref, watch, computed, onMounted, onBeforeUnmount } from 'vue';

    import { createDuckPond } from '@/services/learning/duckPond';

    const props = defineProps({
        start: { type: Number, required: true },
        change: { type: Number, required: true },
        adding: Boolean,
        phase: { type: String, required: true },
        counted: { type: Array, required: true },
        tap: { type: Object, default: null }
    });
    const host = ref(null);
    const fallback = ref(false);
    const visible = ref(props.start);
    const targets = ref([]);
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    let scene = null;
    let frame = 0;
    let progress = 0;
    const emit = defineEmits(['arrived', 'pick']);
    const interactive = computed(() => props.phase === 'look' || props.phase === 'ask');
    const description = computed(() => `池塘里有 ${visible.value} 只小鸭。`);
    const cue = computed(() => {
        if (props.phase === 'swim') return props.adding ? '看谁游来了…' : '看谁游走了…';
        if (props.phase === 'done') return '★ 观察完成';
        if (!visible.value) return '池塘里一只也没有啦';
        if (props.tap?.repeated) return '嘎！这只已经数过啦';
        if (props.counted.length === visible.value) return '每一只都数到了！';
        return props.counted.length ? '再点一只没有数字的小鸭' : '点点小鸭，一起数';
    });

    watch(
        () => [props.start, props.change, props.adding, props.phase],
        () => stageAction.sync()
    );
    watch(
        () => props.tap,
        (tap) => {
            if (!tap || !interactive.value) return;
            cancelAnimationFrame(frame);
            if (!scene || motion.matches) {
                stageAction.draw(progress);
                return;
            }
            const began = performance.now();
            const bounce = (now) => {
                const fraction = Math.min(1, Math.max(0, (now - began) / 380));
                stageAction.draw(progress, 0, Math.sin(fraction * Math.PI));
                if (fraction < 1) frame = requestAnimationFrame(bounce);
            };
            stageAction.draw(progress);
            frame = requestAnimationFrame(bounce);
        }
    );

    onMounted(() => {
        try {
            scene = createDuckPond(host.value, (positions) => {
                targets.value = positions;
            });
        } catch {
            fallback.value = true;
        }
        host.value.addEventListener('webglcontextlost', stageAction.lost, true);
        motion.addEventListener('change', stageAction.sync);
        stageAction.sync();
    });

    onBeforeUnmount(() => {
        cancelAnimationFrame(frame);
        motion.removeEventListener('change', stageAction.sync);
        host.value.removeEventListener('webglcontextlost', stageAction.lost, true);
        scene?.dispose();
    });

    const stageAction = {
        label(slot) {
            const order = props.counted.indexOf(slot);
            return order < 0 ? `点数小鸭 ${slot}` : `小鸭 ${slot}，已数过，第 ${order + 1} 只`;
        },

        draw(value, greeting = 0, bounce = 0) {
            progress = value;
            const moved = Math.floor(value);
            visible.value = props.start + (props.adding ? moved : -moved);
            scene?.draw(props, value, greeting, bounce);
        },

        sync() {
            cancelAnimationFrame(frame);
            if (props.phase === 'look' && scene && !motion.matches) {
                stageAction.draw(0);
                const began = performance.now();
                const greet = (now) => {
                    const beat = Math.max(0, (now - began) / 720);
                    stageAction.draw(0, beat);
                    if (beat < 1 + props.start * 0.15) frame = requestAnimationFrame(greet);
                };
                frame = requestAnimationFrame(greet);
                return;
            }
            if (props.phase !== 'swim') {
                stageAction.draw(props.phase === 'look' ? 0 : props.change);
                return;
            }
            if (motion.matches) {
                stageAction.draw(props.change);
                emit('arrived');
                return;
            }
            const began = performance.now();
            const tick = (now) => {
                const amount = Math.min(props.change, (now - began) / 720);
                stageAction.draw(Math.max(0, amount));
                if (amount >= props.change) emit('arrived');
                else frame = requestAnimationFrame(tick);
            };
            frame = requestAnimationFrame(tick);
        },

        lost() {
            fallback.value = true;
            scene?.dispose();
            scene = null;
        }
    };
</script>
<style scoped lang="scss">
    .pond {
        position: relative;
        isolation: isolate;
        overflow: hidden;
        height: clamp(215px, 26vw, 370px);
        border-radius: 16px;
        background:
            radial-gradient(ellipse at 50% 82%, #8bc4a5 0, transparent 43%),
            linear-gradient(155deg, #c9ede4, #e9f4d8 70%, #f8edbf);
        &::before,
        &::after {
            content: '';
            position: absolute;
            z-index: -1;
            height: 21%;
            width: 58%;
            bottom: -11%;
            border-radius: 50%;
            background: #8bbf94;
            transform: rotate(7deg);
        }
        &::after {
            right: -8%;
            bottom: -13%;
            transform: rotate(-8deg);
            background: #a0cda0;
        }
        .sun {
            position: absolute;
            right: 8%;
            top: 10%;
            width: clamp(28px, 4vw, 55px);
            aspect-ratio: 1;
            border-radius: 50%;
            background: #fff4bc;
            box-shadow: 0 0 0 8px #fff5c040;
        }
        .viewport {
            position: absolute;
            inset: 0;
            :deep(canvas) {
                display: block;
                width: 100%;
                height: 100%;
            }
        }
        .tag,
        .counter {
            pointer-events: none;
            position: absolute;
            font-size: 12px;
            letter-spacing: 0.1em;
        }
        .tag {
            left: 14px;
            top: 14px;
            border-radius: 18px;
            background: #fffceb;
            box-shadow: 0 2px 0 #83aa94;
            padding: 6px 12px;
            color: #335e50;
            font-weight: 700;
        }
        .counter {
            right: 12px;
            bottom: 12px;
            border-radius: 20px;
            padding: 5px 12px;
            background: #21584b;
            color: white;
            font-size: 18px;
        }
        .ten-frame {
            position: absolute;
            inset: 20% 8%;
            display: grid;
            grid-template-columns: repeat(5, 1fr);
            grid-template-rows: repeat(2, 1fr);
            gap: 3px;
            border: 5px solid #a5c595;
            border-radius: 18px;
            padding: 8px;
            background: #80cfbf;
            > div {
                display: grid;
                place-items: center;
                border-radius: 9px;
                background: #b2e6d4;
                font-size: clamp(20px, 4vw, 40px);
            }
        }
        button.duck-target,
        button.duck-cell {
            border: 0;
            background: transparent;
            box-shadow: none;
            padding: 0;
            min-height: 0;
            border-radius: 35%;
            touch-action: manipulation;
            &.invite::before {
                content: '';
                position: absolute;
                inset: 0;
                border-radius: 50%;
                border: 2px dashed #356e5b;
                pointer-events: none;
                @media (prefers-reduced-motion: no-preference) {
                    animation: beckon 1.4s ease-out 2;
                }
            }
            b {
                position: absolute;
                top: 0;
                right: 0;
                padding: 1px 4px;
                border-radius: 12px;
                background: #215847;
                color: white;
                border: 2px solid #fff8d8;
                font: 800 16px/1.15 sans-serif;
                @media (prefers-reduced-motion: no-preference) {
                    animation: stamp 0.28s ease-out;
                }
                pointer-events: none;
            }
        }
        .duck-target {
            position: absolute;
            min-width: 44px;
            transform: translate(-50%, -50%);
        }
        .duck-cell {
            position: relative;
            width: 100%;
            height: 100%;
            font-size: inherit;
        }
    }
    @keyframes beckon {
        50% {
            transform: scale(1.16);
            opacity: 0.4;
        }
    }
    @keyframes stamp {
        from {
            transform: translateY(-6px) scale(1.35);
        }
    }
</style>
