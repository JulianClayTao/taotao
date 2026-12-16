<template>
    <!-- 先选位置，再放图。同一排或同一列出现重复图案时标出来。 -->
    <section class="game sudoku">
        <div class="scene">
            <div class="tiles" :style="{ '--size': size }">
                <button
                    v-for="(value, i) in board"
                    :key="i"
                    :aria-label="gridAction.label(i)"
                    :class="{
                        peer: gridAction.aligned(i),
                        conflict: conflicts.includes(i),
                        placed: value !== null && puzzle.blanks.includes(i)
                    }"
                    :aria-pressed="i === selected"
                    :disabled="value !== null"
                    @click="gridAction.select(i)"
                >
                    <WordPicture v-if="value !== null" :index="pictures[value].index" />
                    <span v-else>{{ selected === i ? '？' : '＋' }}</span>
                </button>
            </div>
        </div>
        <div class="controls">
            <button
                v-for="(card, i) in pictures"
                :key="card.symbol"
                :disabled="selected === -1"
                :aria-label="'放入' + card.word"
                @click="gridAction.place(i)"
            >
                <WordPicture :index="card.index" />{{ card.word }}
            </button>
        </div>
    </section>
</template>
<script setup>
    import { ref, computed } from 'vue';

    import WordPicture from './WordPicture.vue';

    import { blends } from '@/config/pinyin';

    const props = defineProps({ puzzle: { type: Object, required: true } });
    const size = props.puzzle.symbols.length;
    const pictures = props.puzzle.symbols.map((symbol) =>
        blends.find((entry) => entry.symbol === symbol)
    );
    const board = ref(
        props.puzzle.cells.map((value, i) => (props.puzzle.blanks.includes(i) ? null : value))
    );
    const selected = ref(props.puzzle.blanks[0]);
    const miss = ref(null);
    const emit = defineEmits(['finish', 'notice']);
    const conflicts = computed(() => {
        if (miss.value === null) return [];
        const result = [];
        board.value.forEach((value, i) => {
            if (value === miss.value && gridAction.aligned(i)) result.push(i);
        });
        return result;
    });
    const gridAction = {
        label(i) {
            const pos = '第' + (Math.floor(i / size) + 1) + '行第' + ((i % size) + 1) + '列';
            const value = board.value[i];
            return pos + (value === null ? '空位' : pictures[value].word);
        },

        aligned(i) {
            if (selected.value < 0) return false;
            return (
                i % size === selected.value % size ||
                Math.floor(i / size) === Math.floor(selected.value / size)
            );
        },

        select(i) {
            selected.value = i;
            miss.value = null;
            emit('notice', '看看浅绿色的行和列，还缺哪一种图案？');
        },

        place(value) {
            const i = selected.value;
            if (i < 0) return;
            const word = pictures[value].word;
            if (props.puzzle.cells[i] !== value) {
                miss.value = value;
                const repeat = conflicts.value[0];
                if (repeat === undefined) {
                    emit('notice', '这里还不能确定。先找一找只缺一张图的行或列。');
                    return;
                }
                const line = repeat % size === i % size ? '这一列' : '这一行';
                emit('notice', line + '已经有' + word + '了，看看橙色边框里的图。');
                return;
            }
            board.value[i] = value;
            miss.value = null;
            selected.value = board.value.indexOf(null);
            if (selected.value === -1) emit('finish');
            else emit('notice', word + '放对啦！再看看下一个空格。');
        }
    };
</script>
<style scoped lang="scss">
    .sudoku {
        .scene {
            background:
                linear-gradient(#e9fff5bb, #daebefa6),
                url('@/assets/learning/hills.webp') center / cover;
            .tiles {
                width: min(93cqw, 93cqh);
                aspect-ratio: 1;
                display: grid;
                grid-template: repeat(var(--size), minmax(0, 1fr)) / repeat(
                        var(--size),
                        minmax(0, 1fr)
                    );
                gap: min(1.4cqh, 1.4cqw);
                button {
                    display: grid;
                    place-items: center;
                    min-height: 0;
                    padding: 4%;
                    border: 3px solid white;
                    color: var(--accent);
                    font-size: min(8cqh, 8cqw);
                    opacity: 1;
                    svg {
                        width: 92%;
                        height: 92%;
                        min-height: 0;
                    }
                    &.peer {
                        background: #cbf2de;
                    }
                    &.placed {
                        border-color: #48ab8a;
                    }
                    &:enabled {
                        border: 3px dashed #3b9884;
                    }
                    &.conflict {
                        border: 4px solid #ed7b28;
                        background: #ffe8b6;
                    }
                    &[aria-pressed='true'] {
                        border: 3px solid #f3ad34;
                        background: #fff1b3;
                        color: #94530c;
                    }
                }
            }
        }
        .controls button {
            display: flex;
            align-items: center;
            justify-content: center;
            flex: 1;
            gap: 4px;
            font-size: clamp(13px, 1.75vw, 22px);
            @media (max-width: 520px) {
                flex-direction: column;
                padding-block: 2px;
            }
            svg {
                width: clamp(25px, 6.5vh, 68px);
                aspect-ratio: 1;
            }
        }
    }
</style>
