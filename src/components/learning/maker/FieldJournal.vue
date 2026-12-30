<template>
    <!-- 单独打开笔记，关掉后回到同一步 -->
    <Teleport to="body">
        <dialog
            class="journal lesson-dialog"
            ref="popup"
            aria-label="实验笔记"
            @cancel.prevent="emit('close')"
            @click.self="emit('close')"
        >
            <header>
                <h2>实验笔记</h2>
                <button @click="emit('close')" aria-label="关闭笔记">×</button>
            </header>
            <div class="inside">
                <nav>
                    <select v-model="id" aria-label="笔记项目">
                        <option v-for="item in entries" :key="item.id" :value="item.id">{{
                            (completed.includes(item.id) ? '★ ' : '') + item.title
                        }}</option>
                    </select>
                    <select v-model.number="number" aria-label="查看轮次">
                        <option v-for="(r, i) in rows" :key="i" :value="i"
                            >第 {{ i + 1 }} 轮</option
                        >
                    </select>
                    <button @click="emit('open', project)">回到项目 ↗</button>
                </nav>
                <div class="summary">
                    <b>{{ project.prompt }} · {{ record.finished ? '已完成' : '进行中' }}</b>
                    <p
                        >我猜{{
                            project.options[record.guess] ||
                            (record.guess === 2 ? '差不多' : '还不确定')
                        }}　·　{{ journalAction.outcome(record) }}</p
                    >
                    <ObservationBars
                        v-if="hasCounts(project)"
                        :labels="project.options"
                        :round="record"
                        :previous="rows[number - 1]"
                    />
                    <p v-if="record.change">改进 · {{ record.change }}</p>
                    <p v-if="number">上轮 · {{ journalAction.outcome(rows[number - 1]) }}</p>
                </div>
                <div class="tabs">
                    <button
                        v-for="(label, i) in tabs"
                        :key="i"
                        :aria-pressed="tab === i"
                        @click="tab = i"
                        >{{ label }}</button
                    >
                </div>

                <!-- 画板支持写字、撤销、导出。切换到媒体页时才读取附件 -->
                <StudioSheet
                    v-if="!tab"
                    :record="drawing"
                    :title="project.title"
                    :key="key"
                    @edit="journalAction.edit"
                />
                <LocalMedia v-else :key="key + tab" :storage-key="key" :audio="tab === 2" />
                <small role="status">{{
                    warning || '只保存在当前浏览器，清除网站数据会删除笔记和附件。'
                }}</small>
            </div>
        </dialog>
    </Teleport>
</template>

<script setup>
    import { ref, watch, computed, onMounted, onBeforeUnmount } from 'vue';

    import LocalMedia from './LocalMedia.vue';
    import ObservationBars from './ObservationBars.vue';
    import StudioSheet from '../curriculum/StudioSheet.vue';

    import { activities } from '@/config/maker/catalog';
    import { hasCounts, readRounds, readDrawing, saveDrawing } from '@/services/learning/makerLog';

    const props = defineProps({ initial: Object, live: Array, completed: Array });
    const tabs = ['画图和写字', '作品照片', '语音讲解'];
    const entries = [
        props.initial,
        ...activities.filter((v) => v.id !== props.initial.id && props.completed.includes(v.id)),
        ...activities.filter((v) => v.id !== props.initial.id && !props.completed.includes(v.id))
    ];
    const popup = ref(null);
    const id = ref(props.initial.id);
    const number = ref(0);
    const warning = ref('');
    const tab = ref(0);
    const drawing = ref({});

    const emit = defineEmits(['close', 'open']);

    const project = computed(() => entries.find((item) => item.id === id.value));
    const rows = computed(() =>
        id.value === props.initial.id ? props.live : readRounds(project.value)
    );
    const record = computed(() => rows.value[number.value]);
    const key = computed(() => id.value + '.' + number.value);

    watch(
        id,
        () => {
            number.value = rows.value.length - 1;
        },
        { immediate: true }
    );
    watch(
        key,
        () => {
            warning.value = '';
            drawing.value = readDrawing(key.value);
        },
        { immediate: true }
    );

    onMounted(() => popup.value.showModal());
    onBeforeUnmount(() => popup.value?.close());

    const journalAction = {
        outcome(row) {
            if (row.result === 3) return '还看不清';
            if (row.result < 0) return '等待观察';
            if (row.counts.every((n) => n !== null))
                return project.value.options.map((v, i) => v + ' ' + row.counts[i]).join('，');
            if (row.result === 2) return '两种差不多';
            return '观察到「' + project.value.options[row.result] + '」';
        },

        edit(changes) {
            Object.assign(drawing.value, changes);
            warning.value = saveDrawing(key.value, drawing.value)
                ? ''
                : '本机保存失败，请先导出画作或复制文字。';
        }
    };
</script>

<style scoped lang="scss">
    .journal {
        --ink: #254450;
        --accent: #136950;
        --tap: 40px;
        margin: auto;
        border: 0;
        max-width: 96vw;
        max-height: 96dvh;
        border-radius: 16px;
        box-shadow: 0 20px 70px #122c4640;
        padding: 16px;
        width: min(940px, 96vw);
        background: #f8f8ef;
        color: var(--ink);
        font:
            600 15px/1.4 'Microsoft YaHei',
            sans-serif;
        &::backdrop {
            background: #0b294a99;
        }
        header,
        nav,
        .tabs {
            display: flex;
            gap: 8px;
            align-items: center;
            flex-wrap: wrap;
        }
        header {
            justify-content: space-between;
            margin-bottom: 10px;
            h2 {
                margin: 0;
            }
            button {
                font-size: 22px;
            }
        }
        header button,
        nav button,
        .tabs button {
            padding: 6px 12px;
            min-height: 39px;
            border: 1px solid #bfdad7;
            color: var(--ink);
            background: white;
            border-radius: 9px;
            cursor: pointer;
            font-weight: 700;
            &:is(:hover, [aria-pressed='true']) {
                background: var(--accent);
                color: white;
            }
        }
        nav select:first-child {
            flex: 1;
            min-width: 110px;
        }
        .tabs button {
            flex: 1;
            font-size: 15px;
        }
        .inside {
            display: grid;
            gap: 10px;
            grid-template: auto auto auto clamp(245px, 45dvh, 475px) auto/minmax(0, 1fr);
        }
        .summary {
            background: #dff1e9;
            border-radius: 11px;
            padding: 10px;
            overflow-wrap: anywhere;
            .bars {
                margin-top: 5px;
            }
            b {
                color: #19654e;
            }
            p {
                margin: 3px 0 0;
            }
        }
        small {
            font-size: 13px;
            line-height: 1.5;
        }
        @media (max-width: 560px) {
            padding: 10px;
            font-size: 14px;
            .tabs button,
            nav button {
                font-size: 13px;
                padding: 6px;
            }
            nav {
                gap: 4px;
                select {
                    --arrow-inset: 5px;
                    --text-inset: 5px;
                    --arrow-size: 12px;
                    font-size: 13px;
                }
            }
        }
    }
</style>
