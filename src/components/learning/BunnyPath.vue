<template>
    <div class="game trail">
        <!-- 草场上的脚印只标记已经走过的格子 -->
        <div class="scene">
            <div
                class="field"
                :style="{ '--cols': width, '--rows': puzzle.length }"
                role="img"
                :aria-label="description"
            >
                <div
                    v-for="(cell, i) in cells"
                    :key="i"
                    class="square"
                    :class="{ water: cell === '~', visited: progress.route.includes(i) }"
                >
                    <svg v-if="cell === '~'" viewBox="0 0 80 80">
                        <path
                            d="M8 32q8 8 16 0t16 0t16 0t16 0M26 48q8 8 16 0t16 0"
                            stroke="#d6fafe"
                            stroke-width="4"
                            stroke-linecap="round"
                            fill="none"
                        />
                    </svg>
                    <svg v-else-if="cell === 'C' && !progress.collected.has(i)" viewBox="0 0 80 80">
                        <path
                            d="M49 30Q30 4 46 8L52 21Q65 -1 69 10L59 24Q82 17 74 29L55 34"
                            fill="#269258"
                            stroke="#257452"
                            stroke-width="2"
                        />
                        <path
                            d="M9 69Q14 41 33 24C48 12 69 34 57 48Q36 65 9 69Z"
                            fill="#ff9a2c"
                            stroke="#af5025"
                            stroke-width="3"
                        />
                        <path
                            d="m26 35 9 7m4 15-6-7"
                            stroke="#ca5d20"
                            stroke-width="4"
                            stroke-linecap="round"
                        />
                        <path
                            d="m39 27 5 -1"
                            stroke="#ffeb9e"
                            stroke-width="5"
                            stroke-linecap="round"
                        />
                    </svg>
                    <svg
                        v-else-if="cell === 'H'"
                        viewBox="0 0 80 80"
                        stroke="#88462b"
                        stroke-width="3"
                        stroke-linejoin="round"
                    >
                        <path d="M51 28V11H61V28M12 34H68V69H12Z" fill="#ffe5a3" />
                        <path d="M4 35 39 7 76 35 70 43 39 20 10 43Z" fill="#ef6d53" />
                        <path d="M29 69V52a11 11 0 0 1 22 0V69" fill="#689cca" />
                        <circle cx="44" cy="57" r="3" fill="#fff198" stroke="none" />
                    </svg>
                    <i v-else-if="progress.route.includes(i)"></i>
                    <svg v-else-if="i % 3 !== 1" class="sprig" viewBox="0 0 48 48">
                        <path
                            d="M24 38Q20 13 7 15Q9 28 24 38Q38 31 40 17Q26 19 24 38"
                            fill="#7ebc6e"
                        />
                        <circle v-if="i % 2 === 1" cx="23" cy="12" r="8" fill="#fff9cc" />
                    </svg>
                </div>
                <!-- 预览只画孩子排好的路线，不提前采摘或计星 -->
                <svg
                    v-if="preview"
                    class="plan"
                    :viewBox="'0 0 ' + width + ' ' + puzzle.length"
                    fill="none"
                    aria-hidden="true"
                >
                    <polyline
                        :points="preview.points"
                        stroke="#fff8d6"
                        stroke-width=".13"
                        stroke-linejoin="round"
                    />
                    <polyline
                        :points="preview.points"
                        stroke="#246a60"
                        stroke-width=".075"
                        stroke-linejoin="round"
                        stroke-dasharray=".12 .075"
                    />
                    <circle
                        :cx="preview.x"
                        :cy="preview.y"
                        r=".35"
                        stroke="#fff8d6"
                        stroke-width=".12"
                    />
                    <circle
                        :cx="preview.x"
                        :cy="preview.y"
                        r=".35"
                        :stroke="preview.blocked ? '#c32d3b' : '#246a60'"
                        stroke-width=".07"
                    />
                </svg>
                <img
                    class="bunny"
                    src="@/assets/learning/buddy.svg"
                    alt=""
                    :style="{
                        transform:
                            'translate(' +
                            (at % width) * 100 +
                            '%,' +
                            Math.floor(at / width) * 100 +
                            '%)'
                    }"
                />
            </div>
            <span class="count">已采 {{ progress.collected.size }} / {{ total }}</span>
        </div>

        <!-- 可以删除中间的一步，改好后从起点重新出发 -->
        <div class="program">
            <div class="sequence">
                <button
                    class="preview"
                    :aria-pressed="showPlan"
                    :disabled="running"
                    @click="pathAction.preview"
                    >看路线</button
                >
                <div class="queue" ref="queue" aria-label="已排好的路线">
                    <span v-if="!steps.length">先点箭头，排一排路线</span>
                    <button
                        v-for="(move, i) in steps"
                        :key="i"
                        :class="{
                            here: current === i,
                            failed: (current === i && progress.error) || preview?.blocked === i + 1
                        }"
                        :aria-label="'删除第' + (i + 1) + '步，向' + move.label"
                        :disabled="running"
                        @click="pathAction.remove(i)"
                        >{{ move.arrow }}</button
                    >
                </div>
            </div>
            <div class="controls">
                <button
                    v-for="move in moves"
                    :key="move.label"
                    class="direction"
                    :disabled="running"
                    :aria-label="'向' + move.label"
                    @click="pathAction.add(move)"
                    >{{ move.arrow }}</button
                >
                <button
                    :disabled="running || !steps.length"
                    @click="pathAction.remove(steps.length - 1)"
                    >撤销</button
                >
                <button class="sunny" :disabled="!steps.length" @click="pathAction.toggle">{{
                    running ? '停止' : '出发'
                }}</button>
            </div>
        </div>
    </div>
