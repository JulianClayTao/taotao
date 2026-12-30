<template>
    <!-- 两轮实测使用同一把尺，零保留刻度，未记录和看不清不画成零 -->
    <div v-if="rows.length" class="bars" role="group" aria-label="实测对比">
        <div v-for="(title, i) in labels" :key="title" class="set">
            <strong>{{ title }}</strong>
            <div v-for="row in rows" :key="row.name" class="bar" :class="{ old: row.old }">
                <span>{{ row.name }}</span>
                <i><b :style="{ width: (row.counts[i] / scale) * 100 + '%' }" /></i>
                <span>{{ row.counts[i] }}</span>
            </div>
        </div>
    </div>
</template>
<script setup>
    import { computed } from 'vue';

    const props = defineProps({ labels: Array, round: Object, previous: Object });
    const rows = computed(() => {
        const visible = [];
        for (const [i, round] of [props.round, props.previous].entries()) {
            if (!round || round.result === 3 || round.counts.includes(null)) continue;
            visible.push({ name: i ? '上轮' : '本轮', counts: round.counts, old: i === 1 });
        }
        return visible;
    });
    const scale = computed(() => Math.max(1, ...rows.value.flatMap((row) => row.counts)));
</script>
<style lang="scss" scoped>
    .bars {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        padding: 9px;
        border-radius: 10px;
        background: #ffffffce;
        gap: 12px;
        font-size: 13px;
        text-align: center;
        color: #294959;
        .set {
            min-width: 0;
            overflow-wrap: anywhere;
        }
        .bar {
            display: grid;
            grid-template-columns: auto minmax(0, 1fr) 2ch;
            align-items: center;
            margin-top: 4px;
            font-variant-numeric: tabular-nums;
            gap: 5px;
            i {
                height: 11px;
                background: #e1edec;
                border-radius: 3px;
                b {
                    display: block;
                    height: 100%;
                    background: var(--accent, #1a776d);
                    border-radius: inherit;
                }
            }
            &.old i b {
                background: #959ebb;
            }
        }
    }
</style>
