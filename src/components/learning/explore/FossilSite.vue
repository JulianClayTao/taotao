<template>
    <!-- 考古现场、骨架和活体复原共享同一组标本 -->
    <section class="station">
        <div class="scene" :class="{ rock: skeleton }">
            <span class="tag">{{
                skeleton ? '模拟骨架 · 位置示意' : '复原想象图 · 体色为想象'
            }}</span>
            <div class="stage">
                <div class="board">
                    <div class="frame">
                        <DinoFigure
                            ref="figure"
                            :animal="animal"
                            :skeleton="skeleton"
                            :missing="missing"
                        />
                        <div
                            class="dust"
                            v-if="mode === 'dig' && remaining"
                            @pointermove="digAction.sweep"
                            @pointerdown="digAction.sweep"
                        >
                            <button
                                class="spot slab"
                                v-for="tile in tiles"
                                :key="tile"
                                :aria-label="'刷开土层 ' + tile"
                                :style="digAction.position(tile)"
                                @click="digAction.remove(tile)"
                            >
                                <svg viewBox="0 0 90 75" aria-hidden="true">
                                    <path
                                        d="M8 12L42 2L84 14L88 54L60 70L6 64L2 36Z"
                                        fill="currentColor"
                                        stroke="#835034"
                                        stroke-width="3"
                                    />
                                    <path
                                        d="M10 17L40 6L73 15M14 29L30 21"
                                        stroke="#ffdda2"
                                        stroke-width="6"
                                        fill="none"
                                    />
                                    <path
                                        d="M8 51L36 37L45 44L55 25L76 32"
                                        fill="none"
                                        stroke="#73482d"
                                        stroke-width="4"
                                    />
                                </svg>
                            </button>
                        </div>
                        <template v-if="mode === 'bones' && skeleton">
                            <button
                                class="spot socket"
                                v-for="part in missing"
                                :key="part"
                                :aria-label="'安装' + bones[part]"
                                :style="digAction.socket(part)"
                                @click="digAction.place(part)"
                                @dragover.prevent
                                @drop.prevent="digAction.place(part)"
                                >{{ task.level === 0 ? bones[part] : '?' }}</button
                            >
                        </template>
                    </div>
                </div>
            </div>
            <!-- 现场观察和操作反馈 -->
            <aside class="note">
                <template v-if="mode === 'dig'">
                    <h3>{{
                        remaining
                            ? '化石露头 · ' + remaining + ' 块'
                            : animal.region + ' · 化石记录'
                    }}</h3>
                    <p>{{
                        remaining
                            ? '按住鼠标或用手指划过碎石，也可以逐块点开。'
                            : animal.clue + '。'
                    }}</p>
                    <progress
                        v-if="remaining"
                        :max="count"
                        :value="count - remaining"
                        aria-label="清理进度"
                    />
                </template>
                <template v-else-if="mode === 'bones'">
                    <h3
                        >{{ animal.name }} · {{ task.parts.length - missing.length }} /
                        {{ task.parts.length }}</h3
                    >
                    <p>{{
                        notice ||
                        (missing.length
                            ? '待安装 · ' + bones[active] + '。选一个位置试试。'
                            : animal.fact)
                    }}</p>
                </template>
                <template v-else>
                    <h3>{{ selected?.name || '候选标本' }}</h3>
                    <p>{{ animal.region }} · {{ eras[animal.era] }}<br />{{ animal.fact }}</p>
                    <div class="rail"
                        ><button
                            v-for="(era, i) in eras"
                            :key="era"
                            :aria-pressed="period === i"
                            @click="digAction.era(i)"
                            >{{ era }}</button
                        ></div
                    >
                    <small>较早　→　较晚</small>
                </template>
                <button v-if="restored" @click="bonesOnly = !bonesOnly">{{
                    bonesOnly ? '看复原图' : '再看骨架'
                }}</button>
            </aside>
        </div>

        <!-- 拼图支持拖放和点选两种操作 -->
        <div class="controls" v-if="mode === 'bones'">
            <button
                v-for="i in pool"
                :key="i"
                :draggable="missing.includes(i)"
                :disabled="!missing.includes(i)"
                :aria-pressed="active === i"
                @dragstart="digAction.drag(i, $event)"
                @click="digAction.pick(i)"
                >{{ bones[i] }}{{ missing.includes(i) ? '' : ' ✓' }}</button
            >
        </div>
        <div class="controls" v-else>
            <button
                v-for="item in pool"
                :key="item.name"
                :aria-pressed="selected?.id === item.id"
                @click="digAction.select(item)"
                >{{ item.name }}</button
            >
        </div>
    </section>
</template>

