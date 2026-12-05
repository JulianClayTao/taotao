<template>
    <!-- 换三张按实体手牌位置选择，重复牌各自可选 -->
    <section v-if="game.phase === 'exchange'" class="opening" aria-label="换三张">
        <strong>换三张 · {{ directions[game.exchangeStep] }}</strong>
        <p>选三张同花色的手牌交给{{ directions[game.exchangeStep] }}。</p>
        <div class="rack">
            <button
                v-for="(tile, i) in player.hand"
                :key="i"
                type="button"
                :aria-pressed="selected.includes(i)"
                :disabled="
                    !selected.includes(i) &&
                    (selected.length === 3 ||
                        (selected.length > 0 && suit(tile) !== suit(player.hand[selected[0]])))
                "
                @click="openingAction.toggle(i)"
                >{{ tileName(tile) }}</button
            >
        </div>
        <div class="buttons">
            <el-button @click="openingAction.suggest">推荐三张</el-button>
            <el-button
                type="primary"
                :disabled="selected.length !== 3"
                @click="
                    emit(
                        'exchange',
                        selected.map((i) => player.hand[i])
                    )
                "
                >换出 {{ selected.length }} / 3</el-button
            >
        </div>
    </section>
    <!-- 定缺前查看换入后的手牌与三门张数 -->
    <section v-else class="opening" aria-label="定缺">
        <strong>定缺</strong>
        <p
            ><template v-if="game.mode === 'sichuan'">换入 {{ received }}。</template
            >选一门先打干净，之后摸到这门仍须先打。</p
        >
        <p>手牌 · {{ player.hand.map(tileName).join('、') }}</p>
        <div class="buttons">
            <button
                v-for="(name, i) in SUITS"
                :key="name"
                type="button"
                :disabled="!available.includes(i)"
                @click="emit('missing', i)"
                >缺{{ name }} · {{ player.hand.filter((t) => suit(t) === i).length }}张{{
                    i === recommended ? '（建议）' : ''
                }}</button
            >
        </div>
    </section>
</template>
<script setup>
    import { ref, computed } from 'vue';

    import { suit, SUITS, tileName } from '@/utils/mahjong/tiles';
    import { missingSuits, suggestedMissing, suggestedExchange } from '@/services/mahjong/opening';

    const props = defineProps({ game: { type: Object, required: true } });
    const directions = ['', '下家', '对家', '上家'];
    const selected = ref([]);
    const emit = defineEmits(['exchange', 'missing']);
    const player = computed(() => props.game.players[0]);
    const available = computed(() => missingSuits(player.value));
    const recommended = computed(() => suggestedMissing(player.value));
    const received = computed(() =>
        props.game.offers[(4 - props.game.exchangeStep) % 4]?.map(tileName).join('、')
    );
    const openingAction = {
        toggle(index) {
            if (selected.value.includes(index))
                selected.value = selected.value.filter((i) => i !== index);
            else selected.value.push(index);
        },
        suggest() {
            const tiles = suggestedExchange(player.value);
            selected.value = [];
            for (const tile of tiles)
                selected.value.push(
                    player.value.hand.findIndex((t, i) => t === tile && !selected.value.includes(i))
                );
        }
    };
</script>
<style scoped lang="scss">
    .opening {
        display: grid;
        gap: 8px;
        .rack,
        .buttons {
            display: flex;
            flex-wrap: wrap;
            gap: 4px;
        }
        button {
            padding: 5px;
            background: var(--ui-base);
            color: var(--ui-text);
            border: 1px solid var(--ui-line);
            border-radius: 4px;
            cursor: pointer;
            &[aria-pressed='true'] {
                color: var(--ui-on-accent);
                background: var(--ui-accent);
            }
            &:disabled {
                opacity: 0.45;
            }
        }
    }
</style>
