<template>
    <section class="composer" aria-label="编程积木">
        <!-- 四个方向可以直接点选或用键盘输入 -->
        <header>
            <h2>我的程序</h2>
            <span>{{ blocks.length }} / {{ maxBlocks }}</span>
            <button
                :disabled="!past.length || running"
                :class="{ suggested: prompt?.undo }"
                aria-label="撤销"
                title="撤销"
                @click="editAction.undo"
                >↶</button
            >
            <button
                :disabled="!future.length || running"
                aria-label="重做"
                title="重做"
                @click="editAction.redo"
                >↷</button
            >
            <button :disabled="!blocks.length || running" @click="editAction.commit([])"
                >清空</button
            >
        </header>

        <!-- 长程序仅在指令区内滚动，不改变页面高度 -->
        <div class="strip" ref="strip">
            <div v-if="!blocks.length" class="empty"> <span>＋</span> 点箭头，把积木排在这里 </div>
            <button
                v-for="(block, i) in blocks"
                :key="i"
                :class="{
                    suggested: prompt?.edit === i,
                    loop: block.body,
                    chosen: frame?.index === i,
                    failed: problem === i,
                    flower: typeof block === 'number' && block >= moves.length,
                    destination: target === i && drag !== i
                }"
                :aria-label="'编辑第' + (i + 1) + '块，' + blockLabel(block, true)"
                :disabled="running"
                :draggable="!running"
                @dragstart="editAction.startDrag($event, i)"
                @dragover.prevent="editAction.hover(i)"
                @drop.prevent="editAction.drop(i)"
                @dragend="editAction.stopDrag"
                @click="editAction.open(i)"
            >
                <small>{{ i + 1 }}</small>
                <template v-if="block.body">
                    <span>↻ {{ block.repeat }} ×</span>
                    <b
                        v-for="(code, n) in block.body"
                        :key="n"
                        :class="{ now: frame?.index === i && frame.offset === n }"
                        >{{ blockLabel(code) }}</b
                    >
                </template>
                <template v-else>{{ blockLabel(block) }}</template>
            </button>
        </div>

        <div class="palette">
            <button
                v-for="(move, i) in moves"
                :key="move.label"
                :class="{ suggested: prompt?.right && move.dx === 1 }"
                :aria-label="'向' + move.label"
                :disabled="full"
                @click="editAction.append(i)"
            >
                <span>{{ move.arrow }}</span
                >{{ move.label }}
            </button>
            <button class="repeat" :disabled="full" @click="editAction.open(blocks.length)"
                >↻ 重复</button
            >
            <button class="flower" :disabled="full" :aria-pressed="flower" @click="flower = !flower"
                >✿ 如果有花</button
            >
        </div>
        <p class="tip">{{ hint }}</p>

        <BlockDialog
            v-if="editing >= 0"
            :index="editing"
            :length="blocks.length"
            :block="blocks[editing]"
            @close="editing = -1"
            @change="editAction.modify"
        />
    </section>