<script setup>
    import { ref, watch, computed } from 'vue';

    import DinoFigure from './DinoFigure.vue';

    import { shuffled } from '@/utils/games/session';
    import { eras, bones } from '@/config/explore/fossils';

    const props = defineProps({ mode: String, task: Object, turn: Number });
    const figure = ref(null);
    const selected = ref(null);
    const period = ref(-1);
    const tiles = ref([]);
    const missing = ref([]);
    const active = ref(-1);
    const pool = ref([]);
    const bonesOnly = ref(false);
    const restored = ref(false);
    const notice = ref('');

    const emit = defineEmits(['change']);

    const count = computed(() => 6 + props.task.level * 3);
    const remaining = computed(() => tiles.value.length);
    const skeleton = computed(() => bonesOnly.value || (props.mode !== 'era' && !restored.value));
    const animal = computed(() =>
        props.mode === 'era' ? selected.value || pool.value[0] : props.task.specimen
    );

    watch(
        () => props.turn,
        () => {
            tiles.value = shuffled(Array.from({ length: 12 }, (_, i) => i)).slice(0, count.value);
            selected.value = null;
            missing.value = [...(props.task.parts || [])];
            pool.value = shuffled(props.task.choices || missing.value);
            if (props.mode === 'era') selected.value = pool.value[0];
            active.value = missing.value[0];
            period.value = -1;
            restored.value = false;
            bonesOnly.value = false;
            notice.value = '';
        },
        { immediate: true }
    );

    const digAction = {
        position(i) {
            return { left: 5 + 22 * (i % 4) + '%', top: 15 + 22 * Math.floor(i / 4) + '%' };
        },

        sweep(e) {
            if (!e.buttons && e.pointerType !== 'touch') return;
            if (e.type === 'pointerdown') e.currentTarget.setPointerCapture(e.pointerId);
            const box = e.currentTarget.getBoundingClientRect();
            const x = (100 * (e.clientX - box.left)) / box.width;
            const y = (100 * (e.clientY - box.top)) / box.height;
            const tile = tiles.value.find(
                (i) =>
                    Math.abs(x - 18 - 22 * (i % 4)) < 13 &&
                    Math.abs(y - 32 - 22 * Math.floor(i / 4)) < 17
            );
            if (tile !== undefined) digAction.remove(tile);
        },

        remove(tile) {
            if (!tiles.value.includes(tile)) return;
            emit('change');
            tiles.value = tiles.value.filter((t) => t !== tile);
        },

        socket(i) {
            const [x, y] = figure.value?.joints[i] || [0, 0];
            return { left: (100 * x) / 520 + '%', top: (100 * y) / 300 + '%' };
        },

        drag(i, e) {
            e.dataTransfer.setData('text/plain', bones[i]);
            digAction.pick(i);
        },

        pick(i) {
            emit('change');
            active.value = i;
            notice.value = '';
        },

        place(i) {
            emit('change');
            if (i !== active.value) {
                notice.value = '这是' + bones[i] + '的位置。再找找' + bones[active.value] + '。';
                return;
            }
            missing.value = missing.value.filter((id) => id !== i);
            active.value = missing.value[0];
            notice.value = '';
        },

        select(item) {
            emit('change');
            selected.value = item;
            restored.value = false;
            bonesOnly.value = false;
        },

        era(i) {
            emit('change');
            restored.value = false;
            bonesOnly.value = false;
            period.value = i;
        },

        check() {
            const specimen = props.task.specimen;
            if (props.mode === 'dig' && remaining.value)
                return {
                    ok: false,
                    message: '还有 ' + remaining.value + ' 块碎石。先把它们刷开。'
                };
            if (props.mode === 'bones' && missing.value.length)
                return {
                    ok: false,
                    message: '还差' + missing.value.map((id) => bones[id]).join('、') + '。'
                };
            if (props.mode !== 'bones' && selected.value?.id !== specimen.id)
                return { ok: false, message: '再看看关键特征，' + specimen.clue + '。' };
            if (props.mode === 'era' && period.value !== specimen.era)
                return { ok: false, message: '标本选对了！再把它放回' + eras[specimen.era] + '。' };
            restored.value = true;
            bonesOnly.value = false;
            return {
                ok: true,
                message: specimen.name + ' · ' + eras[specimen.era] + '。' + specimen.fact
            };
        }
    };

    defineExpose({ check: digAction.check });
</script>

<style scoped lang="scss">
    @use './station';
    .station {
        .scene {
            background:
                radial-gradient(circle at 14% 22%, #fff6b2 0 7%, transparent 7.2%),
                radial-gradient(ellipse 65% 50% at 30% 110%, #a4d865 0 80%, transparent 81%),
                radial-gradient(ellipse 70% 55% at 83% 98%, #56ae76 0 95%, transparent 96%),
                linear-gradient(#89dcec, #edffd7 67%, #82cb8e 68%);
            &.rock {
                background:
                    radial-gradient(ellipse at 30% 55%, #75432c88, transparent 57%),
                    repeating-linear-gradient(
                        170deg,
                        #c58450 0 17px,
                        #cc9158 18px 34px,
                        #d69965 35px 54px,
                        #bf8051 55px 68px
                    );
            }
        }
        .frame {
            position: relative;
            width: min(100cqw, 173cqh);
            aspect-ratio: 520/300;
        }
        .dinosaur {
            display: block;
            width: 100%;
            height: 100%;
        }
        .dust {
            position: absolute;
            inset: 0;
            touch-action: none;
            cursor: crosshair;
            .slab {
                position: absolute;
                width: 26%;
                height: 34%;
                padding: 0;
                border: 0;
                background: none;
                color: #ecb467;
                box-shadow: none;
                touch-action: none;
                &:nth-child(3n) {
                    color: #e29a55;
                }
                &:hover,
                &:focus-visible {
                    filter: brightness(1.15);
                }
                svg {
                    height: 100%;
                    width: 100%;
                    pointer-events: none;
                }
            }
        }
        button.socket {
            position: absolute;
            translate: -50% -50%;
            border-radius: 10px;
            font-size: 14px;
            padding: 5px;
            white-space: nowrap;
            @container (max-width:345px) {
                min-width: 27px;
                min-height: 27px;
                font-size: 12px;
                padding: 3px;
            }
        }
        .note progress {
            width: 100%;
            accent-color: var(--accent);
        }
        @media (prefers-reduced-motion: no-preference) {
            .scene:not(.rock) .dinosaur {
                animation: show 0.42s ease-out;
            }
            @keyframes show {
                from {
                    opacity: 0;
                    transform: translateY(12px) scale(0.93);
                }
            }
        }
    }
</style>
