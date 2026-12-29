<template>
    <!-- 装饰层让出所有指针事件，鼠标仍可直接操作三维展品 -->
    <canvas v-if="decorated" ref="art" class="bench-art" aria-hidden="true"></canvas>
    <button
        v-if="decorated"
        class="corner-control"
        type="button"
        :aria-label="cornerLabel"
        :title="cornerLabel"
        @pointerenter="benchAction.preview"
        @click="benchAction.preview"
    ></button>
    <button
        v-if="decorated"
        class="side-control"
        type="button"
        :aria-label="sideLabel"
        :title="sideLabel"
        :disabled="loading"
        @pointerenter="benchAction.preview"
        @click="benchAction.cycle"
    ></button>

    <!-- 关闭装饰时，仍在山坡上展示种下的花朵 -->
    <div v-if="kind === 'learn' && !decorated" class="garden" aria-hidden="true">
        <i
            v-for="(flower, index) in flowers"
            v-show="planted.includes(index)"
            :key="flower.id"
            class="petal"
            :style="{ '--sample': flower.color }"
        ></i>
    </div>

    <!-- 每个展区的小实验使用原生按钮，选区切换时保留实验进度 -->
    <div class="bench-row">
        <div class="bench" :class="kind" role="group" :aria-label="title">
            <header
                ><span>{{ title }}</span>
                <output v-if="kind === 'learn'">{{ planted.length }} / 3</output>
            </header>
            <div class="samples">
                <button
                    v-for="(item, index) in items"
                    :key="item.id"
                    type="button"
                    :disabled="loading"
                    :style="{ '--sample': item.color }"
                    :aria-pressed="kind === 'learn' ? planted.includes(index) : selected === index"
                    @click="benchAction.use(index)"
                >
                    <i class="token" :class="{ petal: kind === 'learn' }" aria-hidden="true"></i
                    ><span>{{ item.label }}</span>
                </button>
            </div>
        </div>
        <!-- 投影热区与绘图共用同一尺寸 -->
        <button
            ref="projection"
            v-if="decorated"
            class="projection-control"
            type="button"
            :aria-label="projectionLabel"
            :title="projectionLabel"
            @click="emit('project')"
        ></button>
    </div>
