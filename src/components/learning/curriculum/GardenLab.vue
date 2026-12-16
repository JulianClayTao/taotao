<template>
    <!-- 两份独立草图，可来回修改，均满足本年级的任务才通过 -->
    <section class="garden">
        <div class="plans">
            <button
                v-for="(goal, i) in park.goals"
                :key="i"
                :aria-pressed="current === i"
                @click="gardenAction.open(i)"
            >
                方案 {{ i + 1 }} {{ passed[i] ? '✓' : '' }}
            </button>
            <p>{{ target }}</p>
        </div>

        <div class="designer">
            <div class="board">
                <GardenGrid
                    :width="park.width"
                    :height="park.height"
                    :code="code"
                    editable
                    @place="gardenAction.place"
                />
            </div>
            <div class="palette">
                <button
                    v-for="i in [1, 2, 3, 0]"
                    :key="i"
                    :aria-pressed="brush === i"
                    :aria-label="'选择' + plots[i]"
                    @click="brush = i"
                >
                    <GardenGrid :width="1" :height="1" :code="String(i)" />
                    <span>{{ plots[i] }} {{ counts[i] }}</span>
                </button>
            </div>
        </div>

        <div class="stats">
            <p>{{ summary }}</p>
            <button :disabled="!history[current].length" @click="gardenAction.undo">撤销</button>
        </div>
        <footer>
            <p role="status">{{ message }}</p>
            <button class="sunny" @click="gardenAction.check">{{ label }}</button>
        </footer>
    </section>
</template>
<script setup>
    import { ref, computed } from 'vue';

    import GardenGrid from './GardenGrid.vue';

    import { plots, gardenGoal, gardenStats, gardenFeedback } from '@/utils/learning/garden';

    const props = defineProps({
        unit: { type: Object, required: true },
        grade: Number,
        record: { type: Object, required: true }
    });
    const { park } = props.unit;
    const blank = '0'.repeat(park.width * park.height);
    const current = ref(0);
    const brush = ref(1);
    const history = ref([[], []]);
    const notice = ref('');
    const emit = defineEmits(['edit', 'solve']);
    const plans = computed(() => props.record.garden?.plans || [blank, blank]);
    const code = computed(() => plans.value[current.value]);
    const target = computed(() => gardenGoal(props.grade, park.goals[current.value]));
    const results = computed(() => plans.value.map(gardenStats));
    const stats = computed(() => results.value[current.value]);
    const counts = computed(() => [
        stats.value.grass,
        stats.value.flowers,
        stats.value.trees,
        stats.value.pond
    ]);
    const feedback = computed(() =>
        park.goals.map((goal, i) => gardenFeedback(props.grade, goal, results.value[i]))
    );
    const passed = computed(() => feedback.value.map((item) => !item));
    const done = computed(() => passed.value.every(Boolean));
    const summary = computed(() => {
        if (props.grade === 4 || props.grade === 6) {
            if (done.value)
                return (
                    '每天用水 · 方案 1 用 ' +
                    results.value[0].cups +
                    ' 杯，方案 2 用 ' +
                    results.value[1].cups +
                    ' 杯'
                );
            return '花 2 杯/格，树 1 杯/格 · 共 ' + stats.value.cups + ' 杯';
        }
        if (props.grade === 5)
            return '共 20 格 · 花 ' + stats.value.flowers + '/20　树 ' + stats.value.trees + '/20';
        if (props.grade === 3) return '每格 1 平方米，草地还剩 ' + stats.value.grass + ' 平方米。';
        return '选图案再点地块，选草地可以擦掉。';
    });
    const message = computed(() => {
        if (done.value) return props.unit.project;
        if (passed.value[current.value]) return '这版符合要求，试试另一版吧！';
        if (notice.value) return notice.value;
        if (props.grade >= 4) return '先选花、树或池塘，再点地块。';
        return props.unit.guide;
    });
    const label = computed(() => {
        if (done.value) return '完成挑战';
        return passed.value[current.value] ? '换一版' : '检查';
    });
    const speech = computed(() =>
        [...new Set([props.unit.guide, target.value, summary.value, message.value])].join('。')
    );

    const gardenAction = {
        open(i) {
            current.value = i;
            notice.value = '';
        },
        update(code) {
            const next = [...plans.value];
            next[current.value] = code;
            notice.value = '';
            emit('edit', { garden: { width: park.width, height: park.height, plans: next } });
        },
        place(i) {
            const old = code.value;
            if (Number(old[i]) === brush.value) return;
            const stack = history.value[current.value];
            if (stack.length === 40) stack.shift();
            stack.push(old);
            gardenAction.update(old.slice(0, i) + brush.value + old.slice(i + 1));
        },
        undo() {
            const stack = history.value[current.value];
            if (stack.length) gardenAction.update(stack.pop());
        },
        check() {
            if (done.value) {
                emit('solve');
                return;
            }
            if (passed.value[current.value]) gardenAction.open(1 - current.value);
            else notice.value = feedback.value[current.value];
        }
    };
    defineExpose({ speech });
