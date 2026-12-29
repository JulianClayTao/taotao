<template>
    <!-- 深度改变光照，滑动探照灯定位生物，守护模式回收指定废弃物 -->
    <section class="station">
        <div class="scene" :style="{ '--water': water[3] }">
            <svg class="floor" viewBox="0 0 800 160" preserveAspectRatio="none" aria-hidden="true">
                <path d="M0 150Q150 63 294 114T590 92T800 60V160H0Z" fill="#176082" />
                <path d="M0 109Q84 80 277 130T581 111T800 105V160H0Z" fill="#0a3a57" />
                <g
                    v-for="x in [38, 74, 483, 691, 760]"
                    :key="x"
                    :transform="
                        'translate(' +
                        x +
                        ' ' +
                        (125 - (x % 27)) +
                        ') scale(' +
                        ((x % 3) + 2) * 0.28 +
                        ')'
                    "
                >
                    <path d="M0 0Q-34-38-11-88Q-10-52 3-48Q27-87 41-78Q10-46 9 1" fill="#45a799" />
                    <path
                        d="M-18 7V-66M-18-30L-41-46V-64M-18-11L3-40"
                        fill="none"
                        stroke="#b36c84"
                        stroke-linecap="round"
                        stroke-width="11"
                    />
                </g>
            </svg>
            <div
                class="stage"
                :class="{ scan: mode === 'light', clean: cleaned }"
                @pointermove="diveAction.sweep"
                @pointerdown="diveAction.sweep"
            >
                <template v-if="mode === 'dive'">
                    <div class="ruler" aria-hidden="true"
                        ><i :style="{ top: (100 * depth) / maximum + '%' }"></i
                    ></div>
                    <img
                        class="sub"
                        :src="sub"
                        alt="潜水艇"
                        :style="{ top: 6 + (depth / maximum) * 50 + '%' }"
                    />
                    <SeaCreature v-if="near" :animal="task.animal" class="sighting" />
                    <div class="depth"
                        ><b>{{ depth }} 米</b> · {{ water[0] }}</div
                    >
                </template>
                <template v-else>
                    <button
                        class="spot object"
                        v-for="(item, i) in items"
                        :key="i"
                        :disabled="cleaned && !item.name"
                        :class="{ debris: !item.name }"
                        :aria-label="item.name || item"
                        :style="diveAction.place(i)"
                        :aria-pressed="
                            cleaned && item.name ? visitor?.id === item.id : picks.includes(item)
                        "
                        @click="diveAction.point(item, i)"
                    >
                        <SeaCreature v-if="item.name" :animal="item" />
                        <svg
                            v-else
                            viewBox="0 0 100 92"
                            aria-hidden="true"
                            stroke="#32526b"
                            stroke-width="4"
                            stroke-linejoin="round"
                        >
                            <g transform="rotate(17 50 46)">
                                <path
                                    v-if="item === trash[0] || item === trash[6]"
                                    d="M15 80V13H32V34H67V13H84V80Z"
                                    :fill="item === trash[0] ? '#d4fcff' : '#ffd468'"
                                />
                                <g v-else-if="item === trash[1]">
                                    <path d="M15 20L78 11L91 79L21 82Z" fill="#136389" />
                                    <path
                                        d="M17 34H82M16 51H86M21 68H90M32 16L40 80M52 15L58 79M69 14L76 79"
                                        stroke="#e4deb7"
                                    />
                                </g>
                                <g
                                    v-else-if="
                                        item === trash[2] || item === trash[3] || item === trash[9]
                                    "
                                >
                                    <path
                                        :d="
                                            item === trash[2]
                                                ? 'M40 8H60V26L72 40V85H28V40L40 26Z'
                                                : 'M26 16H75L68 81H30Z'
                                        "
                                        :fill="item === trash[3] ? '#ff7967' : '#a1efe9'"
                                    />
                                    <path d="M29 46H70V65H29Z" fill="white" />
                                </g>
                                <path
                                    v-else-if="item === trash[4]"
                                    d="M64 84V21H38"
                                    stroke="#ffc267"
                                    stroke-width="12"
                                    fill="none"
                                />
                                <path
                                    v-else-if="item === trash[5]"
                                    d="M5 68Q58 4 80 37C112 92 9 83 40 23Q52 8 90 16"
                                    fill="none"
                                    stroke="#fff4ba"
                                    stroke-width="6"
                                />
                                <circle
                                    v-else-if="item === trash[7]"
                                    cx="50"
                                    cy="48"
                                    r="29"
                                    fill="none"
                                    stroke-width="22"
                                />
                                <rect
                                    v-else
                                    x="11"
                                    y="23"
                                    width="78"
                                    height="46"
                                    rx="4"
                                    fill="white"
                                />
                            </g>
                        </svg>
                        <small v-if="mode === 'reef'">{{ item.name || item }}</small>
                    </button>
                    <div
                        v-if="mode === 'light'"
                        class="beam"
                        :style="{ '--x': light.x + '%', '--y': light.y + '%' }"
                    ></div>
                </template>
            </div>

            <!-- 观测记录 -->
            <aside class="note">
                <template v-if="mode === 'dive'">
                    <h3>{{ near ? task.animal.name : water[0] }}</h3>
                    <p>{{ near ? task.animal.fact : water[2] }}</p>
                    <small
                        >{{
                            near || !task.level
                                ? '观察点 ' + task.animal.depth + ' 米'
                                : '起点 ' + task.start + ' 米'
                        }}
                        · 深度非等比例</small
                    >
                </template>
                <template v-else-if="mode === 'light'"
                    ><h3>{{ picks[0]?.name || '夜间观察' }}</h3
                    ><p>{{
                        picks[0]?.fact ||
                        '移动光圈，点一下藏在暗处的伙伴。这里汇集了不同海域的标本。'
                    }}</p></template
                >
                <template v-else>
                    <template v-if="cleaned">
                        <h3>{{ visitor.name }} · {{ task.title }}</h3>
                        <p>{{ visitor.fact }}</p>
                        <small>回收成功！点动物认识更多伙伴。</small>
                    </template>
                    <template v-else>
                        <h3>回收篮 · {{ picks.length }} / {{ task.targets.length }}</h3>
                        <p>{{
                            picks.map((item) => item.name || item).join('、') ||
                            '点选画面里的物品，把它们放到篮子里。'
                        }}</p>
                    </template>
                </template>
            </aside>
        </div>

        <!-- 潜艇控制和操作备选入口 -->
        <div class="controls pilot" v-if="mode === 'dive'">
            <button @click="diveAction.depth(depth - 10)">上浮 10</button>
            <input
                type="range"
                step="10"
                min="0"
                :max="maximum"
                aria-label="潜水深度"
                :value="depth"
                @input="diveAction.depth(Number($event.target.value))"
            />
            <button @click="diveAction.depth(depth + 10)">下潜 10</button>
        </div>
        <div class="controls" v-else-if="mode === 'light'">
            <button
                v-for="(item, i) in items"
                :key="item.id"
                :aria-pressed="picks.includes(item)"
                @click="diveAction.point(item, i)"
                >探照 {{ i + 1 }}</button
            >
        </div>
        <div class="controls" v-else
            ><button :disabled="!picks.length" @click="diveAction.clear">{{
                cleaned ? '再玩一次' : '清空篮子'
            }}</button
            ><b>虚拟清理 · 保护动物</b></div
        >
    </section>