</template>
<script setup>
    import { ref, watch, computed } from 'vue';

    import { lamps, flowers, finishes } from '@/config/exhibitBench';

    const props = defineProps({
        kind: { type: String, required: true },
        cue: { type: Object, default: null },
        paint: { type: Function, default: null },
        active: Boolean,
        loading: Boolean
    });
    const SHOW_MS = 1250;
    const art = ref(null);
    const projection = ref(null);
    const selected = ref(props.kind === 'tools' ? 0 : -1);
    const planted = ref([]);
    let media;
    let frame = 0;
    let started = -Infinity;
    let layout, resetTimer;
    const emit = defineEmits(['use', 'project']);
    const decorated = computed(() => !!props.paint && props.active);
    const projectionLabel = computed(
        () =>
            ({ tools: '扫描狐狸全息投影', learn: '唤起纸鸢与蝴蝶', games: '启动星门双炮台' })[
                props.kind
            ]
    );
    const items = computed(() => ({ tools: finishes, learn: flowers, games: lamps })[props.kind]);
    const title = computed(
        () => ({ tools: '材质试样', learn: '种花', games: '桌游灯光' })[props.kind]
    );
    const sideLabel = computed(
        () =>
            ({ tools: '切换试样球材质', learn: '照料下一株花', games: '切换灯阵颜色' })[props.kind]
    );
    const cornerLabel = computed(
        () => ({ tools: '展开分层图', learn: '吹动小白云', games: '点亮霓虹箭头' })[props.kind]
    );

    // 仅当前展区开启特效时才创建画布和布局观察器。
    watch(
        decorated,
        (enabled, previous, onCleanup) => {
            if (!enabled) return;
            media = window.matchMedia('(prefers-reduced-motion: reduce)');
            const observer = new ResizeObserver(benchAction.resize);
            observer.observe(art.value);
            observer.observe(projection.value);
            media.addEventListener('change', benchAction.draw);
            onCleanup(() => {
                observer.disconnect();
                media.removeEventListener('change', benchAction.draw);
                cancelAnimationFrame(frame);
                clearTimeout(resetTimer);
                started = -Infinity;
            });
        },
        { flush: 'post' }
    );

    watch(
        () => props.cue,
        () => {
            if (decorated.value) benchAction.draw();
        }
    );

    const benchAction = {
        resize() {
            if (!decorated.value || !projection.value) return;
            const base = art.value.getBoundingClientRect();
            const hit = projection.value.getBoundingClientRect();
            const heading = art.value.closest('.bay').querySelector('h2').getBoundingClientRect();
            const scale = hit.width / 146;
            layout = {
                x: hit.left - base.left + hit.width / 2,
                y: hit.top - base.top + 132 * scale,
                scale,
                title: { x: heading.right - base.left + 8, y: heading.bottom - base.top - 8 }
            };
            benchAction.draw();
        },

        preview(event) {
            if (event.type === 'pointerenter' && (event.pointerType === 'touch' || event.buttons))
                return;
            started = performance.now();
            benchAction.draw();
        },

        cycle() {
            benchAction.use((selected.value + 1) % items.value.length);
        },

        use(index) {
            selected.value = index;
            if (props.kind === 'learn') {
                if (planted.value.includes(index)) {
                    planted.value = planted.value.filter((slot) => slot !== index);
                } else {
                    planted.value.push(index);
                    emit('use', 'bloom');
                }
            } else {
                emit('use', items.value[index].id);
            }
            if (!decorated.value) return;
            started = performance.now();
            benchAction.draw();
        },

        draw() {
            cancelAnimationFrame(frame);
            clearTimeout(resetTimer);
            const canvas = art.value;
            if (!decorated.value || !canvas?.clientWidth || !canvas.clientHeight) return;
            const ratio = Math.min(window.devicePixelRatio || 1, 2);
            const w = canvas.clientWidth,
                h = canvas.clientHeight;
            if (canvas.width !== Math.round(w * ratio) || canvas.height !== Math.round(h * ratio)) {
                canvas.width = Math.round(w * ratio);
                canvas.height = Math.round(h * ratio);
            }
            const ctx = canvas.getContext('2d');
            if (!ctx) return;
            ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
            ctx.clearRect(0, 0, w, h);
            const now = performance.now();
            const progress = media?.matches ? 1 : Math.min(1, (now - started) / 750);
            let show = null;
            if (props.cue?.kind === props.kind) {
                const age = now - props.cue.at;
                if (age < SHOW_MS) {
                    show = media.matches ? 0.55 : age / SHOW_MS;
                    if (media.matches) resetTimer = setTimeout(benchAction.draw, SHOW_MS - age);
                }
            }
            props.paint(
                ctx,
                w,
                h,
                props.kind,
                selected.value,
                planted.value,
                progress,
                layout,
                show,
                props.cue?.source
            );
            if (progress < 1 || (show !== null && !media.matches))
                frame = requestAnimationFrame(benchAction.draw);
        }
    };
