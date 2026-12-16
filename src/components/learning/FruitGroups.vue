<template>
    <!-- 一盘就是一组，分水果时每一轮给每盘各放一个 -->
    <div
        class="orchard"
        :style="{ '--columns': columns, '--rows': Math.ceil(groups / columns) }"
        :role="interactive ? 'group' : 'img'"
        :aria-label="summary"
    >
        <div v-for="n in groups" :key="n" class="dish" :class="{ filled: counts[n - 1] > 0 }">
            <div :style="layout" :class="{ preview: !counts[n - 1] && interactive && !divide }">
                <i
                    v-for="i in counts[n - 1] || (interactive && !divide ? size : 0)"
                    :key="i"
                    :style="{ '--delay': interactive ? '0ms' : (divide ? i : n) * 45 + 'ms' }"
                >
                    <MarketFruit v-if="unit === 1" :kind="fruit" />
                    <b v-else>{{ unit }}</b>
                </i>
            </div>
            <button
                v-if="interactive && (divide || !counts[n - 1])"
                class="fill"
                :aria-label="divide ? '点第' + n + '盘分一轮' : '摆满第' + n + '盘'"
                @click="emit('place', n)"
            ></button>
        </div>
    </div>
</template>
<script setup>
    import { computed } from 'vue';

    import MarketFruit from './MarketFruit.vue';

    const props = defineProps({
        groups: { type: Number, required: true },
        size: { type: Number, required: true },
        unit: { type: Number, default: 1 },
        divide: Boolean,
        interactive: Boolean,
        order: Array,
        amount: { type: Number, required: true }
    });
    const emit = defineEmits(['place']);
    const columns = computed(() => {
        if (props.groups === 3 || props.groups > 4) return 3;
        return Math.min(props.groups, 2);
    });
    const across = computed(() => (props.size <= 1 ? 1 : Math.ceil(Math.sqrt(props.size))));
    const layout = computed(() => {
        const wide = Math.max(1, Math.ceil(props.size / 2));
        return {
            '--normal': across.value,
            '--rows-needed': Math.max(1, Math.ceil(props.size / across.value)),
            '--wide': wide,
            '--single': Math.max(1, props.size)
        };
    });
    const fruit = computed(() => (props.size + props.groups) % 3);
    const counts = computed(() =>
        Array.from({ length: props.groups }, (_, i) => {
            if (props.divide) return props.amount;
            const rank = props.order ? props.order.indexOf(i + 1) : i;
            return rank < props.amount ? props.size : 0;
        })
    );
    const summary = computed(() =>
        counts.value.map((n, i) => '第' + (i + 1) + '盘有' + n * props.unit + '个').join('，')
    );
</script>
<style scoped lang="scss">
    .orchard {
        width: 96%;
        height: 100%;
        display: grid;
        grid-template-columns: repeat(var(--columns), minmax(0, 1fr));
        grid-template-rows: repeat(var(--rows), minmax(0, 1fr));
        gap: 4% 2.5%;
        .dish {
            display: grid;
            place-items: center;
            container-type: size;
            position: relative;
            button.fill {
                position: absolute;
                inset: 0;
                padding: 0;
                border: none;
                min-height: 0;
                background: transparent;
                box-shadow: none;
                border-radius: inherit;
                &:hover:not(:disabled) {
                    background: #fff3;
                }
            }
            .preview {
                opacity: 0.3;
                filter: saturate(0.75);
            }
            &:has(.preview):hover .preview {
                opacity: 0.65;
            }
            background: #fff7d9;
            border: 2px solid #fff;
            box-shadow:
                inset 0 0 0 3px #f5d796,
                0 3px 0 #b87729;
            border-radius: 25% / 35%;
            &:not(.filled) {
                &::before {
                    content: var(--empty, '');
                    position: absolute;
                    color: #8a632d;
                    font: 800 min(26cqw, 66cqh)/1 var(--type);
                }
                background: #fff9efbf;
                border-style: dashed;
                box-shadow: 0 3px #a9794891;
            }
            div {
                --across: var(--normal);
                --down: var(--rows-needed);
                --edge: min(calc(90cqw / var(--across)), calc(86cqh / var(--down)));
                display: grid;
                grid-template-columns: repeat(var(--across), var(--edge));
                grid-template-rows: repeat(var(--down), var(--edge));

                @container (aspect-ratio > 2/1) {
                    --across: var(--wide);
                    --down: 2;
                }
                @container (aspect-ratio > 7/2) {
                    --across: var(--single);
                    --down: 1;
                }
            }
            &.filled i {
                @media (prefers-reduced-motion: no-preference) {
                    animation: arrive 0.26s var(--delay) backwards;
                }
            }
            i {
                display: grid;
                place-items: center;
                svg {
                    width: 100%;
                    height: 100%;
                }
                b {
                    display: grid;
                    place-items: center;
                    background: linear-gradient(#ffe29e, #f5b346);
                    color: #763c12;
                    width: 94%;
                    height: 84%;
                    border-radius: 20%;
                    box-shadow: inset 0 -0.1em #cb7e27;
                    font: 800 calc(var(--edge) * 0.42)/1 var(--type);
                }
            }
        }
    }
    @keyframes arrive {
        from {
            opacity: 0;
            transform: translateY(-36%) scale(0.45);
        }
        to {
            opacity: 1;
            transform: none;
        }
    }
</style>