</template>

<script setup>
    import { ref, watch, computed } from 'vue';

    import SeaCreature from './SeaCreature.vue';

    import { shuffled } from '@/utils/games/session';
    import { trash, waters } from '@/config/explore/ocean';
    import sub from '@/assets/learning/oceanBook.svg';

    const props = defineProps({ mode: String, task: Object, turn: Number });
    const depth = ref(0);
    const picks = ref([]);
    const cleaned = ref(false);
    const visitor = ref(null);
    const items = ref([]);
    const light = ref({ x: 50, y: 50 });

    const emit = defineEmits(['change']);

    const water = computed(() => waters.findLast(([, min]) => depth.value >= min));
    const near = computed(() => depth.value === props.task.animal.depth);
    const maximum = computed(
        () => props.task.animal.depth + Math.max(50, Math.ceil(props.task.animal.depth / 50) * 10)
    );
    const spots = computed(() => {
        const count = items.value.length;
        const top = Math.ceil(count / 2);
        return items.value.map((_, i) => {
            const first = i < top;
            const width = 100 / (first ? top : count - top);
            return {
                x: (first ? i + 0.5 : i - top + 0.5) * width,
                y: first ? 26 : 73,
                width: Math.min(width - 1, 36)
            };
        });
    });

    watch(
        () => props.turn,
        () => {
            cleaned.value = false;
            depth.value = props.task.start ?? 0;
            items.value = shuffled(props.task.options || []);
            picks.value = [];
            light.value = { x: 50, y: 50 };
        },
        { immediate: true }
    );

    const diveAction = {
        place(i) {
            const { x, y, width } = spots.value[i];
            return { left: x + '%', top: y + '%', width: width + '%' };
        },

        depth(n) {
            emit('change');
            depth.value = Math.max(0, Math.min(n, maximum.value));
        },

        point(item, i) {
            if (cleaned.value) {
                if (item.name) visitor.value = item;
                return;
            }
            emit('change');
            if (props.mode === 'light') {
                picks.value = [item];
                light.value = spots.value[i];
                return;
            }
            if (picks.value.includes(item)) picks.value = picks.value.filter((v) => v !== item);
            else picks.value.push(item);
        },

        sweep(e) {
            if (props.mode !== 'light' || !e.buttons) return;
            if (e.type === 'pointerdown') e.currentTarget.setPointerCapture(e.pointerId);
            const rect = e.currentTarget.getBoundingClientRect();
            const x = (100 * (e.clientX - rect.left)) / rect.width;
            const y = (100 * (e.clientY - rect.top)) / rect.height;
            const i = spots.value.findIndex(
                (spot) => Math.abs(spot.x - x) < spot.width / 2 && Math.abs(spot.y - y) < 22
            );
            if (i >= 0 && items.value[i] !== picks.value[0]) diveAction.point(items.value[i], i);
            else if (i < 0) {
                if (picks.value.length) diveAction.clear();
                light.value = { x, y };
            }
        },

        clear() {
            cleaned.value = false;
            emit('change');
            picks.value = [];
        },

        check() {
            const task = props.task;
            if (props.mode === 'dive') {
                if (!near.value)
                    return {
                        ok: false,
                        message:
                            (depth.value > task.animal.depth ? '往上浮' : '继续下潜') +
                            Math.abs(task.animal.depth - depth.value) +
                            ' 米。'
                    };
                return {
                    ok: true,
                    message: '记录成功！' + water.value[0] + ' · ' + water.value[2]
                };
            }
            if (props.mode === 'light') {
                if (picks.value[0]?.id !== task.animal.id)
                    return { ok: false, message: '再找一找，' + task.animal.clue + '。' };
                return { ok: true, message: '拍到' + task.animal.name + '了！' + task.animal.fact };
            }
            const other = picks.value.find((item) => !task.targets.includes(item));
            if (other)
                return {
                    ok: false,
                    message: other.name
                        ? other.name + '是海洋居民，先把它放回去。'
                        : other + '这次不回收，再点一下取出。'
                };
            if (picks.value.length !== task.targets.length)
                return {
                    ok: false,
                    message:
                        '还差 ' +
                        (task.targets.length - picks.value.length) +
                        ' 件，注意看海底的角落。'
                };
            visitor.value = task.animal;
            cleaned.value = true;
            return { ok: true, message: '海湾更干净了！' + task.fact };
        }
    };

    defineExpose({ check: diveAction.check });
