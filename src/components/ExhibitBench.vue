<template>
    <!-- 装饰层让出所有指针事件，鼠标仍可直接操作三维展品 -->
    <canvas ref="art" class="bench-art" aria-hidden="true"></canvas>
    <button
        class="corner-control"
        type="button"
        :aria-label="cornerLabel"
        :title="cornerLabel"
        @pointerenter="benchAction.preview"
        @click="benchAction.preview"
    ></button>
    <button
        class="side-control"
        type="button"
        :aria-label="sideLabel"
        :title="sideLabel"
        :disabled="loading"
        @pointerenter="benchAction.preview"
        @click="benchAction.cycle"
    ></button>

    <!-- 每个展区的小实验使用原生按钮，选区切换时保留实验进度 -->
    <div class="bench-row">
        <div class="bench" :class="kind" role="group" :aria-label="title">
            <header
                ><span>{{ title }}</span
                ><i aria-hidden="true"></i>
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
                    <i class="token" aria-hidden="true"></i><span>{{ item.label }}</span>
                </button>
            </div>
        </div>
        <!-- 热区与绘图共用同一尺寸，紧凑布局把投影收进实验台 -->
        <button
            ref="projection"
            class="projection-control"
            type="button"
            :aria-label="projectionLabel"
            :title="projectionLabel"
            @click="emit('project')"
        ></button>
    </div>
