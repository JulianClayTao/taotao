<template>
    <!-- 按家汇总，并保留每笔鸡、豆与牌型的来往 -->
    <section class="result" aria-label="本局结算">
        <h2>{{
            result.title ||
            (result.winners.length
                ? result.winners.map((i) => SEATS[i]).join('、') + '胡牌'
                : '荒庄查叫')
        }}</h2>
        <p v-for="hand in result.hands" :key="hand.seat">
            {{ SEATS[hand.seat] }} · {{ hand.name }}
            <span v-if="(hand.tile ?? result.tile) != null">
                · {{ tileName(hand.tile ?? result.tile) }}</span
            >
            · {{ hand.points }} 分
        </p>
        <p v-if="result.indicator !== null"
            >翻出 {{ tileName(result.indicator) }}，{{ tileName(result.chicken) }} 为翻鸡。</p
        >
        <table
            ><thead
                ><tr><th>座位</th><th>本局</th><th>累计</th></tr></thead
            >
            <tbody
                ><tr v-for="(score, i) in scores" :key="i"
                    ><th>{{ SEATS[i] }}</th
                    ><td :class="{ gain: result.change[i] > 0 }"
                        >{{ result.change[i] > 0 ? '+' : '' }}{{ result.change[i] }}</td
                    ><td>{{ score }}</td></tr
                ></tbody
            ></table
        >
        <details
            ><summary>计分明细（{{ result.entries.length }} 笔）</summary>
            <ul
                ><li v-for="(entry, i) in result.entries" :key="i"
                    >{{ SEATS[entry.from] }} → {{ SEATS[entry.to] }} · {{ entry.label }}
                    {{ entry.points }} 分</li
                ></ul
            >
        </details>
        <el-button type="primary" @click="emit('next')">下一局</el-button>
    </section>
</template>
<script setup>
    import { SEATS, tileName } from '@/utils/mahjong/tiles';
    defineProps({
        result: { type: Object, required: true },
        scores: { type: Array, required: true }
    });
    const emit = defineEmits(['next']);
</script>
<style scoped lang="scss">
    .result {
        display: grid;
        gap: 7px;
        h2,
        p {
            margin: 0;
        }
        h2 {
            color: var(--ui-contact);
            font-size: 20px;
        }
        p,
        details {
            font-size: 13px;
            line-height: 1.55;
        }
        table {
            width: 100%;
            border-collapse: collapse;
            text-align: right;
            font-size: 13px;
            th,
            td {
                padding: 5px;
                border-bottom: 1px solid var(--ui-line);
            }
            th:first-child {
                text-align: left;
            }
            .gain {
                color: var(--ui-accent);
            }
        }
        details {
            ul {
                max-height: 140px;
                overflow: auto;
                padding-left: 18px;
            }
        }
    }
</style>