</script>

<style scoped lang="scss">
    @use './station';
    .station {
        .scene {
            background:
                radial-gradient(circle at 17% -22%, #72ece880, transparent 49%),
                linear-gradient(var(--water), #062445);
            &::before,
            &::after {
                position: absolute;
                content: '';
                inset: 0;
                z-index: -1;
                pointer-events: none;
            }
            &::before {
                background:
                    radial-gradient(circle, #b6ffffa6 1.3px, transparent 2.3px) 20px 27px / 61px
                        63px,
                    radial-gradient(circle, transparent 4px, #adffff77 5px, transparent 6px) 30px
                        44px / 161px 117px,
                    linear-gradient(
                        115deg,
                        transparent 13%,
                        #cfffff18 14% 18%,
                        transparent 18% 20%,
                        #cfffff0f 20% 30%,
                        transparent 31%
                    );
            }
            &::after {
                background:
                    radial-gradient(ellipse 53% 25% at 80% 115%, #33557d 99%, transparent 100%),
                    radial-gradient(ellipse 55% 25% at 15% 108%, #0c4c67 96%, transparent 97%);
            }
            .floor {
                position: absolute;
                bottom: 0;
                width: 100%;
                height: 23%;
                z-index: -1;
                pointer-events: none;
            }
            .note {
                background: #efffffed;
                color: #174564;
            }
        }
        .stage {
            .depth {
                position: absolute;
                top: 3%;
                left: 3%;
                color: white;
                font-size: clamp(15px, 1.6vw, 26px);
                b {
                    color: #ffdb86;
                }
            }
            .ruler {
                position: absolute;
                top: 24%;
                left: 0;
                height: 57%;
                width: 17px;
                border-left: 2px solid #a2e5ee;
                background: repeating-linear-gradient(#b2eef5 0 2px, transparent 2px 10%);
                i {
                    position: absolute;
                    width: 24px;
                    height: 5px;
                    background: #ffdb79;
                    box-shadow: 0 1px 6px #1d3467;
                }
            }
            .sub,
            .sighting {
                position: absolute;
                width: 42%;
                height: 40%;
                left: 3%;
                object-fit: contain;
            }
            .sighting {
                left: auto;
                right: 5%;
                top: 32%;
                animation: arrive 0.6s ease-out;
            }
            &.clean button.object {
                &:disabled {
                    cursor: default;
                }
                opacity: 1;
                &.debris[aria-pressed='true'] {
                    opacity: 0;
                    scale: 0.3;
                    pointer-events: none;
                }
            }
            &.scan {
                touch-action: none;
                cursor: crosshair;
                isolation: isolate;
                border-radius: 12px;
                overflow: hidden;
            }
            button.object {
                position: absolute;
                translate: -50% -50%;
                height: 44%;
                display: grid;
                grid-template: minmax(0, 1fr) auto / minmax(0, 1fr);
                padding: 2px;
                border: 2px solid transparent;
                border-radius: 13px;
                place-items: center;
                box-shadow: none;
                outline: none;
                background: transparent;
                svg {
                    height: 100%;
                    width: 100%;
                    max-height: 180px;
                }
                small {
                    color: white;
                    font-size: clamp(12px, 1.1vw, 18px);
                    line-height: 1.2;
                    background: #06274894;
                    border-radius: 6px;
                    padding: 4px;
                }
                &:hover,
                &:focus-visible {
                    border-color: white;
                }
                &[aria-pressed='true'] {
                    background: #3ae2c230;
                    border-color: #ffe27c;
                    small {
                        background: #fee088;
                        color: #403432;
                    }
                }
            }
            &.scan button.object[aria-pressed='true'] {
                border: none;
                background: transparent;
            }
            .beam {
                position: absolute;
                inset: 0;
                pointer-events: none;
                background: radial-gradient(
                    ellipse 24% 31% at var(--x) var(--y),
                    #fff5c448,
                    transparent 62%,
                    #071835da 95%
                );
            }
        }
        .controls {
            b {
                font-size: 14px;
                flex: 1;
                text-align: center;
            }
        }
        .pilot {
            flex-wrap: nowrap;
            input {
                min-width: 0;
                flex: 1;
                accent-color: var(--accent);
                height: 36px;
            }
            button {
                flex: 0 0 auto;
            }
        }
        @media (prefers-reduced-motion: no-preference) {
            .stage .object {
                transition:
                    opacity 0.34s ease,
                    scale 0.38s ease;
            }
            .stage .sub {
                transition: top 0.22s ease-out;
            }
            @keyframes arrive {
                from {
                    opacity: 0;
                    transform: translateX(38%);
                }
            }
        }
    }
</style>