</template>
<script setup>
    import { ref, watch, computed, nextTick, onMounted, onBeforeUnmount } from 'vue';

    import BlockDialog from './BlockDialog.vue';

    import { moves, maxBlocks } from '@/config/coding';
    import { blockLabel } from '@/utils/learning/program';

    const props = defineProps({
        blocks: { type: Array, required: true },
        running: Boolean,
        frame: Object,
        prompt: Object,
        problem: Number
    });
    const strip = ref(null);
    const past = ref([]);
    const future = ref([]);
    const editing = ref(-1);
    const drag = ref(-1);
    const target = ref(-1);
    const flower = ref(false);
    const emit = defineEmits(['update', 'pause']);
    const full = computed(() => props.running || props.blocks.length >= maxBlocks);
    const hint = computed(() => {
        if (props.frame?.repeat > 1)
            return (
                '第 ' +
                props.frame.round +
                ' / ' +
                props.frame.repeat +
                ' 轮 · ' +
                blockLabel(props.frame.code, true)
            );
        if (props.frame)
            return '第 ' + (props.frame.index + 1) + ' 块 · ' + blockLabel(props.frame.code, true);
        if (full.value) return '积木放满啦，试试用重复缩短程序。';
        return flower.value
            ? '选方向，只有脚下开花时才走。'
            : '拖动换顺序，点积木可修改、复制或删除。';
    });

    watch(
        () => props.frame?.index,
        (i) => {
            if (i !== undefined) editAction.focus(i);
        }
    );
    onMounted(() => window.addEventListener('keydown', editAction.key));
    onBeforeUnmount(() => window.removeEventListener('keydown', editAction.key));

    const editAction = {
        key(event) {
            if (event.altKey || event.ctrlKey || event.metaKey || full.value || drag.value >= 0)
                return;
            if (
                document.querySelector('dialog[open]') ||
                event.target.closest?.('input,textarea,select')
            )
                return;
            const i = moves.findIndex((move) => move.key === event.key);
            if (i < 0) return;
            event.preventDefault();
            editAction.append(i);
        },

        startDrag(event, i) {
            if (props.running) return;
            drag.value = i;
            event.dataTransfer.effectAllowed = 'move';
            event.dataTransfer.setData('text/plain', blockLabel(props.blocks[i]));
        },

        hover(i) {
            if (drag.value >= 0) target.value = i;
        },

        drop(i) {
            if (!props.running && drag.value >= 0 && drag.value !== i) {
                editAction.move(drag.value, i);
            }
            editAction.stopDrag();
        },

        stopDrag() {
            drag.value = -1;
            target.value = -1;
        },

        move(from, to) {
            const list = [...props.blocks];
            const [item] = list.splice(from, 1);
            list.splice(to, 0, item);
            editAction.commit(list, to);
        },

        open(i) {
            emit('pause');
            flower.value = false;
            editing.value = i;
        },

        async focus(index) {
            await nextTick();
            const el = strip.value?.children[index];
            if (!el) return;
            const box = strip.value;
            box.scrollTop = el.offsetTop + el.offsetHeight / 2 - box.clientHeight / 2;
            box.scrollLeft = el.offsetLeft + el.offsetWidth / 2 - box.clientWidth / 2;
        },

        commit(list, index = list.length - 1) {
            past.value.push(props.blocks);
            if (past.value.length > 60) past.value.shift();
            future.value = [];
            flower.value = false;
            emit('update', list);
            editAction.focus(index);
        },

        append(i) {
            const code = flower.value ? i + moves.length : i;
            editAction.commit([...props.blocks, code]);
        },

        modify(action, block) {
            const i = editing.value;
            editing.value = -1;
            if (action === 'left' || action === 'right') {
                editAction.move(i, action === 'left' ? i - 1 : i + 1);
                return;
            }
            const list = [...props.blocks];
            if (action === 'set') list[i] = block;
            if (action === 'copy') list.splice(i + 1, 0, list[i]);
            if (action === 'remove') list.splice(i, 1);
            editAction.commit(list, i);
        },

        undo() {
            future.value.push(props.blocks);
            emit('update', past.value.pop());
        },

        redo() {
            past.value.push(props.blocks);
            const restored = future.value.pop();
            emit('update', restored);
            editAction.focus(restored.length - 1);
        }
    };