</template>
<script setup>
    import { ref, computed, nextTick, onMounted, onBeforeUnmount } from 'vue';

    import { moves } from '@/config/playground';
    import { walk } from '@/utils/learning/playground';

    const props = defineProps({ puzzle: { type: Array, required: true } });
    const width = props.puzzle[0].length;
    const cells = props.puzzle.join('');
    const total = cells.split('C').length - 1;
    const showPlan = ref(false);
    const steps = ref([]);
    const queue = ref(null);
    const current = ref(-1);
    const running = ref(false);
    let timer;
    const emit = defineEmits(['notice', 'finish']);
    const progress = computed(() => walk(props.puzzle, steps.value.slice(0, current.value + 1)));
    const at = computed(() => progress.value.route.at(-1));
    const preview = computed(() => {
        if (!showPlan.value || current.value >= 0 || running.value || !steps.value.length)
            return null;
        const { route, error } = walk(props.puzzle, steps.value);
        const last = route.at(-1);
        return {
            points: route
                .map((i) => (i % width) + 0.5 + ',' + (Math.floor(i / width) + 0.5))
                .join(' '),
            x: (last % width) + 0.5,
            y: Math.floor(last / width) + 0.5,
            blocked: error ? route.length : 0
        };
    });
    const description = computed(() => {
        const names = { S: '起点', C: '胡萝卜', H: '家', '~': '小溪', '.': '草地' };
        return props.puzzle
            .map(
                (row, i) => '第' + (i + 1) + '行，' + [...row].map((cell) => names[cell]).join('，')
            )
            .join('。');
    });

    onMounted(() => window.addEventListener('keydown', pathAction.key));
    onBeforeUnmount(() => {
        clearTimeout(timer);
        window.removeEventListener('keydown', pathAction.key);
    });

    const pathAction = {
        key(event) {
            if (event.altKey || event.ctrlKey || event.metaKey || running.value) return;
            const move = moves.find((item) => item.key === event.key);
            if (!move) return;
            event.preventDefault();
            pathAction.add(move);
        },

        preview() {
            showPlan.value = !showPlan.value;
            current.value = -1;
            emit('notice', showPlan.value ? '点箭头试试！虚线是路线，红箭头表示这步走不通。' : '');
        },

        async add(move) {
            if (steps.value.length >= 32) {
                emit('notice', '路线最多排 32 步。点一下排好的箭头就能删掉它。');
                return;
            }
            current.value = -1;
            steps.value.push(move);
            if (preview.value?.blocked)
                emit('notice', '第 ' + preview.value.blocked + ' 步走不通，点红箭头改一改。');
            else emit('notice', '排好就点出发。想改哪一步，就点那支箭头。');
            await nextTick();
            if (queue.value) queue.value.scrollLeft = queue.value.scrollWidth;
        },

        remove(i) {
            current.value = -1;
            steps.value.splice(i, 1);
            emit('notice', '');
        },

        toggle() {
            clearTimeout(timer);
            current.value = -1;
            running.value = !running.value;
            emit('notice', running.value ? '看亮起的箭头，小兔走到哪里啦？' : '');
            if (running.value) {
                queue.value.scrollLeft = 0;
                timer = setTimeout(pathAction.step, 260);
            }
        },

        step() {
            current.value++;
            const { error, home, collected } = progress.value;
            const line = queue.value;
            const button = line.children[current.value];
            line.scrollLeft = button.offsetLeft - line.clientWidth / 2;
            if (error) {
                running.value = false;
                emit(
                    'notice',
                    '第' + (current.value + 1) + '步' + error + '，点红箭头删掉这一步吧。'
                );
                return;
            }
            if (current.value + 1 < steps.value.length) {
                timer = setTimeout(pathAction.step, 460);
                return;
            }
            running.value = false;
            if (collected.size < total) emit('notice', '还有胡萝卜！想想要先去哪儿采。');
            else if (!home) emit('notice', '采齐了！再排几步，让小兔停在小屋。');
            else emit('finish');
        }
    };