</script>
<style scoped lang="scss">
    .bench-art {
        position: absolute;
        inset: 0;
        width: 100%;
        height: var(--stage-height);
        pointer-events: none;
    }
    .bench-row {
        display: flex;
        align-items: center;
        gap: 6px;
    }
    .projection-control {
        position: absolute;
        left: 44.5%;
        top: calc(var(--stage-height) * 0.62);
        width: min(10%, 16vh, 156px);
        aspect-ratio: 146 / 210;
        transform: translate(-50%, -62.86%);
        border: 1px solid transparent;
        background: transparent;
        padding: 0;
        border-radius: 9px;
        cursor: pointer;
        z-index: 3;
        &:hover,
        &:focus-visible {
            border-color: color-mix(in srgb, var(--hue) 52%, transparent);
            background: color-mix(in srgb, var(--hue) 4%, transparent);
        }
    }
    .corner-control,
    .side-control {
        position: absolute;
        z-index: 3;
        background: transparent;
        border: 1px solid transparent;
        border-radius: 14px;
        cursor: pointer;
        &:hover,
        &:focus-visible {
            border-color: color-mix(in srgb, var(--hue) 45%, transparent);
            background: color-mix(in srgb, var(--hue) 4%, transparent);
        }
    }
    .side-control {
        right: 5.6%;
        top: calc(var(--stage-height) * 0.57);
        width: clamp(48px, 8%, 140px);
        height: clamp(70px, 24%, 175px);
        transform: translate(50%, -50%);
    }
    .corner-control {
        left: 5.1%;
        top: calc(min(var(--stage-height) * 0.085, 42px) - 12px);
        width: min(13%, 209px);
        height: 35px;
    }

    .petal {
        display: block;
        width: 9px;
        height: 9px;
        margin-inline: 6px;
        border-radius: 50%;
        background: #fdaf24;
        box-shadow:
            0 -6px var(--sample),
            6px -1px var(--sample),
            4px 6px var(--sample),
            -4px 6px var(--sample),
            -6px -1px var(--sample);
    }
    .garden {
        pointer-events: none;
        position: absolute;
        right: 6%;
        top: calc(var(--stage-height) - 56px);
        display: flex;
        gap: 24px;
        .petal {
            position: relative;
            scale: 1.75;
            &::after {
                content: '';
                position: absolute;
                width: 3px;
                height: 17px;
                top: 14px;
                left: 3px;
                background: #40834a;
                border-radius: 2px;
            }
            &:nth-child(2) {
                scale: 2.2;
                top: -8px;
            }
        }
    }
    .bench {
        display: flex;
        align-items: center;
        gap: clamp(8px, 1.2vw, 20px);
        white-space: nowrap;
        header {
            font-weight: 700;
            color: var(--ink);
            output {
                margin-left: 8px;
                font-size: 13px;
                color: var(--accent);
            }
        }
        .samples {
            display: flex;
            gap: var(--button-gap);
        }
        .token:not(.petal) {
            display: block;
            width: 21px;
            height: 21px;
        }
        &.tools .token {
            border-radius: 50%;
            background: radial-gradient(circle at 34% 25%, white, var(--sample) 26%, #263d4c 83%);
        }
        &.tools button:nth-child(2) .token {
            background: linear-gradient(
                155deg,
                #f6fbff 9%,
                #7191a6 40%,
                #152539 48%,
                #bfdae8 65%,
                #687e92
            );
        }
        &.tools button:nth-child(3) .token {
            background: radial-gradient(circle at 32% 25%, #f1b997, #b27359 70%, #84574a);
        }
        &.games .token {
            border-radius: 50%;
            background: var(--sample);
            box-shadow:
                inset 1px 2px 3px #ffffff85,
                inset -1px -3px 5px #0002;
        }
    }
    @media (min-width: 761px) and (max-width: 1080px) {
        .bench header {
            display: none;
        }
    }
    @media (max-width: 760px) {
        .corner-control {
            top: 5px;
            left: 8px;
            width: 89px;
            height: 34px;
        }
        .side-control {
            top: 134px;
            right: 30px;
            width: 51px;
            height: 68px;
        }
        .projection-control {
            left: 12%;
            width: min(16%, 74px);
        }
        .garden {
            right: 5%;
            top: calc(var(--stage-height) - 52px);
            gap: 10px;
            transform: scale(0.74);
            transform-origin: right center;
            z-index: 1;
        }
        .bench {
            .token:not(.petal) {
                width: 18px;
                height: 18px;
            }
            header output {
                margin-left: 4px;
            }
        }
    }
    @media (max-width: 380px) {
        .bench header {
            display: none;
        }
    }
</style>