</script>
<style scoped lang="scss">
    .composer {
        button.suggested {
            outline: 3px solid #e6932d;
            outline-offset: 1px;
            background: #fff1b6;
            color: #794207;
        }
        display: grid;
        grid-template-rows: auto minmax(0, 1fr) auto auto;
        grid-template-columns: minmax(0, 1fr);
        height: 100%;
        gap: var(--space);
        header {
            display: flex;
            align-items: center;
            gap: 5px;
            white-space: nowrap;
            span {
                font-size: 13px;
                margin-right: auto;
                color: #537b77;
            }
            button {
                min-height: 34px;
                padding: 5px 9px;
                font-size: 14px;
                &[aria-label] {
                    font: 700 22px/1 system-ui;
                }
            }
        }
        .strip {
            position: relative;
            display: flex;
            flex-wrap: wrap;
            align-items: flex-start;
            align-content: flex-start;
            padding: 12px;
            gap: 9px;
            overflow: auto;
            background:
                radial-gradient(#bfd8d5 0.95px, transparent 1px) 0 0/14px 14px,
                #edf7f6;
            border-radius: 18px;
            border: 1px solid #cde5df;
            scrollbar-width: thin;
            .empty {
                height: 100%;
                display: flex;
                flex: 1;
                flex-direction: column;
                align-items: center;
                justify-content: center;
                color: #517a74;
                font-size: 15px;
                font-weight: 700;
                gap: 8px;
                span {
                    display: grid;
                    place-items: center;
                    border: 2px dashed #96bcb3;
                    border-radius: 16px;
                    width: 56px;
                    height: 56px;
                    font-size: 26px;
                    background: #fff9;
                }
            }
            button {
                display: flex;
                align-items: center;
                gap: 4px;
                padding: 5px 9px;
                white-space: nowrap;
                font: bold 24px/1 system-ui;
                color: #124d76;
                background: #cef0ff;
                border: 1px solid #9fcee8;
                box-shadow: 0 3px #8fc0db;
                &[draggable='true'] {
                    cursor: grab;
                }
                &.destination {
                    outline: 3px dashed var(--accent);
                    outline-offset: 2px;
                }
                small {
                    font-size: 12px;
                }
                b.now {
                    border-radius: 6px;
                    background: #714909;
                    color: white;
                    padding-inline: 2px;
                }
                &.loop {
                    font-size: 19px;
                    background: #e4dafa;
                    color: #5d359c;
                    border-color: #b99ce3;
                    box-shadow: 0 3px #b99ce3;
                }
                &.flower {
                    background: #ffdae5;
                    color: #923366;
                }
                &:disabled {
                    opacity: 1;
                }
                &.chosen {
                    background: #ffdd75;
                    color: #664308;
                    box-shadow: 0 3px #dd972e;
                }
                &.failed {
                    color: white;
                    background: #c23c43;
                    box-shadow: 0 3px #98252a;
                }
            }
        }
        .palette {
            display: grid;
            grid-template-columns: repeat(4, minmax(0, 1fr));
            gap: 10px;
            button {
                color: #15588d;
                background: #e0f3ff;
                padding: 7px 6px;
                font-size: 15px;
                font-weight: 800;
                span {
                    display: block;
                    font: bold 32px/1 system-ui;
                }
                &.repeat,
                &.flower {
                    grid-column: span 2;
                    font-size: 17px;
                }
                &.repeat {
                    background: #eee6ff;
                    color: #653bad;
                }
                &.flower {
                    background: #ffe4ed;
                    color: #a73066;
                    &[aria-pressed='true'] {
                        background: #a73066;
                        color: white;
                    }
                }
            }
        }
        .tip {
            font-size: 14px;
            font-weight: 700;
            color: #4c706a;
            text-align: center;
        }
    }
    @media (max-width: 990px), (max-height: 620px) {
        .composer {
            header {
                gap: 4px;
                span {
                    font-size: 12px;
                }
                h2 {
                    font-size: 16px;
                }
                button {
                    padding: 4px 7px;
                    min-height: 30px;
                }
            }
            .palette {
                gap: 6px;
                button {
                    font-size: 13px;
                    span {
                        font-size: 24px;
                    }
                    &.repeat,
                    &.flower {
                        font-size: 14px;
                    }
                }
            }
            .tip {
                font-size: 12px;
            }
            .strip {
                padding: 7px;
                gap: 6px;
                .empty span {
                    display: none;
                }
                button {
                    font-size: 20px;
                    min-height: 33px;
                }
            }
        }
    }
    @media (max-width: 760px) and (min-height: 521px), (max-width: 480px) {
        .composer {
            grid-template-rows: auto 58px auto auto;
            .strip {
                flex-wrap: nowrap;
                align-items: center;
                scrollbar-width: none;
                button {
                    flex: none;
                }
                .empty {
                    flex-direction: row;
                }
            }
            .palette {
                grid-template-columns: repeat(4, minmax(0, 1fr));
                button {
                    padding-block: 4px;
                    span {
                        margin-right: 4px;
                        display: inline;
                        vertical-align: middle;
                    }
                }
            }
        }
    }
    @media (max-height: 650px) and (max-width: 760px), (max-height: 470px) {
        .composer {
            .tip {
                display: none;
            }
            header {
                span {
                    display: none;
                }
                h2 {
                    margin-right: auto;
                    font-size: 14px;
                    white-space: nowrap;
                }
                button {
                    white-space: nowrap;
                    padding-inline: 4px;
                }
            }
            .strip {
                padding: 5px;
                button {
                    min-height: 30px;
                    font-size: 19px;
                    padding: 3px 6px;
                }
            }
            .palette button {
                padding: 3px 5px;
                font-size: 0;
                span {
                    display: inline;
                }
            }
        }
    }
    @media (min-width: 761px) and (max-width: 1020px) and (min-height: 521px) {
        .composer header {
            h2 {
                font-size: 15px;
            }
            button {
                padding-inline: 5px;
                &[aria-label] {
                    padding-inline: 3px;
                }
            }
        }
    }
    @media (min-width: 481px) and (max-width: 610px) and (max-height: 520px) {
        .composer header {
            h2 {
                display: none;
            }
            span {
                display: inline;
                white-space: nowrap;
            }
        }
    }
    @media (max-width: 760px) and (min-height: 521px) and (max-height: 650px) {
        .composer {
            grid-template-rows: auto 47px auto;
        }
    }
</style>