</script>
<style scoped lang="scss">
    .game.trail {
        .scene {
            background:
                linear-gradient(#fff7c633, #387c4012),
                url('@/assets/learning/hills.webp') center/cover;
            .count {
                position: absolute;
                right: 1.2%;
                top: 2%;
                background: #fffbe9;
                box-shadow: 0 2px 5px #66443224;
                font-size: clamp(11px, 3.5cqh, 20px);
                padding: 0.35em 0.8em;
                border-radius: 30px;
                font-weight: 800;
            }
        }
        .field {
            --unit: min(92cqw / var(--cols), 82cqh / var(--rows));
            position: relative;
            top: 4%;
            display: grid;
            grid-template-columns: repeat(var(--cols), var(--unit));
            grid-auto-rows: var(--unit);
            border-radius: calc(var(--unit) * 0.2);
            background: #70a864;
            box-shadow:
                0 0 0 4px #fcf6c3,
                0 7px 0 3px #b67c48,
                0 15px 20px #293e2961;
            .square {
                display: grid;
                place-items: center;
                margin: 1.7%;
                border-radius: 18%;
                background: linear-gradient(#dcf7a4, #abdb75);
                box-shadow: inset 0 2px #ffffff99;
                &.water {
                    background: linear-gradient(#54b8da, #81e4e3);
                }
                &.visited {
                    background: #ffe0a1;
                }
                svg {
                    width: 88%;
                    height: 88%;
                    filter: drop-shadow(0 3px 2px #463a2922);
                }
                .sprig {
                    width: 35%;
                    opacity: 0.85;
                }
                i {
                    width: 25%;
                    height: 25%;
                    background: #e8a255;
                    border-radius: 50%;
                }
            }
            .plan {
                position: absolute;
                inset: 0;
                width: 100%;
                height: 100%;
                pointer-events: none;
            }
            .bunny {
                position: absolute;
                top: 0;
                left: 0;
                width: var(--unit);
                height: var(--unit);
                filter: drop-shadow(0 4px 2px #39322240);
                @media (prefers-reduced-motion: no-preference) {
                    transition: transform 0.32s ease-in-out;
                }
            }
        }
        .program {
            display: grid;
            grid-template-columns: minmax(0, 1fr);
            gap: var(--space);
            .sequence {
                display: grid;
                grid-template-columns: auto minmax(0, 1fr);
                gap: 6px;
                .preview {
                    padding-inline: 9px;
                    font-size: clamp(13px, 1.3vw, 17px);
                }
            }
            .queue {
                display: flex;
                gap: 4px;
                align-items: center;
                overflow: auto;
                scrollbar-width: none;
                position: relative;
                padding: 4px 6px;
                min-height: calc(var(--tap) + 2px);
                background: var(--tint);
                border-radius: 16px;
                span {
                    margin: auto;
                    font-weight: 700;
                    color: var(--accent);
                    font-size: clamp(13px, 1.4vw, 18px);
                }
                button {
                    &:disabled {
                        opacity: 1;
                    }
                    flex: none;
                    min-height: calc(var(--tap) - 7px);
                    padding: 0;
                    width: var(--tap);
                    font: bold 22px/1 system-ui;
                    box-shadow: none;
                    &.here {
                        background: var(--accent);
                        color: white;
                    }
                    &.failed {
                        background: #c52d40;
                        color: white;
                    }
                }
            }
            .controls button.direction {
                font: bold clamp(22px, 3vw, 32px)/1 system-ui;
                min-width: var(--tap);
                padding: 0;
                width: min(14%, 72px);
                color: var(--accent);
            }
        }
    }
    @media (max-height: 520px), (max-width: 360px) {
        .trail .program .controls button {
            font-size: 13px;
        }
    }
</style>
