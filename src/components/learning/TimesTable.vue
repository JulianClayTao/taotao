<template>
    <!-- 乘法表行表示每盘个数，列表示盘数。背口诀时隐藏未验证的积 -->
    <section class="times">
        <header>
            <button :aria-pressed="!quiz" @click="tableAction.mode(false)">点读口诀</button>
            <button :aria-pressed="quiz" @click="tableAction.mode(true)">遮住练习</button>
            <small>★ {{ stars.length }} / 45</small>
        </header>
        <div class="matrix" role="group" aria-label="九九乘法表">
            <b>×</b>
            <b v-for="n in 9" :key="n" :class="{ active: n === item.groups }">{{ n }}</b>
            <template v-for="(cell, i) in tableCourse.items" :key="cell.key">
                <b v-if="i % 9 === 0" :class="{ active: cell.size === item.size }">{{
                    cell.size
                }}</b>
                <button
                    :aria-pressed="item === cell"
                    :aria-label="cell.key"
                    :class="{
                        lit: cell.size === item.size || cell.groups === item.groups,
                        earned: stars.includes(cell.star)
                    }"
                    @click="tableAction.select(cell)"
                >
                    {{ !quiz || (won && cell === item) ? cell.size * cell.groups : '?' }}
                </button>
            </template>
        </div>

        <!-- 同一道题可以点读、试答或继续练下一句 -->
        <p role="status">{{ message }}</p>
        <div class="actions">
            <template v-if="quiz && !won">
                <button
                    v-for="n in choices"
                    :key="n"
                    :class="{ miss: n === miss }"
                    @click="tableAction.answer(n)"
                    >{{ n }}</button
                >
            </template>
            <template v-else>
                <button @click="tableAction.swap" :disabled="item.size === item.groups"
                    >交换两数</button
                >
                <button class="sunny" @click="tableAction.next">{{
                    quiz ? '下一题 →' : '下一句 →'
                }}</button>
            </template>
        </div>
    </section>
</template>
<script setup>
    import { ref, computed } from 'vue';

    import { tableCourse } from '@/config/factors';
    import { shuffled } from '@/utils/games/session';
    import { chant, factorChoices } from '@/utils/learning/factorPlan';

    const props = defineProps({
        item: { type: Object, required: true },
        stars: { type: Array, required: true }
    });
    const facts = tableCourse.items
        .filter((cell) => cell.size <= cell.groups)
        .sort((a, b) => a.groups - b.groups);
    const quiz = ref(false);
    const won = ref(false);
    const miss = ref(null);
    const emit = defineEmits(['open', 'read', 'retry', 'earn']);
    const product = computed(() => props.item.size * props.item.groups);
    const choices = computed(() => shuffled(factorChoices(product.value, 1, 81)));
    const message = computed(() => {
        const { size, groups } = props.item;
        if (quiz.value && !won.value)
            return (
                (miss.value === null ? '试试看，' : '数数水果，') + size + ' × ' + groups + ' = ?'
            );
        if (won.value && props.stars.length === facts.length)
            return '45 句全会啦！' + chant(size, groups);
        const prefix = won.value ? '答对了！' : '';
        return prefix + chant(size, groups) + ' · ' + size + ' × ' + groups + ' = ' + product.value;
    });
    const tableAction = {
        mode(value) {
            quiz.value = value;
            tableAction.select(props.item);
        },

        select(cell) {
            miss.value = null;
            won.value = false;
            emit('open', cell.key);
            const { size, groups } = cell;
            if (quiz.value) emit('read', size + '乘' + groups + '等于几？');
            else
                emit(
                    'read',
                    chant(size, groups) +
                        '。' +
                        size +
                        '乘' +
                        groups +
                        '等于' +
                        size * groups +
                        '。'
                );
        },

        answer(value) {
            if (value !== product.value) {
                miss.value = value;
                emit('retry', props.item.star);
                emit('read', '再试试，数一数每盘有几个。');
                return;
            }
            won.value = true;
            emit('earn', props.item.star);
            emit('read', '答对啦！' + chant(props.item.size, props.item.groups));
        },

        swap() {
            tableAction.select(
                tableCourse.items.find(
                    (cell) => cell.size === props.item.groups && cell.groups === props.item.size
                )
            );
        },

        next() {
            const index = facts.findIndex((cell) => cell.key === props.item.star);
            const rest = [...facts.slice(index + 1), ...facts.slice(0, index + 1)];
            const unplayed = quiz.value && rest.find((cell) => !props.stars.includes(cell.star));
            tableAction.select(unplayed || rest[0]);
        }
    };
</script>
<style scoped lang="scss">
    section.times {
        height: 100%;
        display: grid;
        grid-template-rows: auto minmax(0, 1fr) auto auto;
        gap: var(--gap);
        header,
        .actions {
            display: flex;
            align-items: center;
            gap: var(--gap);
            button {
                flex: 1;
                padding: 2px;
                font-size: clamp(14px, 1.5vw, 22px);
            }
            small {
                font-size: clamp(14px, 1.5vw, 21px);
                color: #95500b;
                font-weight: 800;
            }
            .miss {
                background: #ffe2ca;
                border: 2px dashed #bb5215;
            }
        }
        .matrix[role] {
            container-type: size;
            display: grid;
            grid-template-columns: repeat(10, minmax(0, 1fr));
            grid-template-rows: repeat(10, minmax(0, 1fr));
            gap: clamp(2px, 0.55vh, 7px);
            b,
            button {
                display: grid;
                place-items: center;
                font: 800 clamp(12px, min(4.6cqw, 6.15cqh), 36px)/1 var(--type);
                border-radius: min(2cqw, 2cqh);
            }
            b {
                background: #ffe2ad;
                color: #814611;
                &.active {
                    background: #b75422;
                    color: white;
                }
            }
            button {
                min-height: 0;
                padding: 0;
                position: relative;
                box-shadow: none;
                background: #eff9f6;
                &.lit {
                    background: #b5ecdc;
                    color: #07463d;
                }
                &[aria-pressed='true'],
                &[aria-pressed='true']:hover {
                    background: var(--accent);
                    color: white;
                }
                &.earned::after {
                    content: '';
                    background: #fba321;
                    border-radius: 50%;
                    width: 0.3em;
                    aspect-ratio: 1;
                    position: absolute;
                    right: 3%;
                    top: 6%;
                }
            }
        }
        p {
            text-align: center;
            font-size: clamp(16px, 2.1vw, 30px);
            line-height: 1.15;
            font-weight: 800;
        }
        @media (max-height: 620px) {
            gap: 4px;
            header button,
            .actions button {
                min-height: 29px;
            }
            .matrix[role] {
                gap: 1px;
            }
        }
    }
</style>
