<template>
    <!-- 竖式的位值始终对齐，金色标出当前列，蓝色箭头指向借入的位置 -->
    <div class="board" role="img" :aria-label="description">
        <div class="sign">{{ plan.sign }}</div>
        <div
            v-for="cell in cells"
            :key="cell.unit"
            class="column"
            :class="{ current: cell.place === active, lender: cell.place === source }"
        >
            <small>{{ cell.unit }}位</small>
            <span>
                <s v-if="cell.borrowed">{{ cell.upper }}</s>
                <b v-if="cell.borrowed" :key="cell.top">{{ cell.top }}</b>
                <template v-else>{{ cell.upper }}<i v-if="cell.carried">+1</i></template>
            </span>
            <span>{{ cell.lower }}</span>
            <strong
                ><b v-if="cell.written !== undefined">{{ cell.written }}</b>
                <template v-else-if="cell.place === active && source === undefined">?</template>
            </strong>
        </div>
    </div>
</template>
<script setup>
    import { computed } from 'vue';

    const props = defineProps({
        plan: { type: Object, required: true },
        state: { type: Object, required: true },
        active: Number,
        source: Number
    });
    const cells = computed(() =>
        props.plan.columns.map((cell) => {
            const top = props.state.top[cell.place];
            const initial = cell.upper ?? 0;
            return {
                ...cell,
                top,
                written: props.state.result[cell.place],
                borrowed: props.plan.sign === '−' && top !== initial,
                carried: props.plan.sign === '+' && top > initial
            };
        })
    );
    const description = computed(() =>
        cells.value
            .map((cell) => {
                let text = cell.unit + '位';
                if (cell.top !== undefined) text += '上面是' + cell.top;
                if (cell.lower !== undefined) text += '，下面是' + cell.lower;
                if (cell.written !== undefined) text += '，写下' + cell.written;
                return text;
            })
            .join('。')
    );
</script>
<style scoped lang="scss">
    .board {
        display: flex;
        align-items: stretch;
        color: #26485a;
        padding: 0.18em 0.38em 0.24em 0.17em;
        border: 2px solid white;
        border-radius: 0.57em;
        background: #fffdf2;
        box-shadow:
            0 0.13em #c19258,
            0 0.28em 0.45em #87501833;
        font: 800 min(10.3cqw, 11.6cqh)/1 var(--type);
        font-variant-numeric: tabular-nums;
        .sign,
        .column {
            display: grid;
            grid-template-rows: 0.88em repeat(2, 1.2em) 1.28em;
            text-align: center;
            width: 1.88em;
            border-radius: 0.28em;
            span,
            small,
            strong {
                display: flex;
                align-items: center;
                justify-content: center;
            }
        }
        .sign {
            width: 0.96em;
            display: flex;
            align-items: flex-start;
            justify-content: center;
            padding-top: 2.17em;
            color: #9b4d16;
        }
        .column {
            position: relative;
            small {
                font-size: 0.52em;
                color: #34675f;
            }
            &.current {
                background: #ffecad;
                small {
                    color: #8b480e;
                }
            }
            &.lender {
                background: #d9f2ff;
                &::after {
                    content: '→';
                    position: absolute;
                    top: 0.12em;
                    right: -0.51em;
                    color: #175fa1;
                    font-size: 0.68em;
                    z-index: 1;
                }
            }
            span {
                position: relative;
            }
            s {
                position: absolute;
                left: 0.08em;
                top: 0;
                color: #766b5e;
                font-size: 0.45em;
            }
            span b {
                color: #ac4415;
                font-size: 0.85em;
            }
            i {
                position: absolute;
                top: 0;
                right: 0;
                border-radius: 0.75em;
                font-size: 0.39em;
                background: #ce4e16;
                color: white;
                font-style: normal;
                padding: 0.1em;
            }
            strong {
                border-top: 0.078em solid #34675f;
                color: var(--accent);
            }
            b,
            i {
                @media (prefers-reduced-motion: no-preference) {
                    animation: write 0.3s ease-out;
                }
            }
        }
    }
    @keyframes write {
        from {
            transform: translateY(-0.45em) scale(0.6);
            opacity: 0.25;
        }
    }
</style>
