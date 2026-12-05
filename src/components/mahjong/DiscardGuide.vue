<template>
    <!-- 推荐与当前试打分开，点牌时保留自动推荐的参照 -->
    <section class="guide" aria-label="出牌建议" aria-live="polite">
        <div class="recommendation">
            <b v-if="canWin">可自摸</b>
            <strong>{{ canWin ? '若要出牌' : '建议打' }} · {{ tileName(suggestion) }}</strong>
            <span v-if="missing != null">先打缺门 · 只可选{{ SUITS[missing] }}牌</span>
        </div>

        <!-- 保留已见尽的听口，便于比较死听和仍有余张的听牌 -->
        <div v-if="selected != null" class="preview">
            <strong>打{{ tileName(selected) }}后</strong>
            <span v-if="!waits.length">未听牌</span>
            <template v-else>
                <span>听 {{ waits.length }} 种 · 未见 {{ total }} 张</span>
                <span
                    v-for="win in waits"
                    :key="win.tile"
                    class="out"
                    :class="{ exhausted: !win.remaining }"
                >
                    {{ tileName(win.tile) }} <b>{{ win.remaining }} 张</b>
                    <small v-if="win.needsBean">自摸或抢杠</small>
                </span>
                <small
                    >按手牌与桌面明牌统计。{{ passed ? '已过胡，下次摸牌后可再接炮。' : '' }}</small
                >
            </template>
        </div>
        <span v-else>点选手牌查看听口，再点一次打出。</span>
    </section>
</template>
<script setup>
    import { computed } from 'vue';

    import { SUITS, tileName } from '@/utils/mahjong/tiles';

    const props = defineProps({
        suggestion: { type: Number, required: true },
        selected: { type: Number, default: null },
        waits: { type: Array, required: true },
        missing: { type: Number, default: null },
        canWin: Boolean,
        passed: Boolean
    });
    const total = computed(() => props.waits.reduce((sum, win) => sum + win.remaining, 0));
</script>
<style scoped lang="scss">
    .guide {
        padding: 8px 14px;
        display: grid;
        gap: 5px;
        border-top: 1px solid var(--ui-line);
        background: var(--ui-panel);
        color: var(--ui-muted);
        font-size: 13px;
        .recommendation,
        .preview {
            display: flex;
            flex-wrap: wrap;
            align-items: center;
            gap: 4px 9px;
        }
        .recommendation {
            strong,
            b {
                color: var(--ui-contact);
            }
        }
        .preview {
            strong {
                color: var(--ui-accent);
            }
            > small {
                flex-basis: 100%;
            }
            .out {
                padding: 2px 6px;
                color: var(--ui-text);
                background: var(--ui-raised);
                border-radius: 4px;
                b {
                    color: var(--ui-accent);
                }
                &.exhausted,
                &.exhausted b {
                    color: var(--ui-muted);
                }
            }
        }
    }
</style>
