<template>
    <!-- 二十八种组合在两次选席后只显示本次可用的证词 -->
    <section class="claim">
        <div>
            <b>冒认巡夜人</b>
            <select
                v-model.number="first"
                :disabled="focus != null"
                aria-label="选择第一席"
                @change="emit('change')"
            >
                <option v-for="i of left" :key="i" :value="i">{{ board[i].label }}</option>
            </select>
            <span>与</span>
            <select v-model.number="second" aria-label="选择第二席" @change="emit('change')">
                <option v-for="i of right" :key="i" :value="i">{{ board[i].label }}</option>
            </select>
        </div>

        <!-- 只提交本帧真实存在的选项 -->
        <div>
            <button
                v-for="a of statements"
                :key="a.index"
                :aria-label="a.label"
                :class="{ suggested: a.index === selected }"
                @click="emit('play', a.index)"
            >
                假报{{ a.pair.same ? '同阵营' : '不同阵营' }}
            </button>
        </div>
    </section>
</template>

<script setup>
    import { ref, watch, computed } from 'vue';

    const props = defineProps({
        choices: { type: Array, required: true },
        board: { type: Array, required: true },
        suggestion: Object,
        focus: Number,
        selected: Number
    });
    const first = ref(null);
    const second = ref(null);
    const emit = defineEmits(['play', 'change']);
    // 证词只存一份，界面上任意一席都可以作为起点。
    const left = computed(() => {
        const seats = props.choices.flatMap(({ pair }) => [pair.a, pair.b]);
        return [...new Set(seats)].sort((a, b) => a - b);
    });
    const partners = computed(() => {
        const groups = new Map();
        for (const choice of props.choices) {
            const { a, b } = choice.pair;
            if (first.value !== a && first.value !== b) continue;
            const other = first.value === a ? b : a;
            if (!groups.has(other)) groups.set(other, []);
            groups.get(other).push(choice);
        }
        return groups;
    });
    const right = computed(() => [...partners.value.keys()]);
    const statements = computed(() => partners.value.get(second.value) ?? []);
    watch(
        () => [props.choices, props.suggestion, props.focus],
        () => {
            const preferred = props.choices.find((a) => a.index === props.suggestion?.index);
            if (props.focus != null) first.value = props.focus;
            else if (preferred) first.value = preferred.pair.a;
            else if (!left.value.includes(first.value)) first.value = left.value[0];

            if (preferred) {
                const { a, b } = preferred.pair;
                second.value = first.value === a ? b : a;
            }
        },
        { immediate: true }
    );
    watch(
        right,
        (list) => {
            if (!list.includes(second.value)) second.value = list[0];
        },
        { immediate: true }
    );
</script>

<style scoped lang="scss">
    .claim {
        border-inline-start: 2px solid var(--game-ink);
        background: color-mix(in srgb, var(--game-ink) 6%, transparent);
        margin-top: 8px;
        padding: 7px;
        display: grid;
        gap: 6px;
        font-size: 12px;
        > div {
            display: flex;
            flex-wrap: wrap;
            gap: 6px;
            align-items: center;
            b {
                color: var(--game-ink);
            }
            button,
            select {
                flex: 1;
                min-height: 34px;
                font: inherit;
                font-size: 13px;
                padding: 5px 7px;
                color: var(--ui-text);
                background: var(--ui-raised);
                border: 1px solid var(--trim);
                border-radius: 4px;
                cursor: pointer;
                &:disabled {
                    cursor: default;
                    color: var(--game-ink);
                }
                &:focus-visible,
                &:enabled:hover {
                    border-color: var(--game-ink);
                    outline: 1px solid var(--game-ink);
                }
            }
            button.suggested {
                color: #ffe194;
                border-color: #edc35c;
            }
        }
    }
</style>
