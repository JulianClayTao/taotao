<template>
    <CodeDialog
        :title="adding ? '添加重复积木' : '修改第 ' + (index + 1) + ' 块'"
        @close="emit('close')"
    >
        <!-- 重复体只含普通与条件箭头，避免无限递归 -->
        <div class="types">
            <button v-if="!adding" :aria-pressed="!loop" @click="editAction.single">走一步</button>
            <button :aria-pressed="loop" @click="loop = true">重复</button>
            <button v-if="loop" :disabled="count <= 2" aria-label="少一次" @click="count--"
                >−</button
            >
            <b v-if="loop">{{ count }} 次</b>
            <button v-if="loop" :disabled="count >= maxRepeat" aria-label="多一次" @click="count++"
                >＋</button
            >
        </div>
        <div class="body">
            <span v-if="!body.length">先选下面的箭头</span>
            <button
                v-for="(code, i) in body"
                :key="i"
                :aria-label="'移除第' + (i + 1) + '步'"
                @click="body.splice(i, 1)"
                >{{ blockLabel(code) }}</button
            >
        </div>
        <div class="choices">
            <div v-for="(label, row) in ['走一步', '✿ 有花才走']" :key="label">
                <strong>{{ label }}</strong>
                <button
                    v-for="(move, i) in moves"
                    :key="i"
                    :aria-label="label + '向' + move.label"
                    :disabled="loop && body.length >= maxGroup"
                    @click="editAction.add(row * moves.length + i)"
                    >{{ move.arrow }}</button
                >
            </div>
        </div>
        <p>{{
            loop
                ? '每组 1 到 6 步。点上方箭头移除，按顺序重新添加。'
                : '点方向替换这一步。花朵箭头只在脚下有花时执行。'
        }}</p>

        <!-- 移动和复制沿用原积木，按确定才提交上面的草稿 -->
        <div v-if="!adding" class="types">
            <button :disabled="index === 0" @click="emit('change', 'left')">前移</button>
            <button :disabled="index === length - 1" @click="emit('change', 'right')">后移</button>
            <button :disabled="length >= maxBlocks" @click="emit('change', 'copy')">复制</button>
            <button class="delete" @click="emit('change', 'remove')">删除</button>
        </div>
        <button class="sunny" :disabled="!body.length" @click="editAction.submit">{{
            adding ? '加入程序' : '确定修改'
        }}</button>
    </CodeDialog>
</template>
<script setup>
    import { ref } from 'vue';

    import CodeDialog from './CodeDialog.vue';

    import { moves, maxGroup, maxBlocks, maxRepeat } from '@/config/coding';
    import { blockLabel } from '@/utils/learning/program';

    const props = defineProps({
        index: { type: Number, required: true },
        length: { type: Number, required: true },
        block: [Number, Object]
    });
    const adding = props.index === props.length;
    const loop = ref(adding || Boolean(props.block?.body));
    const count = ref(props.block?.repeat ?? 2);
    const body = ref(adding ? [] : [...(props.block.body ?? [props.block])]);
    const emit = defineEmits(['change', 'close']);

    const editAction = {
        single() {
            loop.value = false;
            body.value = body.value.slice(0, 1);
        },

        add(code) {
            if (loop.value) body.value.push(code);
            else body.value = [code];
        },

        submit() {
            const block = loop.value
                ? { repeat: count.value, body: [...body.value] }
                : body.value[0];
            emit('change', 'set', block);
        }
    };
</script>
<style scoped lang="scss">
    .types,
    .body,
    .choices > div {
        display: flex;
        align-items: center;
        gap: 6px;
        button {
            flex: 1;
            padding-inline: 2px;
            &.delete {
                color: #a23c32;
            }
        }
    }
    .body {
        background: #ebe7fc;
        border-radius: 16px;
        min-height: 56px;
        padding: 8px;
        justify-content: center;
        button {
            font: bold clamp(15px, 3vw, 22px) system-ui;
            color: #7548ab;
            padding: 0;
        }
    }
    .choices {
        display: grid;
        gap: 8px;
        strong {
            width: 6em;
        }
        button {
            font: bold 23px/1 system-ui;
        }
        div:last-child {
            color: #a83871;
        }
    }
    p {
        font-size: 14px;
    }
</style>