</script>
<style scoped lang="scss">
    .garden.garden {
        display: grid;
        grid-template: auto minmax(0, 1fr) auto auto/minmax(0, 1fr);
        height: 100%;
        gap: clamp(4px, 1.5cqh, 14px);
        font-size: clamp(14px, 2.15cqw, 20px);
        p {
            margin: 0;
        }
        .plans,
        .stats,
        footer,
        .palette button {
            display: flex;
            gap: 8px;
            align-items: center;
        }
        button {
            font-size: clamp(14px, 2cqw, 18px);
            padding: 6px 10px;
            flex-shrink: 0;
        }
        .plans p {
            font-weight: 700;
            color: #703774;
        }
        .stats,
        footer {
            justify-content: space-between;
        }
        .designer {
            background: linear-gradient(130deg, #e5f4d9, #d9f1ec);
            border-radius: 20px;
            padding: 10px;
            display: grid;
            gap: 10px;
            grid-template-columns: minmax(0, 1fr) auto;
            grid-template-rows: minmax(0, 1fr);
        }
        .board {
            display: grid;
            place-items: center;
            container-type: size;
            .orchard {
                width: min(100cqw, 147cqh);
                height: min(100cqh, 90cqw);
            }
        }
        .palette {
            display: grid;
            gap: 5px;
            grid-template-rows: repeat(4, minmax(0, 1fr));
            button {
                min-height: 0;
                padding: 4px;
                border-radius: 14px;
                &[aria-pressed='true'] {
                    background: #226858;
                    color: white;
                }
                .orchard {
                    width: clamp(28px, 6cqw, 55px);
                    height: min(100%, 60px);
                }
            }
        }
        @container (max-width:540px) and (min-height:340px) {
            .plans {
                flex-wrap: wrap;
                justify-content: center;
                p {
                    width: 100%;
                    text-align: center;
                }
            }
            .designer {
                grid-template-columns: minmax(0, 1fr);
                grid-template-rows: minmax(0, 1fr) auto;
                gap: 5px;
                padding: 6px;
            }
            .palette {
                grid-template-columns: repeat(4, minmax(0, 1fr));
                grid-template-rows: auto;
                button {
                    flex-direction: column;
                    gap: 2px;
                    font-size: 13px;
                    .orchard {
                        height: 30px;
                        width: 30px;
                    }
                }
            }
            button {
                padding: 4px 7px;
            }
        }
        @container (max-height:370px) {
            font-size: 12px;
            .plans {
                gap: 4px;
            }
            button {
                min-height: 26px;
                font-size: 12px;
                padding: 2px 5px;
            }
            .designer {
                padding: 3px;
                gap: 4px;
            }
            .palette {
                gap: 2px;
                button {
                    padding: 0 5px;
                    .orchard {
                        width: 20px;
                        height: 20px;
                    }
                }
            }
        }
    }
</style>