</template>
<script setup>
    import { ref, watch, computed, nextTick, onMounted, onBeforeUnmount } from 'vue';

    import { lamps, flowers, finishes } from '@/config/exhibitBench';
    import { paintBench } from '@/services/hall/benchArt';

    const props = defineProps({
        kind: { type: String, required: true },
        cue: { type: Object, default: null },
        active: Boolean,
        loading: Boolean
    });
    const SHOW_MS = 1250;
    const art = ref(null);
    const projection = ref(null);
    const selected = ref(props.kind === 'tools' ? 0 : -1);
    const planted = ref([]);
    let observer, media;
    let frame = 0;
    let started = -Infinity;
    let layout, resetTimer;
    const emit = defineEmits(['use', 'project']);
    const projectionLabel = computed(
        () =>
            ({ tools: '扫描狐狸全息投影', learn: '唤起纸鸢与蝴蝶', games: '启动星门双炮台' })[
                props.kind
            ]
    );
    const items = computed(() => ({ tools: finishes, learn: flowers, games: lamps })[props.kind]);
    const title = computed(
        () => ({ tools: '材质试样', learn: '种一座小花园', games: '街机打灯台' })[props.kind]
    );
    const sideLabel = computed(
        () =>
            ({ tools: '切换试样球材质', learn: '照料下一株花', games: '切换灯阵颜色' })[props.kind]
    );
    const cornerLabel = computed(
        () => ({ tools: '展开分层图', learn: '吹动小白云', games: '点亮霓虹箭头' })[props.kind]
    );

    watch(
        () => props.active,
        async (active) => {
            started = -Infinity;
            cancelAnimationFrame(frame);
            if (active) {
                await nextTick();
                benchAction.resize();
            }
        }
    );
    watch(
        () => props.cue,
        () => {
            if (props.active) benchAction.draw();
        }
    );
    onMounted(() => {
        media = window.matchMedia('(prefers-reduced-motion: reduce)');
        observer = new ResizeObserver(benchAction.resize);
        observer.observe(art.value);
        observer.observe(projection.value);
        media.addEventListener('change', benchAction.draw);
    });
    onBeforeUnmount(() => {
        observer?.disconnect();
        media?.removeEventListener('change', benchAction.draw);
        cancelAnimationFrame(frame);
        clearTimeout(resetTimer);
    });
    const benchAction = {
        resize() {
            if (!props.active || !projection.value) return;
            const base = art.value.getBoundingClientRect();
            const hit = projection.value.getBoundingClientRect();
            const heading = art.value
                .closest('.workbench')
                .querySelector('h2')
                .getBoundingClientRect();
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
            started = performance.now();
            benchAction.draw();
        },

        draw() {
            cancelAnimationFrame(frame);
            clearTimeout(resetTimer);
            const canvas = art.value;
            if (!props.active || !canvas?.clientWidth || !canvas.clientHeight) return;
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
            paintBench(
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
        height: 100%;
        pointer-events: none;
    }
    .bench-row {
        display: flex;
        align-items: center;
        gap: 6px;
    }
    .projection-control {
        position: absolute;
        left: 45.4%;
        top: 61%;
        width: min(11.87%, 196px);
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
    @media (max-width: 1240px) {
        .projection-control {
            position: relative;
            left: auto;
            top: auto;
            transform: none;
            width: clamp(48px, 6vw, 66px);
            flex: none;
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
        top: 57%;
        width: clamp(48px, 8%, 140px);
        height: clamp(70px, 24%, 175px);
        transform: translate(50%, -50%);
    }
    .corner-control {
        left: 5.1%;
        top: calc(min(8.5%, 42px) - 12px);
        width: min(13%, 209px);
        height: 35px;
    }
    .bench {
        position: relative;
        z-index: 2;
        margin: 0 8px;
        width: fit-content;
        max-width: calc(100% - 16px);
        padding: 10px 14px 12px;
        background: linear-gradient(105deg, #142830e8, #102129b8);
        border: 1px solid color-mix(in srgb, var(--hue) 30%, transparent);
        border-radius: 4px 15px 4px 4px;
        box-shadow: inset 2px 0 color-mix(in srgb, var(--hue) 66%, transparent);
        header,
        .samples,
        button {
            display: flex;
            align-items: center;
        }
        header {
            gap: 12px;
            color: var(--hue);
            font-size: 12px;
            font-weight: 700;
            letter-spacing: 0.1em;
            i {
                height: 3px;
                flex: 1;
                background: repeating-linear-gradient(90deg, var(--hue) 0 1px, transparent 1px 6px);
                opacity: 0.48;
            }
            output {
                font: 11px monospace;
            }
        }
        .samples {
            gap: 8px;
            margin-top: 7px;
            flex-wrap: wrap;
        }
        button {
            appearance: none;
            gap: 7px;
            min-height: 34px;
            padding: 3px 9px;
            border: 1px solid #728b944a;
            border-radius: 5px;
            background: #0b1922;
            color: #d5dfe3;
            font: inherit;
            font-size: 13px;
            font-weight: 600;
            cursor: pointer;
            &[aria-pressed='true'],
            &:hover,
            &:focus-visible {
                color: white;
                border-color: var(--sample);
                background: color-mix(in srgb, var(--sample) 15%, #0b1922);
            }
            &:focus-visible {
                outline: 2px solid var(--hue);
                outline-offset: 2px;
            }
            &:active {
                transform: translateY(2px);
            }
            .token {
                display: block;
                width: 19px;
                height: 19px;
                flex: none;
            }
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
        &.learn {
            border-radius: 20px;
            background: #ffffffdc;
            border: 1px solid white;
            box-shadow: 0 5px 18px #47694920;
            header {
                color: #38615c;
                font-size: 14px;
                i {
                    background: #87b4a3;
                    height: 1px;
                }
                output {
                    font: bold 13px system-ui;
                }
            }
            button {
                border-radius: 24px;
                border: 1px solid #dae9e0;
                background: white;
                color: #2e5155;
                &:hover,
                &:focus-visible,
                &[aria-pressed='true'] {
                    background: #e0f4df;
                    color: #215e4c;
                    border-color: #5b9e7d;
                }
            }
            .token {
                position: relative;
                width: 9px;
                height: 9px;
                margin-inline: 5px;
                border-radius: 100%;
                background: #fbb945;
                box-shadow:
                    0 -5px var(--sample),
                    5px -1px var(--sample),
                    3px 5px var(--sample),
                    -3px 5px var(--sample),
                    -5px -1px var(--sample);
            }
        }
        &.games {
            background: linear-gradient(110deg, #30283e, #191d2b);
            border-radius: 12px 4px;
            .token {
                border-radius: 50%;
                background: var(--sample);
                border: 3px solid #20202c;
                outline: 1px solid var(--sample);
                box-shadow:
                    inset 1px 2px #ffffff85,
                    inset -1px -3px #0004;
            }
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
        .bench {
            margin: 0 4px;
            padding: 8px 10px;
            button {
                min-height: 38px;
            }
        }
    }
</style>
